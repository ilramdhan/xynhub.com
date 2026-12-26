"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/sections/page-header";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const t = useTranslations("errors.error");
  const common = useTranslations("common");

  return (
    // Announced, because it replaces the content without a navigation.
    <div role="alert">
      <PageHeader title={t("title")} lead={t("body")}>
        <Button onClick={() => retry()}>{t("retry")}</Button>
        <Button asChild variant="link">
          <Link href="/">{common("backHome")}</Link>
        </Button>
        <Button asChild variant="link">
          <a href={site.whatsapp.href}>{common("whatsapp")}</a>
        </Button>
      </PageHeader>
    </div>
  );
}
