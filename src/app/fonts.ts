import { DM_Sans, Space_Mono } from "next/font/google";

const dmSans = DM_Sans({
  subsets: ["latin"],
  // Variable, so headings get the display cut through optical sizing.
  axes: ["opsz"],
  display: "swap",
  variable: "--font-dm-sans",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-space-mono",
  // Only code blocks use it, so do not preload it on every page.
  preload: false,
});

/** Goes on <html>: globals.css reads these variables from the root element. */
export const fontVariables = `${dmSans.variable} ${spaceMono.variable}`;
