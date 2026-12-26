"use client";

import { useRef } from "react";
import { MotionEffect } from "./motion-effect";

/** Draws every `path` inside a `role="img"` once, when it scrolls into view. Icons stay as they are. */
export function DrawLines({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={ref}>{children}</div>
      <MotionEffect name="DrawLinesEffect" target={ref} />
    </>
  );
}
