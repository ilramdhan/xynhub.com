import "server-only";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { hreflang } from "@/i18n/hreflang";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const ogLocale = { id: "id_ID", en: "en_US" };

/** The languages in which a detail page exists. An untranslated one answers null. */
export async function localesWith(find: (locale: Locale) => Promise<unknown>): Promise<Locale[]> {
  const found = await Promise.all(routing.locales.map(find));
  return routing.locales.filter((_, index) => found[index] !== null);
}

/** `path` has no locale. `title` is the bare page title, the home page alone brings a full one. */
export async function pageMetadata({
  path,
  title,
  description,
  locales,
}: {
  path: string;
  title: string;
  description: string;
  locales?: Locale[];
}): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("meta");
  const url = (target: typeof locale) => getPathname({ href: path, locale: target });
  const home = path === "/";

  return {
    title: home ? title : t("titleTemplate", { title }),
    description,
    alternates: {
      canonical: url(locale),
      languages: hreflang(path, locales),
    },
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: url(locale),
      locale: ogLocale[locale],
      // The image file of the layout is dropped when a page sets its own openGraph.
      images: {
        url: `/${locale}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: "XYN (Extended Synaptic)",
      },
      alternateLocale: (locales ?? routing.locales)
        .filter((other) => other !== locale)
        .map((l) => ogLocale[l]),
    },
    twitter: { card: "summary_large_image" },
  };
}
