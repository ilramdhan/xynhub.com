import "server-only";
import type { Locale } from "next-intl";
import { env } from "@/config/env";
import { site } from "@/config/site";
import { getPathname } from "@/i18n/navigation";
import type { Article, Service } from "@/server/api/generated";

type Schema = { "@type": string; [key: string]: unknown };

const absolute = (path: string, locale: Locale) =>
  new URL(getPathname({ href: path, locale }), env.SITE_URL).href;

// The same @id on every page, so search engines see one company.
const publisher = {
  "@type": "Organization",
  "@id": `${env.SITE_URL}/#organization`,
  name: "XYN",
  url: env.SITE_URL,
};

/** Only facts that the site itself states. There is no `logo` or `sameAs` until U1 and U3. */
export const organization = (description: string): Schema => ({
  ...publisher,
  alternateName: ["Extended Synaptic", "XynHub"],
  description,
  email: site.email,
  telephone: `+${new URL(site.whatsapp.href).pathname.slice(1)}`,
  foundingDate: "2025",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Surakarta",
    addressRegion: "Jawa Tengah",
    addressCountry: "ID",
  },
});

export const service = ({ slug, title, description }: Service, locale: Locale): Schema => ({
  "@type": "Service",
  name: title,
  description,
  url: absolute(`/services/${slug}`, locale),
  provider: publisher,
});

export const article = (item: Article, locale: Locale): Schema => ({
  "@type": "Article",
  headline: item.title,
  description: item.excerpt,
  // `image` has to show the article itself, so it waits for the first cover.
  datePublished: item.publishedAt,
  dateModified: item.updatedAt,
  inLanguage: locale,
  mainEntityOfPage: absolute(`/insights/${item.slug}`, locale),
  author:
    item.authorName === publisher.name ? publisher : { "@type": "Person", name: item.authorName },
  publisher,
});

/** The last item is the page itself and needs no URL. */
export const breadcrumbs = (items: { label: string; href?: string }[], locale: Locale): Schema => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(({ label, href }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: label,
    ...(href && { item: absolute(href, locale) }),
  })),
});

/** Content comes from the backend. An escaped `<` cannot close the script element. */
export const serialize = (schema: Schema) =>
  JSON.stringify({ "@context": "https://schema.org", ...schema }).replace(/</g, "\\u003c");

export function JsonLd({ schema }: { schema: Schema }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(schema) }} />
  );
}
