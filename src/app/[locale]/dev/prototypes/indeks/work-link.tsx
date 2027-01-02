"use client";

import type { ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";

/** The only navigation item that has pages below it inside this prototype. */
export function WorkLink({ className, children }: { className?: string; children: ReactNode }) {
  const below = usePathname().includes("/indeks/work/");
  return (
    <Link className={className} href="/work" aria-current={below ? "true" : undefined}>
      {children}
    </Link>
  );
}
