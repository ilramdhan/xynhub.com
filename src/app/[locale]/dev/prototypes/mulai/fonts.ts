import { Atkinson_Hyperlegible_Next, Gabarito } from "next/font/google";

const display = Gabarito({ subsets: ["latin"], display: "swap", variable: "--m-display" });
const body = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  display: "swap",
  variable: "--m-body",
});

export const fontVariables = `${display.variable} ${body.variable}`;
