import { ChevronRightIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { breadcrumbs, JsonLd } from "@/lib/json-ld";

/** For detail pages. `parent` is the index above it, `current` the title of the page. */
export function Breadcrumb({
  parent,
  current,
}: {
  parent: { href: string; label: string };
  current: string;
}) {
  const t = useTranslations("common");
  const trail = [{ label: t("home"), href: "/" }, parent, { label: current }];
  const link = "inline-flex min-h-11 items-center hover:underline";
  const separator = <ChevronRightIcon aria-hidden strokeWidth={1.75} className="size-5 shrink-0" />;

  return (
    <nav aria-label={t("breadcrumb")} className="text-sm text-muted-foreground">
      <JsonLd schema={breadcrumbs(trail, useLocale())} />
      <ol className="flex flex-wrap items-center gap-x-2">
        <li>
          <Link href="/" className={link}>
            {t("home")}
          </Link>
        </li>
        <li className="flex items-center gap-2">
          {separator}
          <Link href={parent.href} className={link}>
            {parent.label}
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-2 text-foreground">
          {separator}
          <span aria-current="page" className="wrap-anywhere">
            {current}
          </span>
        </li>
      </ol>
    </nav>
  );
}
