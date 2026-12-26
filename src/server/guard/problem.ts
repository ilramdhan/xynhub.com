import "server-only";
import { ApiError } from "@/server/api/client";

// The code decides the status, as in the table in docs/API.md. 401 and 404 are missing on purpose:
// from the backend they mean that this server is misconfigured, which is a 500 for the visitor.
const PROBLEMS = {
  bot_check_failed: [403, "Bot check failed"],
  origin_not_allowed: [403, "Origin is not allowed"],
  idempotency_conflict: [409, "Idempotency key was used with another body"],
  payload_too_large: [413, "Request body is too large"],
  unsupported_media_type: [415, "Content-Type must be application/json"],
  validation_failed: [422, "Request is invalid"],
  rate_limited: [429, "Too many requests"],
  internal_error: [500, "Something went wrong"],
  unavailable: [503, "Service is unavailable"],
} as const;

type Code = keyof typeof PROBLEMS;

type Details = {
  /** For logs only. A constant, never request data. */
  reason?: string;
  errors?: ApiError["errors"];
  /** Seconds. */
  retryAfter?: number;
};

/** The only error that a guard throws on purpose. `problem()` turns it into the response. */
export class GuardError extends Error {
  override name = "GuardError";

  constructor(
    readonly code: Code,
    readonly details: Details = {},
  ) {
    super(details.reason ? `${code}, ${details.reason}` : code);
  }
}

/** Reduces anything thrown in a route to a code and a reason that is safe to log. */
export function toGuardError(error: unknown): GuardError {
  if (error instanceof GuardError) return error;
  if (error instanceof ApiError) {
    const { code, message: reason, errors, retryAfter } = error;
    return code in PROBLEMS
      ? new GuardError(code as Code, { reason, errors, retryAfter })
      : new GuardError("internal_error", { reason });
  }
  // Only the name: the message of an unknown error can quote the body.
  const reason = error instanceof Error ? error.name : "unknown error";
  return new GuardError("internal_error", { reason });
}

/** Turns anything thrown in a route into a response. Unknown errors become a bare 500. */
export function problem(error: unknown, requestId: string): Response {
  const { code, details } = toGuardError(error);
  const [status, title] = PROBLEMS[code];
  const { errors, retryAfter } = details;
  return Response.json(
    {
      type: `/problems/${code}`,
      title,
      status,
      code,
      requestId,
      ...(errors?.length && { errors }),
    },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
        "Cache-Control": "no-store",
        ...(retryAfter !== undefined && { "Retry-After": String(retryAfter) }),
      },
    },
  );
}
