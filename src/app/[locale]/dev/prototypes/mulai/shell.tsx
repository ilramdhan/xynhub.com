import { MessageCircleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { footerNav, legalNav, mainNav, site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/server/api/generated";
import { LanguageLink, MenuSheet, ThemeButton } from "./controls";
import { BASE, copy } from "./copy";
import { fontVariables } from "./fonts";
import styles from "./mulai.module.css";
import { StartLink } from "./picker";

export const whatsapp = (locale: Locale, topic?: string) =>
  topic
    ? `${site.whatsapp.href}?text=${encodeURIComponent(copy[locale].hello.replace("{topic}", topic))}`
    : site.whatsapp.href;

/** `inWork` marks the work link on a case study. */
export async function Shell({
  locale,
  inWork,
  children,
}: {
  locale: Locale;
  inWork?: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations("layout");
  const common = await getTranslations("common");

  const links = mainNav.map((name) => (
    <li key={name}>
      <Link href={`/${name}`} aria-current={inWork && name === "work" ? "true" : undefined}>
        {t(`nav.${name}`)}
      </Link>
    </li>
  ));

  return (
    <div className={`${fontVariables} ${styles.root}`}>
      <header>
        <div className={styles.top}>
          <Link href={BASE} aria-label={t("home")} className={styles.wordmark}>
            XYN
          </Link>
          <div className={styles.topEnd}>
            <LanguageLink />
            <ThemeButton />
          </div>
        </div>
        {/* Fixed to the bottom edge at every width. */}
        <div className={styles.dock}>
          <MenuSheet>
            <nav aria-label={t("mainNav")}>
              <ul className={styles.sheetLinks}>{links}</ul>
            </nav>
            <StartLink className={styles.button}>{common("startProject")}</StartLink>
            <div className={styles.sheetEnd}>
              <LanguageLink />
              <ThemeButton />
            </div>
          </MenuSheet>
          <nav aria-label={t("mainNav")} className={styles.dockNav}>
            <ul>{links}</ul>
          </nav>
          <a href={whatsapp(locale)} className={`${styles.dockItem} ${styles.dockWhatsapp}`}>
            <MessageCircleIcon aria-hidden />
            WhatsApp
          </a>
          <StartLink className={`${styles.dockItem} ${styles.dockStart}`}>
            {common("startProject")}
          </StartLink>
        </div>
      </header>

      {children}

      <section className={styles.cta} data-tone="blue" aria-labelledby="cta-title">
        <h2 id="cta-title" className={styles.huge}>
          {t("ctaBand.title")}
        </h2>
        <div>
          <p className={styles.lead}>{t("ctaBand.body")}</p>
          <div className={styles.actions}>
            <StartLink className={styles.button}>{common("startProject")}</StartLink>
            <a href={whatsapp(locale)} className={styles.buttonAlt}>
              {common("whatsapp")}
            </a>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div>
          <p className={styles.footerName}>XYN (Extended Synaptic)</p>
          <p>Extend Your Limits.</p>
          <address>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.whatsapp.href}>WhatsApp {site.whatsapp.label}</a>
            <span>{t("location")}</span>
          </address>
        </div>
        <nav id="footer-nav" aria-label={t("footerNav")}>
          <ul>
            {footerNav.map((name) => (
              <li key={name}>
                <Link href={`/${name}`}>{t(`nav.${name}`)}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("legalNav")}>
          <ul>
            {legalNav.map((name) => (
              <li key={name}>
                <Link href={`/legal/${name}`}>{t(`nav.${name}`)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </footer>
    </div>
  );
}
