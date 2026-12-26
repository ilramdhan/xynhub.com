import { notFound } from "next/navigation";

// Without this the title falls back to the layout's once the browser has rendered the page.
export { generateMetadata } from "../not-found";

/** Unmatched paths only reach `[locale]/not-found.tsx` when a route calls notFound(). */
export default function MissingPage() {
  notFound();
}
