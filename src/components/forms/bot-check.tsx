"use client";

import type { Turnstile, TurnstileInstance } from "@marsidev/react-turnstile";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

const WAIT_MS = 5000;
/** Below this the flexible widget, at least 300px wide, would not fit. Same as `@xs`. */
const FLEXIBLE_FROM_PX = 320;

export type BotCheckHandle = {
  /** Waits a short while for a token, or says which message under `forms` to show. */
  token: () => Promise<{ token: string } | { error: "botCheck" | "botCheckFailed" }>;
  /** A token is good for one request. */
  reset: () => void;
};

/** The Turnstile widget, loaded only once the form is near the screen. */
export function BotCheck({
  action,
  ref,
}: {
  action: "leads" | "waitlist";
  ref: React.Ref<BotCheckHandle>;
}) {
  const locale = useLocale();
  const { resolvedTheme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<TurnstileInstance>(undefined);
  const check = useRef({ token: "", loaded: false, failed: false, interactive: false });
  const requested = useRef(false);
  const [library, setLibrary] = useState<{
    Widget: typeof Turnstile;
    size: "flexible" | "compact";
  }>();

  const load = useCallback(() => {
    if (requested.current) return;
    requested.current = true;
    import("@marsidev/react-turnstile").then(
      (module) =>
        setLibrary({
          Widget: module.Turnstile,
          size: (box.current?.clientWidth ?? 0) >= FLEXIBLE_FROM_PX ? "flexible" : "compact",
        }),
      () => {
        check.current.failed = true;
      },
    );
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && load(),
      { rootMargin: "400px" },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, [load]);

  useImperativeHandle(ref, () => {
    const reset = () => {
      const current = check.current;
      current.token = "";
      // Without a widget there is nothing to try again.
      if (!current.loaded) return;
      current.failed = false;
      widget.current?.reset();
    };
    return {
      reset,
      async token() {
        load();
        const current = check.current;
        if (current.failed && current.loaded) reset();
        const end = Date.now() + WAIT_MS;
        // A challenge that needs a click will not solve itself while we wait.
        while (!current.token && !current.failed && !current.interactive && Date.now() < end) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        if (current.token) return { token: current.token };
        return { error: current.failed || !current.loaded ? "botCheckFailed" : "botCheck" };
      },
    };
  }, [load]);

  const fail = () => {
    check.current.token = "";
    check.current.failed = true;
  };
  const drop = () => {
    check.current.token = "";
  };

  return (
    // The height of the widget is taken before it loads, so nothing moves.
    <div ref={box} className="@container">
      <div className="min-h-35 @xs:min-h-16.25">
        {library && (
          <library.Widget
            ref={widget}
            siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
            options={{
              action,
              language: locale,
              theme: resolvedTheme === "dark" ? "dark" : "light",
              size: library.size,
              responseField: false,
            }}
            scriptOptions={{ onError: fail }}
            // Also called when a new theme draws the widget again.
            onWidgetLoad={() => {
              // Not a new object: a submit may be waiting on this one.
              Object.assign(check.current, {
                token: "",
                loaded: true,
                failed: false,
                interactive: false,
              });
            }}
            onSuccess={(token) => {
              Object.assign(check.current, { token, failed: false, interactive: false });
            }}
            onExpire={drop}
            onTimeout={drop}
            onError={fail}
            onUnsupported={fail}
            onBeforeInteractive={() => {
              check.current.interactive = true;
            }}
            onAfterInteractive={() => {
              check.current.interactive = false;
            }}
          />
        )}
      </div>
    </div>
  );
}
