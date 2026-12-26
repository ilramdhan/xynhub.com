"use client";

import { useRef } from "react";
import { MotionEffect } from "./motion-effect";

/** Wrap an article: a 2px line under the header shows how far it has been read. */
export function ScrollProgress({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={ref}>
        <div
          aria-hidden
          // Not `scale-x-0`: GSAP cannot take back what it did to the CSS `scale` property.
          className="pointer-events-none fixed inset-x-0 top-16 z-30 h-0.5 origin-left [transform:scaleX(0)] bg-link"
        />
        {children}
      </div>
      <MotionEffect name="ScrollProgressEffect" target={ref} />
    </>
  );
}
