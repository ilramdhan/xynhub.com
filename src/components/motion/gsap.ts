import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Only effects.tsx may import this file, and only the browser loads it. See D-32.
gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText);

/** Seconds. gsap.test.ts compares these and `bezier` with globals.css. */
export const duration = { base: 0.22, story: 0.7 };

export const bezier = { out: "0.23, 1, 0.32, 1", "in-out": "0.77, 0, 0.175, 1" };

export const ease = {
  out: CustomEase.create("xyn-out", bezier.out),
  inOut: CustomEase.create("xyn-in-out", bezier["in-out"]),
};

// A late font changes line breaks, and with them every position below. Undefined in unit tests.
globalThis.document?.fonts.addEventListener("loadingdone", () => ScrollTrigger.refresh());

export { gsap, ScrollTrigger, SplitText, useGSAP };
