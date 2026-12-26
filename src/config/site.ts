// Shared by server and client code, so never import env.ts here.

export const site = {
  email: "info@xynhub.com",
  whatsapp: { label: "+62 857-2345-8828", href: "https://wa.me/6285723458828" },
} as const;

// Each entry is both the path segment and the key in `layout.nav`.
export const mainNav = ["services", "work", "about", "insights"] as const;
export const footerNav = ["services", "work", "about", "ecosystem", "insights", "faq"] as const;
export const legalNav = ["privacy", "terms"] as const;
