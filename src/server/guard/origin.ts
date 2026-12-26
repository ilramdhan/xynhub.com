import "server-only";
import { GuardError } from "./problem";

/**
 * Compares Origin with the Host header, which a page on another site cannot change.
 * X-Forwarded-Host is ignored. So is request.url: behind a proxy Next can fill it with the address
 * the server listens on. A proxy in front of this server must therefore keep the original Host.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  // A missing, "null" or malformed Origin does not parse.
  const url = origin ? URL.parse(origin) : null;
  const allowed =
    host &&
    url &&
    /^https?:$/.test(url.protocol) &&
    url.origin === origin &&
    // Parsing drops a default port and ignores case.
    URL.parse(`${url.protocol}//${host}`)?.host === url.host;
  if (!allowed) throw new GuardError("origin_not_allowed");
}
