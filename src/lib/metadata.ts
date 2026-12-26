import "server-only";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { env } from "@/config/env";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const ogLocale = { id: "id_ID", en: "en_US" };

/** `path` has no locale. `title` is the bare page title, the home page alone brings a full one. */
export async function pageMetadata({
  path,
  title,
  description,
}: {
  path: string;
  title: string;
  description: string;
}): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("meta");
  const url = (target: typeof locale) => getPathname({ href: path, locale: target });
  const home = path === "/";

  return {
    metadataBase: new URL(env.SITE_URL),
    title: home ? title : t("titleTemplate", { title }),
    description,
    alternates: {
      canonical: url(locale),
      // Without a locale the proxy sends visitors to the language of their browser.
      languages: { id: url("id"), en: url("en"), "x-default": path },
    },
    openGraph: {
      type: "website",
      siteName: t("siteName"),
      title,
      description,
      url: url(locale),
      locale: ogLocale[locale],
      alternateLocale: routing.locales.filter((other) => other !== locale).map((l) => ogLocale[l]),
    },
  };
}
