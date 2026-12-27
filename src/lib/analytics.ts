// Google Analytics, only after the visitor allows it. Browser code, so never import env.ts here.

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "analytics-consent";

export type Choice = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [disable: `ga-disable-${string}`]: boolean;
  }
}

// Holds the choice for this visit where storage is blocked.
let memory: Choice | null = null;
const listeners = new Set<() => void>();

export function consent(): Choice | null {
  if (memory) return memory;
  try {
    const stored = localStorage.getItem(KEY);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    return null;
  }
}

/** Also follows the choices made in other tabs. */
export function subscribe(listener: () => void) {
  const stored = (event: StorageEvent) => {
    if (event.key !== KEY && event.key !== null) return;
    memory = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", stored);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", stored);
  };
}

export function start() {
  window[`ga-disable-${GA_ID}`] = false;
  if (window.gtag) return;
  const dataLayer = (window.dataLayer ??= []);
  window.gtag = function () {
    // gtag.js reads only `arguments` objects, not arrays.
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  // Page changes are counted by Enhanced Measurement, on by default in the GA4 property.
  window.gtag("config", GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(script);
}

/** Whether a reload would lose something the visitor filled in. */
const typed = () =>
  [
    ...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "main input, main textarea",
    ),
  ].some((field) => field.value !== field.defaultValue) ||
  [...document.querySelectorAll("main select")].some(
    (s) => (s as HTMLSelectElement).selectedIndex > 0,
  );

export function stop() {
  window[`ga-disable-${GA_ID}`] = true;
  // gtag.js sets its cookies on the widest domain that takes them.
  const labels = location.hostname.split(".");
  const domains = ["", ...labels.map((_, index) => `; domain=${labels.slice(index).join(".")}`)];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]!.trim();
    if (name !== "_ga" && !name.startsWith("_ga_")) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
  }
  // Only a new load removes a script that has run. The flag above holds until then.
  if (window.gtag && !typed()) location.reload();
}

export function choose(choice: Choice) {
  memory = choice;
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // Blocked or full storage: asked again next time. An older "granted" must not come back.
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Blocked, so there is nothing to read either.
    }
  }
  listeners.forEach((listener) => listener());
}

/** Event names only, never anything the visitor typed. Does nothing without consent. */
export function track(event: "generate_lead" | "join_waitlist" | "whatsapp_click") {
  if (consent() === "granted") window.gtag?.("event", event);
}
