import "server-only";
import { z } from "zod";
import { env } from "@/config/env";
import { GuardError } from "./problem";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN_LENGTH = 2048;
const TIMEOUT_MS = 3000;
const ATTEMPTS = 2;

// Any other code, known or new, is a problem of this server or of Cloudflare.
const VISITOR_ERRORS = new Set([
  "missing-input-response",
  "invalid-input-response",
  "timeout-or-duplicate",
]);

const zResult = z.object({
  success: z.boolean(),
  "error-codes": z.array(z.string()).default([]),
  hostname: z.string().nullish(),
  action: z.string().nullish(),
  metadata: z.object({ result_with_testing_key: z.boolean().optional() }).nullish(),
});

/** Returns undefined when Cloudflare gave no usable answer. */
async function siteverify(body: string) {
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      // The body holds the secret.
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // Not `ok`: a wrong secret is answered with 400 and a normal body.
    if (response.status >= 500) return undefined;
    return zResult.safeParse(await response.json()).data;
  } catch {
    return undefined;
  }
}

/** `action` must match the widget's. `ip` must come from `getClientIp`. */
export async function verifyTurnstile(
  token: string,
  action: "leads" | "waitlist",
  ip: string | null,
) {
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    throw new GuardError("bot_check_failed", { reason: "token is empty or too long" });
  }
  const body = JSON.stringify({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
    remoteip: ip ?? undefined,
    // Shared by the attempts. Without it a retry would find the token already used.
    idempotency_key: crypto.randomUUID(),
  });

  let result: Awaited<ReturnType<typeof siteverify>>;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    result = await siteverify(body);
    if (result && !result["error-codes"].includes("internal-error")) break;
  }
  if (!result) throw new GuardError("unavailable", { reason: "siteverify gave no valid answer" });

  if (!result.success) {
    const codes = result["error-codes"];
    if (codes.length > 0 && codes.every((code) => VISITOR_ERRORS.has(code))) {
      throw new GuardError("bot_check_failed", { reason: "token was rejected" });
    }
    const reason = codes.includes("invalid-input-secret")
      ? "TURNSTILE_SECRET_KEY is invalid"
      : "siteverify could not check the token";
    throw new GuardError("unavailable", { reason });
  }
  // Test secrets accept any token and always answer example.com without an action.
  if (result.metadata?.result_with_testing_key) {
    if (env.APP_ENV !== "production") return;
    throw new GuardError("bot_check_failed", { reason: "test secret in production" });
  }
  if (result.hostname !== new URL(env.SITE_URL).hostname) {
    throw new GuardError("bot_check_failed", { reason: "hostname does not match SITE_URL" });
  }
  if (result.action !== action) {
    throw new GuardError("bot_check_failed", { reason: "action does not match" });
  }
}
