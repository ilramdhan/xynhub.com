import { useFormatter, useTranslations } from "next-intl";
import { TitleLink } from "@/components/sections/title-link";
import type { ArticleSummary } from "@/server/api/generated";

/** The day in Indonesia, whatever the time zone of the server. */
export function useDay() {
  const format = useFormatter();
  return (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "long", timeZone: "Asia/Jakarta" });
}

/** A heading that leads to the article, and what there is to know before opening it. */
export function ArticleHeading({
  article,
  level: Level,
  className,
}: {
  article: ArticleSummary;
  level: "h2" | "h3";
  className: string;
}) {
  const t = useTranslations("insights");
  const day = useDay();

  return (
    <>
      <Level className={className}>
        <TitleLink href={`/insights/${article.slug}`} label={t("read", { title: article.title })}>
          {article.title}
        </TitleLink>
      </Level>
      <div className="text-sm text-muted-foreground">
        <p>{article.category}</p>
        <p>
          <time dateTime={article.publishedAt}>{day(article.publishedAt)}</time>
        </p>
        <p>{t("readingTime", { minutes: article.readingMinutes })}</p>
      </div>
    </>
  );
}

export function ArticleRows({
  articles,
  level,
}: {
  articles: ArticleSummary[];
  level: "h2" | "h3";
}) {
  return (
    <ul className="wrap-anywhere">
      {articles.map((article) => (
        <li
          key={article.slug}
          className="grid grid-cols-1 gap-x-6 gap-y-4 border-t py-8 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <ArticleHeading article={article} level={level} className="text-title" />
          </div>
          <p className="max-w-[65ch] lg:col-span-7 lg:pt-2">{article.excerpt}</p>
        </li>
      ))}
    </ul>
  );
}
