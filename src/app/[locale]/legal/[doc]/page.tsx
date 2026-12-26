import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Section } from "@/components/layout/section";
import { PageHeader } from "@/components/sections/page-header";
import { renderProse } from "@/components/sections/prose";
import { TocLayout } from "@/components/sections/toc-layout";
import { legalNav } from "@/config/site";
import { pageMetadata } from "@/lib/metadata";

// Read at build time only, the documents change with a deploy. So no `revalidate`.
export const dynamicParams = false;

export function generateStaticParams() {
  return legalNav.map((doc) => ({ doc }));
}

async function findDocument({ params }: PageProps<"/[locale]/legal/[doc]">) {
  const { doc } = await params;
  return legalNav.find((known) => known === doc) ?? notFound();
}

export async function generateMetadata(
  props: PageProps<"/[locale]/legal/[doc]">,
): Promise<Metadata> {
  const doc = await findDocument(props);
  const t = await getTranslations(`meta.${doc}`);
  return {
    ...(await pageMetadata({
      path: `/legal/${doc}`,
      title: t("title"),
      description: t("description"),
    })),
    // Until a lawyer has reviewed the documents (U4).
    robots: { index: false },
  };
}

export default async function LegalPage(props: PageProps<"/[locale]/legal/[doc]">) {
  const doc = await findDocument(props);
  const markdown = await readFile(
    path.join(process.cwd(), "content/legal", `${doc}.${await getLocale()}.md`),
    "utf8",
  );
  const t = await getTranslations("legal");
  const insights = await getTranslations("insights");
  const { content, headings } = renderProse(markdown, {
    table: insights("table"),
    code: insights("code"),
  });

  return (
    <>
      <PageHeader title={t(doc)} />
      <Section>
        <TocLayout label={t("contents")} items={headings}>
          {content}
        </TocLayout>
      </Section>
    </>
  );
}
