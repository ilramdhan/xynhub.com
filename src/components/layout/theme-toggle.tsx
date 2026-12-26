"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useLayoutEffect } from "react";
import { Button } from "@/components/ui/button";

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("layout");
  const { resolvedTheme, systemTheme, setTheme } = useTheme();

  // Next renders notFound() pages in the browser only, where the inline script of next-themes never
  // runs. Without this they paint once in the light theme.
  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    if (resolvedTheme && !classList.contains("light") && !classList.contains("dark")) {
      classList.add(resolvedTheme);
    }
  }, [resolvedTheme]);

  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={() => {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        // Back on the system's theme means following the system again.
        setTheme(next === systemTheme ? "system" : next);
      }}
    >
      {/* CSS picks the icon and the label, because the server does not know the theme. */}
      <MoonIcon aria-hidden className="dark:hidden" />
      <span className="sr-only dark:hidden">{t("darkTheme")}</span>
      <SunIcon aria-hidden className="hidden dark:block" />
      <span className="sr-only not-dark:hidden">{t("lightTheme")}</span>
    </Button>
  );
}
