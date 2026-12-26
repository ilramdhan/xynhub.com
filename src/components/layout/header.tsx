import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { mainNav } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { Container } from "./container";
import { LanguageLink } from "./language-link";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";

export function Header() {
  const t = useTranslations("layout");
  const common = useTranslations("common");

  return (
    // At the top only the page background is behind it, so it looks plain there without a listener.
    <header
      // Its own layer, so that it stays put while the page below crossfades.
      style={{ viewTransitionName: "site-header" }}
      className="sticky top-0 z-40 bg-background/85 backdrop-blur-lg [@media(prefers-reduced-transparency:reduce)]:bg-background"
    >
      <Container className="@container">
        <div className="flex h-16 items-center gap-2">
          <Link
            href="/"
            aria-label={t("home")}
            className="flex h-11 items-center rounded-lg text-title"
          >
            XYN
          </Link>
          <nav aria-label={t("mainNav")} className="ml-6 max-lg:hidden">
            <ul className="flex">
              {mainNav.map((page) => (
                <li key={page}>
                  <NavLink href={`/${page}`}>{t(`nav.${page}`)}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LanguageLink className="px-3 max-lg:hidden" />
            <ThemeToggle className="max-lg:hidden" />
            {/* Hidden only when enlarged text leaves no room. The menu has the same link. */}
            <Button asChild variant="outline" className="max-sm:px-3 @max-3xs:hidden">
              <Link href="/contact">{common("startProject")}</Link>
            </Button>
            <MobileMenu className="-mr-3 lg:hidden" />
          </div>
        </div>
      </Container>
    </header>
  );
}
