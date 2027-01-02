"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useRef, type ReactNode } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import s from "./indeks.module.css";

const other = {
  id: { locale: "en", name: "English" },
  en: { locale: "id", name: "Bahasa Indonesia" },
} as const;

export function LanguageLink() {
  const { locale, name } = other[useLocale()];
  const pathname = usePathname();
  return (
    <a
      className={s.spineLink}
      href={getPathname({ href: pathname, locale })}
      hrefLang={locale}
      lang={locale}
      onClick={({ currentTarget }) => {
        currentTarget.search = window.location.search;
        currentTarget.hash = window.location.hash;
      }}
    >
      {name}
    </a>
  );
}

export function ThemeToggle() {
  const t = useTranslations("layout");
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      className={`${s.spineLink} ${s.needsJs}`}
      onClick={() => {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        setTheme(next === systemTheme ? "system" : next);
      }}
    >
      {/* CSS picks the label, because the server does not know the theme. */}
      <span className={s.whenLight}>{t("darkTheme")}</span>
      <span className={s.whenDark}>{t("lightTheme")}</span>
    </button>
  );
}

/** The full screen index below 1200px. The browser handles focus, Escape and focus return. */
export function IndexDialog({ children }: { children: ReactNode }) {
  const t = useTranslations("layout");
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const close = () => ref.current?.close();
    // Same breakpoint as the rail in indeks.module.css.
    const wide = window.matchMedia("(min-width: 1200px)");
    wide.addEventListener("change", close);
    window.addEventListener("popstate", close);
    window.addEventListener("pagehide", close);
    return () => {
      wide.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
      window.removeEventListener("pagehide", close);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className={`${s.menuButton} ${s.needsJs}`}
        aria-haspopup="dialog"
        aria-label={t("openMenu")}
        onClick={() => ref.current?.showModal()}
      >
        {t("menu")}
      </button>
      <dialog
        ref={ref}
        className={s.dialog}
        aria-label={t("menu")}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) ref.current?.close();
        }}
      >
        <button
          type="button"
          className={`${s.menuButton} ${s.closeButton}`}
          onClick={() => ref.current?.close()}
        >
          {t("closeMenu")}
        </button>
        {children}
      </dialog>
    </>
  );
}
