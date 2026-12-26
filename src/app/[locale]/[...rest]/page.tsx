import { notFound } from "next/navigation";

/** Unmatched paths only reach `[locale]/not-found.tsx` when a route calls notFound(). */
export default function MissingPage() {
  notFound();
}
