"use client";

import { MenuIcon, MoonIcon, SunIcon, XIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { getPathname, usePathname } from "@/i18n/navigation";
import styles from "./mulai.module.css";

export function LanguageLink() {
  const other = useLocale() === "id" ? "en" : "id";
  const href = getPathname({ href: usePathname(), locale: other });
  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      className={styles.quiet}
      onClick={(event) => {
        event.currentTarget.href = href + window.location.search + window.location.hash;
      }}
    >
      {other === "en" ? "English" : "Bahasa Indonesia"}
    </a>
  );
}

export function ThemeButton() {
  const t = useTranslations("layout");
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      className={`${styles.quiet} ${styles.needsScript}`}
      onClick={() => {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        // Back on the system's theme means following the system again.
        setTheme(next === systemTheme ? "system" : next);
      }}
    >
      {/* CSS picks the icon and the name, because the server does not know the theme. */}
      <MoonIcon aria-hidden className="dark:hidden" />
      <span className="sr-only dark:hidden">{t("darkTheme")}</span>
      <SunIcon aria-hidden className="hidden dark:block" />
      <span className="sr-only not-dark:hidden">{t("lightTheme")}</span>
    </button>
  );
}

/** The bottom sheet on phones. Without JavaScript the trigger is a link to the footer navigation. */
export function MenuSheet({ children }: { children: ReactNode }) {
  const t = useTranslations("layout");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const close = () => dialog.current?.close();
    // The same width as in the CSS module, where the links move into the dock.
    const wide = window.matchMedia("(min-width: 64rem)");
    window.addEventListener("popstate", close);
    window.addEventListener("pagehide", close);
    wide.addEventListener("change", close);
    return () => {
      window.removeEventListener("popstate", close);
      window.removeEventListener("pagehide", close);
      wide.removeEventListener("change", close);
    };
  }, []);

  return (
    <>
      <a href="#footer-nav" className={`${styles.dockItem} ${styles.menuFallback}`}>
        <MenuIcon aria-hidden />
        {t("menu")}
      </a>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("openMenu")}
        className={`${styles.dockItem} ${styles.menuTrigger} ${styles.needsScript}`}
        onClick={() => dialog.current?.showModal()}
      >
        <MenuIcon aria-hidden />
        {t("menu")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="menu-title"
        className={styles.sheet}
        onClick={(event) => {
          // A link inside, or the backdrop, which reports the dialog itself.
          const target = event.target as Element;
          if (target === event.currentTarget || target.closest("a")) event.currentTarget.close();
        }}
      >
        <div className={styles.sheetBody}>
          <div className={styles.sheetHead}>
            <h2 id="menu-title">{t("menu")}</h2>
            <button
              type="button"
              aria-label={t("closeMenu")}
              className={styles.quiet}
              onClick={() => dialog.current?.close()}
            >
              <XIcon aria-hidden />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
