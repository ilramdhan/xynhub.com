"use client";

import { prefetchPages } from "@/config/site";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Underlined on its own page and on the pages below it. */
export function NavLink({
  href,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  const pathname = usePathname();
  const current = pathname === href ? "page" : pathname.startsWith(`${href}/`) || undefined;

  return (
    <Link
      href={href}
      prefetch={prefetchPages}
      aria-current={current}
      className={cn(
        "flex min-h-11 items-center rounded-lg px-3 font-medium underline-offset-8 transition-colors hover:bg-accent aria-[current]:underline aria-[current]:decoration-2",
        className,
      )}
      {...props}
    />
  );
}
