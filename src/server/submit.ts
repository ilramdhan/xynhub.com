import "server-only";
import { z } from "zod";
import type { Receipt } from "@/server/api/generated";
import { zIdempotencyKey } from "@/server/api/generated/zod.gen";
import { getClientIp } from "@/server/guard/client-ip";
import { assertSameOrigin } from "@/server/guard/origin";
import { GuardError, problem, toGuardError } from "@/server/guard/problem";
import { limit } from "@/server/guard/rate-limit";
import { assertJson, readJson } from "@/server/guard/read-json";
import { verifyTurnstile } from "@/server/guard/turnstile";

const MAX_FAKES = 1000;
const fakes = new Map<string, Receipt>();

/**
 * What a bot gets for a filled honeypot. Sending the key again returns the same receipt, as the
 * backend does.
 * ponytail: per process, and another body with the same key is not a 409. Move this to Redis if
 * bots are seen comparing receipts.
 */
function fakeReceipt(key: string): Receipt {
  const receipt = fakes.get(key) ?? {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  fakes.set(key, receipt);
  if (fakes.size > MAX_FAKES) fakes.delete(fakes.keys().next().value!);
  return receipt;
}

/** The POST handler of a public form. The order of the checks is set in docs/SECURITY.md. */
export function submitHandler<Input>(
  endpoint: "leads" | "waitlist",
  schema: z.ZodObject<{ consentedAt: z.ZodType }> & z.ZodType<Input>,
  send: (input: Input, idempotencyKey: string, requestId: string) => Promise<Receipt>,
) {
  const publicSchema = schema
    .omit({ consentedAt: true })
    .extend({
      consent: z.literal(true),
      turnstileToken: z.string().min(1).max(2048),
      website: z.string().optional(),
    })
    .strict();

  return async (request: Request): Promise<Response> => {
    const start = performance.now();
    const requestId = crypto.randomUUID();
    let response: Response;
    let code: string | undefined;
    let reason: string | undefined;
    try {
      assertJson(request);
      assertSameOrigin(request);
      const json = await readJson(request);
      const ip = getClientIp(request);
      await limit(endpoint, ip);

      const key = zIdempotencyKey.safeParse(request.headers.get("Idempotency-Key"));
      const body = publicSchema.safeParse(json);
      if (!key.success || !body.success) {
        // An unknown field is reported on the root, "", because its name is the visitor's input.
        const errors = (body.error?.issues ?? []).map((issue) => ({
          field: issue.path.join("."),
          code: issue.code as string,
        }));
        if (!key.success) errors.push({ field: "Idempotency-Key", code: "invalid_format" });
        throw new GuardError("validation_failed", { errors });
      }

      // One spelling, in case the backend compares the UUID as text.
      const idempotencyKey = key.data.toLowerCase();
      let receipt: Receipt;
      if (body.data.website) {
        reason = "honeypot";
        receipt = fakeReceipt(`${endpoint}:${idempotencyKey}`);
      } else {
        await verifyTurnstile(body.data.turnstileToken, endpoint, ip);
        // The generated schema drops the fields that only exist in this layer.
        const input = schema.parse({ ...body.data, consentedAt: new Date().toISOString() });
        receipt = await send(input, idempotencyKey, requestId);
      }
      response = Response.json(
        { data: receipt },
        { status: 201, headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      ({
        code,
        details: { reason },
      } = toGuardError(error));
      response = problem(error, requestId);
    }
    response.headers.set("X-Request-Id", requestId);

    const { status } = response;
    const durationMs = Math.round(performance.now() - start);
    // Rejected visitors are normal traffic. Only 5xx needs someone to look.
    console[status >= 500 ? "error" : "info"](
      JSON.stringify({ requestId, route: `/api/${endpoint}`, status, durationMs, code, reason }),
    );
    return response;
  };
}
