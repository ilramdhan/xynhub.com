import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { pageMetadata } from "@/lib/metadata";
import { getArticles } from "@/server/api/content";
import { ArticleHeading, ArticleRows } from "./article-summary";

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.insights");
  return pageMetadata({ path: "/insights", title: t("title"), description: t("description") });
}

export default async function InsightsPage() {
  const t = await getTranslations("insights");
  // ponytail: first page only. Follow `meta.nextCursor` once there are more articles than that.
  const { data } = await getArticles(await getLocale());
  const [latest, ...others] = data;

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />
      {latest && (
        <Section tone="surface" className="wrap-anywhere">
          <article className="grid grid-cols-1 gap-x-6 gap-y-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ArticleHeading article={latest} level="h2" className="text-heading" />
            </div>
            <p className="max-w-[65ch] text-lead lg:col-span-5 lg:pt-2">{latest.excerpt}</p>
          </article>
        </Section>
      )}
      {others.length > 0 && (
        <Section>
          <ArticleRows articles={others} level="h2" />
        </Section>
      )}
      <CtaBand />
    </>
  );
}
