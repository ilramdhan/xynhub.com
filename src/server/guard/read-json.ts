import "server-only";
import { GuardError } from "./problem";

const MAX_BODY_BYTES = 32 * 1024;
const TIMEOUT_MS = 10_000;

/** Separate from `readJson` because the origin is checked between this and reading the body. */
export function assertJson(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") throw new GuardError("unsupported_media_type");
}

/** Counts the bytes that arrive. Content-Length is never read, because the client chooses it. */
export async function readJson(request: Request): Promise<unknown> {
  assertJson(request);
  // One fixed buffer. A list of chunks would cost far more than 32 KB when each holds one byte.
  const body = new Uint8Array(MAX_BODY_BYTES);
  let size = 0;
  const reader = request.body?.getReader();
  let timedOut = false;
  // A cancelled reader ends the pending read as if the body were complete.
  const timer = setTimeout(() => {
    timedOut = true;
    reader?.cancel().catch(() => {});
  }, TIMEOUT_MS);
  try {
    for (let read = await reader?.read(); read && !read.done; read = await reader?.read()) {
      if (size + read.value.byteLength > MAX_BODY_BYTES) {
        reader?.cancel().catch(() => {});
        throw new GuardError("payload_too_large");
      }
      body.set(read.value, size);
      size += read.value.byteLength;
    }
  } catch (error) {
    if (error instanceof GuardError) throw error;
    // The visitor disconnected. Not a 5xx, which would raise an alarm.
    throw new GuardError("validation_failed", { reason: "body was cut off" });
  } finally {
    clearTimeout(timer);
  }
  // 503, because the form then offers WhatsApp and email to a visitor on a very slow connection.
  if (timedOut) throw new GuardError("unavailable", { reason: "body took too long" });
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body.subarray(0, size)));
  } catch {
    // The original error quotes the body.
    throw new GuardError("validation_failed", { reason: "body is not valid JSON" });
  }
}
