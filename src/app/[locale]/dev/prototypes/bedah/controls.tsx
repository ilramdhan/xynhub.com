"use client";

import { MenuIcon, MoonIcon, SunIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useRef } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import s from "./bedah.module.css";

/** Same value as the media query of the bar in bedah.module.css. */
const WIDE = "(min-width: 1024px)";

export function LanguageLink() {
  const locale = useLocale() === "id" ? "en" : "id";
  const pathname = usePathname();
  return (
    <a
      className={s.quiet}
      href={getPathname({ href: pathname, locale })}
      hrefLang={locale}
      lang={locale}
      onClick={(event) => {
        const link = event.currentTarget;
        link.href = link.pathname + location.search + location.hash;
      }}
    >
      {locale === "en" ? "English" : "Bahasa Indonesia"}
    </a>
  );
}

export function ThemeButton() {
  const t = useTranslations("layout");
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={s.icon}
      onClick={() => setTheme(next === systemTheme ? "system" : next)}
    >
      {/* The server does not know the theme, so CSS picks the name and the icon. */}
      <span className={s.whenLight}>
        <MoonIcon aria-hidden="true" />
        <span className={s.hidden}>{t("darkTheme")}</span>
      </span>
      <span className={s.whenDark}>
        <SunIcon aria-hidden="true" />
        <span className={s.hidden}>{t("lightTheme")}</span>
      </span>
    </button>
  );
}

export function Menu({ children }: { children: ReactNode }) {
  const t = useTranslations("layout");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const close = () => dialog.current?.close();
    const wide = matchMedia(WIDE);
    wide.addEventListener("change", close);
    addEventListener("popstate", close);
    addEventListener("pagehide", close);
    return () => {
      wide.removeEventListener("change", close);
      removeEventListener("popstate", close);
      removeEventListener("pagehide", close);
    };
  }, []);

  return (
    <div className={s.menu}>
      <button
        type="button"
        className={s.icon}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <MenuIcon aria-hidden="true" />
        <span className={s.hidden}>{t("openMenu")}</span>
      </button>
      <dialog
        ref={dialog}
        className={s.sheet}
        aria-label={t("menu")}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) dialog.current?.close();
        }}
      >
        <div className={s.sheetBar}>
          <button
            type="button"
            className={s.icon}
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            <XIcon aria-hidden="true" />
            <span className={s.hidden}>{t("closeMenu")}</span>
          </button>
        </div>
        {children}
      </dialog>
    </div>
  );
}
