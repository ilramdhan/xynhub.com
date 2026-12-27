import type { MetadataRoute } from "next";
import { env } from "@/config/env";

/**
 * Allows crawling everywhere: a blocked page could still be listed by its URL, because its noindex
 * is never read. Outside production the root layout sends noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(env.APP_ENV === "production" && { sitemap: `${env.SITE_URL}/sitemap.xml` }),
  };
}
