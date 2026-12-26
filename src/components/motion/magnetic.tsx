"use client";

import { useRef } from "react";
import { MotionEffect, motionOk } from "./motion-effect";

export const finePointer = `${motionOk} and (hover: hover) and (pointer: fine)`;

/** Pulls its single child, a button or link, up to 6px towards the mouse. */
export function Magnetic({ children }: { children: React.ReactElement }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span ref={ref} className="contents">
        {children}
      </span>
      <MotionEffect name="MagneticEffect" target={ref} media={finePointer} />
    </>
  );
}
