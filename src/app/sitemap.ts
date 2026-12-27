import type { MetadataRoute } from "next";
import { env } from "@/config/env";
import { mainNav } from "@/config/site";
import { hreflang } from "@/i18n/hreflang";
import { routing } from "@/i18n/routing";
import { getArticles, getCaseStudies, getServices } from "@/server/api/content";
import type { Locale } from "@/server/api/generated";

export const revalidate = 3600;

type Page = { path: string; lastModified?: string };

/** Reads every page of a list. */
async function all<T>(
  list: (cursor?: string) => Promise<{ data: T[]; meta: { nextCursor: string | null } }>,
) {
  const items: T[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  do {
    const { data, meta } = await list(cursor);
    items.push(...data);
    cursor = meta.nextCursor ?? undefined;
    // Fails instead of looping forever. The last good sitemap stays in the cache.
    if (cursor && seen.has(cursor)) throw new Error("The backend repeats a cursor");
    if (cursor) seen.add(cursor);
  } while (cursor);
  return items;
}

async function pagesOf(locale: Locale): Promise<Page[]> {
  const [services, projects, articles] = await Promise.all([
    getServices(locale),
    all((cursor) => getCaseStudies(locale, { cursor })),
    all((cursor) => getArticles(locale, { cursor })),
  ]);
  return [
    // The legal documents are missing on purpose: they are noindex until U4.
    ...["/", ...mainNav.map((page) => `/${page}`), "/ecosystem", "/faq", "/contact"].map(
      (path) => ({
        path,
      }),
    ),
    ...services.map(({ slug }) => ({ path: `/services/${slug}` })),
    ...projects.map(({ slug }) => ({ path: `/work/${slug}` })),
    ...articles.map(({ slug, updatedAt }) => ({
      path: `/insights/${slug}`,
      lastModified: updatedAt,
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const absolute = (path: string) => env.SITE_URL + path;
  const languagesOf = await Promise.all(
    routing.locales.map(async (locale) => ({ locale, pages: await pagesOf(locale) })),
  );

  return languagesOf.flatMap(({ locale, pages }) =>
    pages.map(({ path, lastModified }) => {
      const locales = languagesOf
        .filter((other) => other.pages.some((page) => page.path === path))
        .map((other) => other.locale);
      const languages = Object.entries(hreflang(path, locales));
      return {
        url: absolute(hreflang(path, [locale])["x-default"]),
        lastModified,
        alternates: {
          languages: Object.fromEntries(languages.map(([key, value]) => [key, absolute(value)])),
        },
      };
    }),
  );
}
