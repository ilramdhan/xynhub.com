import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { footerNav, legalNav, mainNav, site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { LanguageLink, Menu, ThemeButton } from "./controls";
import { base } from "./copy";
import s from "./bedah.module.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--bedah-font",
});

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function BedahLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("layout");
  const common = await getTranslations("common");

  const links = (names: readonly (typeof footerNav)[number][]) => (
    <ul>
      {names.map((name) => (
        <li key={name}>
          <Link href={`/${name}`}>{t(`nav.${name}`)}</Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`${archivo.variable} ${s.root}`}>
      <header className={s.bar}>
        <div className={s.wrap}>
          <Link href={base} className={s.mark} aria-label={t("home")}>
            XYN
          </Link>
          <nav aria-label={t("mainNav")} className={s.barNav}>
            {links(mainNav)}
          </nav>
          <div className={s.barTools}>
            <LanguageLink />
            <ThemeButton />
          </div>
          <Link href="/contact" className={s.primary}>
            {common("startProject")}
          </Link>
          <Menu>
            <nav aria-label={t("mainNav")} className={s.sheetNav}>
              {links(footerNav)}
            </nav>
            <div className={s.sheetEnd}>
              <Link href="/contact" className={s.primary}>
                {common("startProject")}
              </Link>
              <a href={site.whatsapp.href} className={s.secondary}>
                {common("whatsapp")}
              </a>
              <div className={s.sheetTools}>
                <LanguageLink />
                <ThemeButton />
              </div>
            </div>
          </Menu>
        </div>
      </header>

      {children}

      <footer className={s.foot}>
        <div className={s.wrap}>
          <address>
            <p>XYN (Extended Synaptic)</p>
            <p>{t("location")}</p>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.whatsapp.href}>WhatsApp {site.whatsapp.label}</a>
          </address>
          <nav aria-label={t("footerNav")}>{links(footerNav)}</nav>
          <div>
            <nav aria-label={t("legalNav")}>
              <ul>
                {legalNav.map((name) => (
                  <li key={name}>
                    <Link href={`/legal/${name}`}>{t(`nav.${name}`)}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <LanguageLink />
          </div>
        </div>
      </footer>
    </div>
  );
}
