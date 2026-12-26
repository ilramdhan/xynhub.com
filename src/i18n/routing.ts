import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["id", "en"],
  defaultLocale: "id",
  localePrefix: "always",
  // The header repeats the request host, which a client can forge. Page metadata sets hreflang.
  alternateLinks: false,
});
