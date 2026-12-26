import { DM_Sans, Space_Mono, Syne } from "next/font/google";

const syne = Syne({
  subsets: ["latin"],
  weight: ["700", "800"],
  display: "swap",
  variable: "--font-syne",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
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
export const fontVariables = `${syne.variable} ${dmSans.variable} ${spaceMono.variable}`;
