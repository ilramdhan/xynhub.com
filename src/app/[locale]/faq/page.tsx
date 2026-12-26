import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Section } from "@/components/layout/section";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqList } from "@/components/sections/faq-list";
import { PageHeader } from "@/components/sections/page-header";
import { TocLayout } from "@/components/sections/toc-layout";
import { pageMetadata } from "@/lib/metadata";
import { getFaqs } from "@/server/api/content";
import { OpenFromHash } from "./open-from-hash";

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta.faq");
  return pageMetadata({ path: "/faq", title: t("title"), description: t("description") });
}

export default async function FaqPage() {
  const faqs = await getFaqs(await getLocale());
  const t = await getTranslations("faq");
  // The prefix keeps a category apart from a question with the same name.
  const topics = [...new Set(faqs.map(({ category }) => category))].map((category) => ({
    category,
    id: `topic-${category}`,
    label: t(`categories.${category}`),
  }));

  return (
    <>
      <PageHeader title={t("title")} lead={t("intro")} />
      <Section>
        <TocLayout label={t("nav")} items={topics} wrap>
          {topics.map(({ category, id, label }) => (
            <div key={category} className="mt-12 first:mt-0">
              <h2 id={id} className="mb-4 scroll-mt-4 text-title">
                {label}
              </h2>
              <FaqList
                items={faqs.filter((faq) => faq.category === category)}
                linkLabel={(question) => t("anchor", { question })}
              />
            </div>
          ))}
        </TocLayout>
      </Section>
      <OpenFromHash />
      <CtaBand />
    </>
  );
}
