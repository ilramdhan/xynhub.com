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
import { zIdempotencyKey, zProblem } from "./generated/zod.gen";

type Code = Problem["code"];
type FieldError = NonNullable<Problem["errors"]>[number];

/** The only error for a failed call. It carries no text written by the backend. */
export class ApiError extends Error {
  override name = "ApiError";
  readonly errors: FieldError[];
  /** Seconds. Set on every 429. */
  readonly retryAfter?: number;

  constructor(
    readonly status: number,
    readonly code: Code,
    readonly requestId: string,
    options: { reason?: string; errors?: FieldError[]; retryAfter?: number } = {},
  ) {
    super(`API request failed: ${status} ${code}${options.reason ? `, ${options.reason}` : ""}`);
    this.errors = options.errors ?? [];
    this.retryAfter = options.retryAfter;
  }
}

// The status decides the code, as in the table in docs/API.md.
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

const MAX_BODY_BYTES = 5 * 1024 * 1024;

type Reply = { status: number; body: string; retryAfter: string | null };

/** Whole seconds up to a day. Anything else, such as an HTTP date, becomes one minute. */
function parseRetryAfter(value: string | null) {
  const seconds = /^\d{1,5}$/.test(value ?? "") ? Number(value) : 0;
  return seconds >= 1 && seconds <= 86_400 ? seconds : 60;
}

// fetch reports network failures as TypeError. An abort can win the race against cockatiel's error.
const isNetworkError = (error: unknown) =>
  error instanceof TypeError ||
  error instanceof TaskCancelledError ||
  (error instanceof Error && error.name === "AbortError");

/** Names the failure. The error object itself can hold raw bytes of the response. */
function describe(error: unknown) {
  const { name, cause } = error as Error;
  const code = (cause as { code?: unknown } | undefined)?.code;
  return typeof code === "string" ? `${name} ${code}` : name;
}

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
  /** Pass the ID of the visitor's request, so that one ID can be traced through every log. */
  requestId?: string;
};

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  { query = {}, post, requestId = crypto.randomUUID() }: Options = {},
): Promise<T> {
  // fetch throws a TypeError on an invalid header, which would count as a network failure.
  if (post && !zIdempotencyKey.safeParse(post.idempotencyKey).success) {
    throw new ApiError(422, "validation_failed", requestId, {
      errors: [{ field: "Idempotency-Key", code: "invalid_format" }],
    });
  }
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
        return {
          status: response.status,
          body: await readBody(response, requestId),
          retryAfter: response.headers.get("Retry-After"),
        };
      });
    } catch (cause) {
      if (cause instanceof BrokenCircuitError || isNetworkError(cause)) {
        throw new ApiError(503, "unavailable", requestId, { reason: describe(cause) });
      }
      throw cause;
    }
  } else {
    const response = await handleMock(new Request(url, init));
    reply = {
      status: response.status,
      body: await response.text(),
      retryAfter: response.headers.get("Retry-After"),
    };
  }

  const { status } = reply;
  const body = parseJson(reply.body);

  if (status >= 400) {
    const problem = zProblem.safeParse(body).data;
    const code = CODE_BY_STATUS[status] ?? "internal_error";
    // A problem that contradicts the HTTP status is as unreliable as a malformed one.
    const trusted = problem?.status === status && problem.code === code ? problem : undefined;
    // Only names we sent: anything else could be an echoed value, which must not reach logs or the UI.
    const sent = new Set([...Object.keys(query), ...Object.keys(post?.body ?? {})]);
    throw new ApiError(
      status,
      // A 404 from a misrouted proxy does not mean that the content is gone.
      status === 404 && !trusted ? "internal_error" : code,
      requestId,
      {
        retryAfter: status === 429 ? parseRetryAfter(reply.retryAfter) : undefined,
        errors: trusted?.errors?.filter(
          ({ field, code }) => sent.has(field) && /^[a-z_]{1,40}$/.test(code),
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

/**
 * Counts decompressed bytes, so a small compressed response cannot expand without limit.
 * ponytail: Next buffers a GET that it caches before this runs. Cap the size at the backend's
 * proxy if the backend is ever less trusted than this server.
 */
async function readBody(response: Response, requestId: string) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) {
      throw new ApiError(500, "internal_error", requestId, { reason: "response is too large" });
    }
    chunks.push(chunk);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
