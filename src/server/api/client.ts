import "server-only";
import {
  BrokenCircuitError,
  ConsecutiveBreaker,
  ExponentialBackoff,
  TaskCancelledError,
  TimeoutStrategy,
  circuitBreaker,
  handleWhen,
  retry,
  timeout,
  wrap,
} from "cockatiel";
import type { z } from "zod";
import { env } from "@/config/env";
import { handleMock } from "@/server/mock/handler";
import type { LeadInput, Problem, WaitlistInput } from "./generated";
import { zProblem } from "./generated/zod.gen";

type Code = Problem["code"];
type FieldError = NonNullable<Problem["errors"]>[number];

/** The only error for a failed call. It carries no text written by the backend. */
export class ApiError extends Error {
  override name = "ApiError";
  readonly errors: FieldError[];

  constructor(
    readonly status: number,
    readonly code: Code,
    readonly requestId: string,
    options: { cause?: unknown; reason?: string; errors?: FieldError[] } = {},
  ) {
    super(
      `API request failed: ${status} ${code}${options.reason ? `, ${options.reason}` : ""}`,
      "cause" in options ? { cause: options.cause } : undefined,
    );
    this.errors = options.errors ?? [];
  }
}

const CODE_BY_STATUS: Record<number, Code> = {
  400: "validation_failed",
  401: "unauthorized",
  404: "not_found",
  409: "idempotency_conflict",
  413: "payload_too_large",
  422: "validation_failed",
  429: "rate_limited",
  502: "unavailable",
  503: "unavailable",
  504: "unavailable",
};

// Anything else could be an echoed value, which must not reach logs or the UI.
const IDENTIFIER = /^[a-z][\w.-]{0,63}$/i;

type Reply = { status: number; body: string };

// fetch reports network failures as TypeError. An abort can win the race against cockatiel's error.
const isNetworkError = (error: unknown) =>
  error instanceof TypeError ||
  error instanceof TaskCancelledError ||
  (error instanceof Error && error.name === "AbortError");

const breaker = circuitBreaker(
  handleWhen(isNetworkError).orWhenResult((reply) => (reply as Reply).status >= 500),
  { halfOpenAfter: 30_000, breaker: new ConsecutiveBreaker(5) },
);

const policy = (maxAttempts: number, timeoutMs: number) =>
  wrap(
    retry(
      handleWhen(isNetworkError).orWhenResult((reply) =>
        [502, 503, 504].includes((reply as Reply).status),
      ),
      { maxAttempts, backoff: new ExponentialBackoff({ maxDelay: 1000 }) },
    ),
    breaker,
    timeout(timeoutMs, TimeoutStrategy.Aggressive),
  );

const readPolicy = policy(2, 3000);
const writePolicy = policy(1, 5000);

type Options = {
  query?: Record<string, string | number | undefined>;
  post?: { body: LeadInput | WaitlistInput; idempotencyKey: string };
};

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  { query = {}, post }: Options = {},
): Promise<T> {
  const requestId = crypto.randomUUID();
  const url = new URL((env.API_BASE_URL ?? "http://mock.invalid/v1") + path);
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  const init: RequestInit = {
    method: post ? "POST" : "GET",
    headers: {
      Accept: "application/json, application/problem+json",
      "X-Request-Id": requestId,
      ...(env.API_TOKEN && { Authorization: `Bearer ${env.API_TOKEN}` }),
      ...(post && { "Content-Type": "application/json", "Idempotency-Key": post.idempotencyKey }),
    },
    body: post && JSON.stringify(post.body),
    // Never follow: a redirect could carry the token or a lead to another host.
    redirect: "manual",
  };

  let reply: Reply;
  if (env.API_BASE_URL) {
    try {
      reply = await (post ? writePolicy : readPolicy).execute(async ({ signal }) => {
        // Not fetch(request): Next drops the signal of a Request when it deduplicates GETs during
        // a render, so a retry would get the first failure back.
        const response = await fetch(url, { ...init, signal });
        return { status: response.status, body: await response.text() };
      });
    } catch (cause) {
      if (cause instanceof BrokenCircuitError || isNetworkError(cause)) {
        throw new ApiError(503, "unavailable", requestId, { cause });
      }
      throw cause;
    }
  } else {
    const response = await handleMock(new Request(url, init));
    reply = { status: response.status, body: await response.text() };
  }

  const { status } = reply;
  const body = parseJson(reply.body);

  if (status >= 400) {
    const problem = zProblem.safeParse(body).data;
    // A problem that contradicts the HTTP status is as unreliable as a malformed one.
    const trusted = problem?.status === status ? problem : undefined;
    throw new ApiError(
      status,
      trusted?.code ?? CODE_BY_STATUS[status] ?? "internal_error",
      requestId,
      {
        errors: trusted?.errors?.filter(
          ({ field, code }) => IDENTIFIER.test(field) && IDENTIFIER.test(code),
        ),
      },
    );
  }
  if (status !== (post ? 201 : 200)) {
    throw new ApiError(500, "internal_error", requestId, { reason: `unexpected status ${status}` });
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const paths = result.error.issues.map((issue) => issue.path.join(".") || "(root)");
    throw new ApiError(500, "internal_error", requestId, {
      reason: `response does not match the contract at ${paths.slice(0, 5).join(", ")}`,
    });
  }
  return result.data;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
