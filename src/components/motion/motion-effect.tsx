"use client";

import { useEffect, useState } from "react";

type Effects = typeof import("./effects");

export type EffectProps = {
  target: React.RefObject<HTMLElement | null>;
  /** The content was readable for a while before GSAP arrived. */
  late: boolean;
};

export const motionOk = "(prefers-reduced-motion: no-preference)";

// About the time it takes to look at a new page and start reading.
const LATE_AFTER_MS = 300;

let loaded: Effects | undefined;

/** When the visitor first saw this page. The browser reports a paint for the first page only. */
function seenAt() {
  const [entry] = performance.getEntriesByType("navigation");
  if (entry && new URL(entry.name).pathname !== location.pathname) return performance.now();
  return performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
}

/**
 * Loads GSAP after hydration and runs one effect on `target`. Renders nothing, so content never
 * depends on it. Place it after the target: refs are attached in tree order.
 */
export function MotionEffect({
  name,
  target,
  media = motionOk,
}: {
  name: keyof Effects;
  target: EffectProps["target"];
  media?: string;
}) {
  // Already loaded means a client navigation: the effect starts before the first paint.
  const [state, setState] = useState(loaded && { effects: loaded, late: false });

  useEffect(() => {
    // ponytail: checked once, so turning reduced motion off takes effect on the next page.
    if (loaded || !matchMedia(media).matches) return;
    let mounted = true;
    const seen = seenAt();
    import("./effects").then(
      (effects) => {
        loaded = effects;
        // Hydration can come before the first paint, so an unknown time is asked for again.
        const since = seen ?? seenAt();
        const late = since !== undefined && performance.now() - since > LATE_AFTER_MS;
        if (mounted) setState({ effects, late });
      },
      () => {}, // Without the chunk the page simply stays still.
    );
    return () => {
      mounted = false;
    };
  }, [media]);

  if (!state) return null;
  const Effect = state.effects[name];
  return <Effect target={target} late={state.late} />;
}
