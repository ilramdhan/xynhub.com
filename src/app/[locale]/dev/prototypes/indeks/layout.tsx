import { Archivo } from "next/font/google";
import { getLocale, getTranslations } from "next-intl/server";
import { legalNav, footerNav, mainNav, site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getServices } from "@/server/api/content";
import { IndexDialog, LanguageLink, ThemeToggle } from "./client";
import { HOME } from "./guard";
import s from "./indeks.module.css";
import { WorkLink } from "./work-link";

// The width axis carries the hierarchy: narrow for titles, normal for reading.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

export default async function IndeksLayout({ children }: { children: React.ReactNode }) {
  const [t, common, services] = await Promise.all([
    getTranslations("layout"),
    getTranslations("common"),
    getLocale().then(getServices),
  ]);

  const contents = (
    <>
      <nav aria-label={t("mainNav")}>
        <ul>
          {mainNav.map((name) => (
            <li key={name}>
              {name === "work" ? (
                <WorkLink className={s.spineMain}>{t("nav.work")}</WorkLink>
              ) : (
                <Link className={s.spineMain} href={`/${name}`}>
                  {t(`nav.${name}`)}
                </Link>
              )}
              {name === "services" && (
                <ul className={s.spineSub}>
                  {services.map(({ slug, title }) => (
                    <li key={slug}>
                      <Link className={s.spineLink} href={`/services/${slug}`}>
                        {title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className={s.spineEnd}>
        <Link className={s.spineCta} href="/contact">
          {common("startProject")}
        </Link>
        <a className={s.spineLink} href={site.whatsapp.href}>
          {common("whatsapp")}
        </a>
        <LanguageLink />
        <ThemeToggle />
      </div>
    </>
  );

  const brand = (
    <Link className={s.brand} href={HOME} aria-label={t("home")}>
      XYN
    </Link>
  );

  return (
    <div className={`${s.root} ${archivo.className}`}>
      <a className={s.skip} href="#isi">
        {t("skipLink")}
      </a>
      <div className={s.spine}>
        <div className={s.spineInner}>
          {brand}
          {contents}
        </div>
      </div>
      <header className={s.bar}>
        {brand}
        <Link className={s.barCta} href="/contact">
          {common("startProject")}
        </Link>
        <IndexDialog>{contents}</IndexDialog>
      </header>

      <div id="isi" tabIndex={-1} className={s.content}>
        {children}

        <section className={s.cta} aria-labelledby="ajakan">
          <h2 id="ajakan">{t("ctaBand.title")}</h2>
          <div>
            <p>{t("ctaBand.body")}</p>
            <div className={s.actions}>
              <Link className={s.primary} href="/contact">
                {common("startProject")}
              </Link>
              <a className={s.secondary} href={site.whatsapp.href}>
                {common("whatsapp")}
              </a>
            </div>
          </div>
        </section>

        <footer className={s.footer}>
          <div>
            <p className={s.footerName}>XYN (Extended Synaptic)</p>
            <p lang="en">Extend Your Limits.</p>
          </div>
          <address>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <a href={site.whatsapp.href}>WhatsApp {site.whatsapp.label}</a>
            <span>{t("location")}</span>
            {/* Without JavaScript the index below 1200px cannot open, so the language is here too. */}
            <LanguageLink />
          </address>
          <nav aria-label={t("footerNav")}>
            {footerNav.map((name) => (
              <Link key={name} href={`/${name}`}>
                {t(`nav.${name}`)}
              </Link>
            ))}
          </nav>
          <nav aria-label={t("legalNav")}>
            {legalNav.map((name) => (
              <Link key={name} href={`/legal/${name}`}>
                {t(`nav.${name}`)}
              </Link>
            ))}
          </nav>
        </footer>
      </div>
    </div>
  );
}
