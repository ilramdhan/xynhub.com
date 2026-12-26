"use client";

import { MenuIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { mainNav, prefetchPages } from "@/config/site";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageLink } from "./language-link";
import { NavLink } from "./nav-link";
import { ThemeToggle } from "./theme-toggle";

export function MobileMenu({ className }: { className?: string }) {
  const t = useTranslations("layout");
  const common = useTranslations("common");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // The browser's back button closes it too.
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("openMenu")} className={className}>
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent closeLabel={t("closeMenu")}>
        <SheetTitle>{t("menu")}</SheetTitle>
        <nav aria-label={t("mainNav")}>
          <ul className="-mx-3 flex flex-col gap-1">
            {mainNav.map((page) => (
              <li key={page}>
                <SheetClose asChild>
                  <NavLink href={`/${page}`} className="text-lead">
                    {t(`nav.${page}`)}
                  </NavLink>
                </SheetClose>
              </li>
            ))}
          </ul>
        </nav>
        <SheetClose asChild>
          <Button asChild>
            <Link href="/contact" prefetch={prefetchPages}>
              {common("startProject")}
            </Link>
          </Button>
        </SheetClose>
        <div className="mt-auto flex items-center justify-between">
          <LanguageLink className="-ml-3 px-3" />
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
