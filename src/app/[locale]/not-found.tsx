import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/sections/page-header";
import { Button } from "@/components/ui/button";
import { prefetchPages, site } from "@/config/site";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("errors.notFound");
  return { title: `${t("title")} | XYN` };
}

export default function NotFound() {
  const t = useTranslations("errors.notFound");
  const common = useTranslations("common");

  return (
    <PageHeader title={t("title")} lead={t("body")}>
      <Button asChild>
        <Link href="/">{common("backHome")}</Link>
      </Button>
      <Button asChild variant="link">
        <Link href="/work" prefetch={prefetchPages}>
          {common("viewWork")}
        </Link>
      </Button>
      <Button asChild variant="link">
        <a href={site.whatsapp.href}>{common("whatsapp")}</a>
      </Button>
    </PageHeader>
  );
}
