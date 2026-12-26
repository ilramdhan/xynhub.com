"use client";

import { useRef } from "react";
import { MotionEffect } from "./motion-effect";

/** H1 whose lines rise 12px once on load. Text only: the split replaces the nodes inside. */
export function SplitHeading({
  children,
  ...props
}: Omit<React.ComponentProps<"h1">, "ref"> & { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  return (
    <>
      <h1 ref={ref} {...props}>
        {children}
      </h1>
      <MotionEffect name="SplitHeadingEffect" target={ref} />
    </>
  );
}
