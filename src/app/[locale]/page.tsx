import { useTranslations } from "next-intl";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHeader } from "@/components/sections/page-header";

// Unknown locales such as /foo.bar get the prerendered 404 instead of a cacheable empty one.
// Not in the layout: there it would also block slugs published after the build.
export const dynamicParams = false;

// Placeholder until P3-1.
export default function HomePage() {
  const t = useTranslations("home");

  return (
    <>
      <PageHeader title={t("title")} />
      <CtaBand />
    </>
  );
}
