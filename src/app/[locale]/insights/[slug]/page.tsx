import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Section } from "@/components/layout/section";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { Breadcrumb } from "@/components/sections/breadcrumb";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";
import { renderProse } from "@/components/sections/prose";
import { TocLayout } from "@/components/sections/toc-layout";
import { routing } from "@/i18n/routing";
import { article as articleSchema, JsonLd } from "@/lib/json-ld";
import { localesWith, pageMetadata } from "@/lib/metadata";
import { getArticle, getArticles } from "@/server/api/content";
import type { Article } from "@/server/api/generated";
import { ArticleRows, useDay } from "../article-summary";

export const revalidate = 3600;
// No `dynamicParams = false`: an article published after the build has to show up.

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale = routing.locales.find((known) => known === params.locale);
  return locale ? (await getArticles(locale)).data.map(({ slug }) => ({ slug })) : [];
}

async function findArticle({ params }: PageProps<"/[locale]/insights/[slug]">) {
  const { slug } = await params;
  return (await getArticle(await getLocale(), slug)) ?? notFound();
}

export async function generateMetadata(
  props: PageProps<"/[locale]/insights/[slug]">,
): Promise<Metadata> {
  const { slug, title, excerpt } = await findArticle(props);
  const locales = await localesWith((locale) => getArticle(locale, slug));
  return pageMetadata({ path: `/insights/${slug}`, title, description: excerpt, locales });
}

export default async function ArticlePage(props: PageProps<"/[locale]/insights/[slug]">) {
  const article = await findArticle(props);
  const locale = await getLocale();
  const { data } = await getArticles(locale);
  const t = await getTranslations("insights");
  const others = data.filter(({ slug }) => slug !== article.slug);
  const { content, headings } = renderProse(article.bodyMarkdown, {
    table: t("table"),
    code: t("code"),
  });

  return (
    <>
      <JsonLd schema={articleSchema(article, locale)} />
      <ScrollProgress>
        {/* Long words in article titles are wider than a phone at the display size. */}
        <div className="max-md:[&_h1]:text-heading">
          <Header article={article} />
          <Section>
            {headings.length > 0 ? (
              <TocLayout label={t("contents")} items={headings}>
                {content}
              </TocLayout>
            ) : (
              content
            )}
          </Section>
        </div>
      </ScrollProgress>
      {others.length > 0 && (
        <Section tone="surface">
          <h2 className="mb-8 text-heading lg:mb-12">{t("more")}</h2>
          <ArticleRows articles={others} level="h3" />
        </Section>
      )}
      <CtaBand />
    </>
  );
}

function Header({ article }: { article: Article }) {
  const t = useTranslations("insights");
  const day = useDay();
  const published = day(article.publishedAt);
  const updated = day(article.updatedAt);

  return (
    <PageHeader
      title={article.title}
      lead={article.excerpt}
      breadcrumb={
        <Breadcrumb parent={{ href: "/insights", label: t("title") }} current={article.title} />
      }
    >
      {/* PageHeader styles its direct children as actions. */}
      <div className="w-full text-sm text-muted-foreground">
        <p>{article.category}</p>
        <p>{t("author", { name: article.authorName })}</p>
        <p>
          <time dateTime={article.publishedAt}>{t("published", { date: published })}</time>
        </p>
        {updated !== published && (
          <p>
            <time dateTime={article.updatedAt}>{t("updated", { date: updated })}</time>
          </p>
        )}
        <p>{t("readingTime", { minutes: article.readingMinutes })}</p>
      </div>
    </PageHeader>
  );
}
