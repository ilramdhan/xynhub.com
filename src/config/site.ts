// Shared by server and client code, so never import env.ts here.

export const site = {
  email: "hello@xynhub.com",
  whatsapp: { label: "+62 857-2345-8828", href: "https://wa.me/6285723458828" },
} as const;

// Each entry is both the path segment and the key in `layout.nav`.
export const mainNav = ["services", "work", "about", "insights"] as const;
export const footerNav = ["services", "work", "about", "ecosystem", "insights", "faq"] as const;
export const legalNav = ["privacy", "terms"] as const;

/**
 * For links to pages that do not exist yet, because prefetching them logs a 404 on every page.
 * Temporary: delete it and its uses once /services, /work, /about, /insights, /ecosystem, /faq,
 * /contact and /legal/* are built.
 */
export const prefetchPages = false;
