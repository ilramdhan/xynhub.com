"use client";

import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

/**
 * Crossfades the page content on navigation. Keyed by the path, so a filter in the query does not.
 * The back button and browsers without view transitions swap at once.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition key={usePathname()} enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
