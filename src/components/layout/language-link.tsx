"use client";

import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname, usePathname } from "@/i18n/navigation";

const other = {
  id: { locale: "en", name: "English" },
  en: { locale: "id", name: "Bahasa Indonesia" },
} as const;

/** Opens the current page in the other language. */
export function LanguageLink({ className }: { className?: string }) {
  const { locale, name } = other[useLocale()];
  const pathname = usePathname();

  return (
    <Button asChild variant="ghost" className={className}>
      {/* A plain link, so the click handler can complete its URL before the browser follows it. */}
      <a
        href={getPathname({ href: pathname, locale })}
        hrefLang={locale}
        lang={locale}
        // Read on click, because useSearchParams would opt the shell out of static rendering.
        onClick={({ currentTarget }) => {
          currentTarget.search = window.location.search;
          currentTarget.hash = window.location.hash;
        }}
      >
        {name}
      </a>
    </Button>
  );
}
