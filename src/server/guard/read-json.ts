import "server-only";
import { GuardError } from "./problem";

const MAX_BODY_BYTES = 32 * 1024;

/** Separate from `readJson` because the origin is checked between this and reading the body. */
export function assertJson(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") throw new GuardError("unsupported_media_type");
}

/** Counts the bytes that arrive. Content-Length is never read, because the client chooses it. */
export async function readJson(request: Request): Promise<unknown> {
  assertJson(request);
  const chunks: Uint8Array[] = [];
  let size = 0;
  // Throwing inside the loop cancels the stream.
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) throw new GuardError("payload_too_large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    // The original error quotes the body.
    throw new GuardError("validation_failed", { reason: "body is not valid JSON" });
  }
}
