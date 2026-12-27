import { useTranslations } from "next-intl";
import { footerNav, legalNav, site } from "@/config/site";
import { GA_ID } from "@/lib/analytics";
import { ConsentSettings } from "./consent-settings";
import { Container } from "./container";
import { NavLink } from "./nav-link";

const contactLink = "flex min-h-11 w-fit max-w-full items-center wrap-anywhere hover:underline";

export function Footer() {
  const t = useTranslations("layout");

  return (
    <footer className="bg-surface">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-6">
          <address className="flex flex-col gap-2 not-italic lg:col-span-8">
            <a
              href={`mailto:${site.email}`}
              className={`${contactLink} text-title md:text-heading`}
            >
              {site.email}
            </a>
            <a href={site.whatsapp.href} className={`${contactLink} text-lead`}>
              WhatsApp {site.whatsapp.label}
            </a>
            <p className="text-muted-foreground">{t("location")}</p>
          </address>
          <nav aria-label={t("footerNav")} className="lg:col-span-4">
            <ul className="-mx-3 flex flex-wrap">
              {footerNav.map((page) => (
                <li key={page} className="w-1/2 min-w-32">
                  <NavLink href={`/${page}`} className="w-fit">
                    {t(`nav.${page}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-6 text-sm text-muted-foreground">
          <p>XYN (Extended Synaptic)</p>
          <nav aria-label={t("legalNav")}>
            <ul className="-mx-3 flex flex-wrap">
              {legalNav.map((page) => (
                <li key={page}>
                  <NavLink href={`/legal/${page}`} className="font-normal">
                    {t(`nav.${page}`)}
                  </NavLink>
                </li>
              ))}
              {GA_ID && (
                <li>
                  <ConsentSettings />
                </li>
              )}
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
