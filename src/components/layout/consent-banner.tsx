"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { type Choice, choose, consent, start, stop, subscribe, track } from "@/lib/analytics";
import { Container } from "./container";

export const SETTINGS_EVENT = "analytics-settings";

/** Not a dialog: it takes no focus on its own and the page stays usable. */
export function ConsentBanner() {
  const t = useTranslations("layout");
  // `undefined` on the server and while hydrating, so a visitor who has chosen never sees it.
  const choice = useSyncExternalStore(subscribe, consent, () => undefined);
  const [reopened, setReopened] = useState(false);
  const banner = useRef<HTMLElement>(null);
  const from = useRef<HTMLElement>(null);
  const open = choice === null || (reopened && choice !== undefined);

  useEffect(() => {
    if (choice === "granted") start();
    else if (choice !== undefined) stop();
  }, [choice]);

  useEffect(() => {
    // ponytail: left clicks and Enter only. Add `auxclick` if middle clicks should count.
    const click = (event: MouseEvent) => {
      if ((event.target as Element).closest('a[href^="https://wa.me/"]')) track("whatsapp_click");
    };
    const settings = (event: Event) => {
      flushSync(() => setReopened(true));
      banner.current?.focus();
      // Safari does not focus a clicked button, so the event names it.
      from.current = (event as CustomEvent<HTMLElement>).detail;
    };
    document.addEventListener("click", click);
    window.addEventListener(SETTINGS_EVENT, settings);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener(SETTINGS_EVENT, settings);
    };
  }, []);

  // Keyboard focus scrolls to above the banner instead of landing under it.
  useEffect(() => {
    const element = banner.current;
    if (!open || !element) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.scrollPaddingBottom = `${element.offsetHeight}px`;
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.scrollPaddingBottom = "";
    };
  }, [open]);

  if (!open) return null;

  const decide = (next: Choice) => {
    // The buttons go away, so the focus returns to where it came from.
    if (banner.current?.contains(document.activeElement)) {
      const target = from.current?.isConnected ? from.current : document.getElementById("main");
      target?.focus({ preventScroll: true });
    }
    setReopened(false);
    choose(next);
  };

  return (
    <section
      ref={banner}
      tabIndex={-1}
      aria-label={t("consent.region")}
      onFocus={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          from.current = event.relatedTarget as HTMLElement | null;
        }
      }}
      className="sticky bottom-0 z-40 border-t bg-background [view-transition-name:consent] focus-visible:-outline-offset-2"
    >
      <Container className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <p className="max-w-[65ch] text-sm">
          {t("consent.text")}{" "}
          <Link href="/legal/privacy" className="text-link underline">
            {t("nav.privacy")}
          </Link>
        </p>
        <div className="grid shrink-0 grid-cols-2 gap-3">
          {(["granted", "denied"] as const).map((value) => (
            <Button
              key={value}
              variant="outline"
              className="h-auto min-h-11 px-3 py-2 whitespace-normal sm:px-5"
              onClick={() => decide(value)}
            >
              {t(value === "granted" ? "consent.accept" : "consent.decline")}
            </Button>
          ))}
        </div>
      </Container>
    </section>
  );
}
