import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Skips route handlers, Next internals and files (any path with a dot).
  matcher: "/((?!api(?:/|$)|_next|_vercel|.*\\..*).*)",
};
