import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { bezier, duration } from "./gsap";

test("motion constants match the tokens in globals.css", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  for (const [name, seconds] of Object.entries(duration)) {
    expect(css).toContain(`--transition-duration-${name}: ${Math.round(seconds * 1000)}ms;`);
  }
  for (const [name, points] of Object.entries(bezier)) {
    expect(css).toContain(`--ease-${name}: cubic-bezier(${points});`);
  }
});
