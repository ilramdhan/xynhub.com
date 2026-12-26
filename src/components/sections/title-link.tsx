import { ViewTransition } from "react";
import { Link } from "@/i18n/navigation";

/**
 * The title of a case study. It moves to the title with the same slug on the next page, so a slug
 * may appear only once per page.
 */
export function CaseStudyTitle({ slug, children }: { slug: string; children: string }) {
  return (
    <ViewTransition name={`case-study-${slug}`} share="title" default="none">
      {/* As wide as the text, or it would be scaled by the width of its column. */}
      <span className="block w-fit">{children}</span>
    </ViewTransition>
  );
}

/** A heading that links to its page. `label` says where it leads, for screen readers. */
export function TitleLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      // Padding, so that one and two line titles start at the same height.
      className="inline-flex min-h-11 items-center py-2 hover:underline"
    >
      {children}
    </Link>
  );
}
