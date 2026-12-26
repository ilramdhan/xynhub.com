import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { mainNav, prefetchPages } from "@/config/site";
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
    <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-lg [@media(prefers-reduced-transparency:reduce)]:bg-background">
      <Container className="flex h-16 items-center gap-2">
        <Link
          href="/"
          aria-label={t("home")}
          className="flex h-11 items-center rounded-lg text-title font-extrabold"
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
          <Button asChild variant="outline" className="max-sm:hidden">
            <Link href="/contact" prefetch={prefetchPages}>
              {common("startProject")}
            </Link>
          </Button>
          <MobileMenu className="-mr-3 lg:hidden" />
        </div>
      </Container>
    </header>
  );
}
