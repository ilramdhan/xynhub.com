import type { Locale } from "next-intl";
import { routing } from "./routing";

/** `path` has no locale. `locales` are the languages that have the page, at least one. */
export function hreflang(path: string, locales: readonly Locale[] = routing.locales) {
  const url = (locale: Locale) => `/${locale}${path === "/" ? "" : path}`;
  return {
    ...Object.fromEntries(locales.map((locale) => [locale, url(locale)])),
    // Without a locale the proxy picks the language of the browser, which must exist then.
    "x-default": locales.length === routing.locales.length ? path : url(locales[0]!),
  };
}
