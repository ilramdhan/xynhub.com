"use client";

import { useRef } from "react";
import { MotionEffect } from "./motion-effect";

/**
 * Wrap an `<ol>` of steps and a `<ul>` with their names. From 1024px the name of the step being
 * read gets `data-active`. Without GSAP no name has it.
 */
export function StepMarker(props: Omit<React.ComponentProps<"div">, "ref">) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={ref} {...props} />
      <MotionEffect name="StepMarkerEffect" target={ref} />
    </>
  );
}
