import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

const tokens = (selector: string) => {
  const block = css.split(`\n${selector} {`)[1]?.split("\n}")[0] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]),
  );
};

const light = tokens(":root");
const dark = { ...light, ...tokens(".dark") };

const luminance = (hex: string) => {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a = "", b = "") => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// "Kontras terukur" in DESIGN.md, row by row.
test.each([
  ["white on primary", light["primary-foreground"], light.primary, 5.15],
  ["light link on background", light.link, light.background, 5.15],
  ["light link on surface", light.link, light.surface, 4.84],
  ["dark link on light background", dark.link, light.background, 2.64],
  ["primary on dark background", dark.primary, dark.background, 2.75],
  ["dark link on background", dark.link, dark.background, 5.37],
  ["dark link on surface", dark.link, dark.surface, 4.59],
  ["light muted on background", light["muted-foreground"], light.background, 6.11],
  ["light muted on surface", light["muted-foreground"], light.surface, 5.75],
  ["dark muted on background", dark["muted-foreground"], dark.background, 7.51],
  ["dark muted on surface", dark["muted-foreground"], dark.surface, 6.41],
  ["dark neutral on brand-tint", light.foreground, light["brand-tint"], 7.59],
  ["light foreground on hover", light.foreground, light.accent, 12.37],
  ["dark foreground on hover", dark.foreground, dark.accent, 9.59],
  ["light muted on hover", light["muted-foreground"], light.accent, 5.34],
  ["dark muted on hover", dark["muted-foreground"], dark.accent, 5.09],
  ["light link on hover", light.link, light.accent, 4.49],
  ["dark link on hover", dark.link, dark.accent, 3.64],
])("%s", (_, text, background, ratio) => {
  expect(contrast(text, background).toFixed(2)).toBe(ratio.toFixed(2));
});

// Minimums in DESIGN.md that have no measured row.
test.each([
  ["light", light],
  ["dark", dark],
])("%s field borders, errors and hovered buttons are readable", (_, theme) => {
  for (const background of [theme.background, theme.surface]) {
    expect(contrast(theme.input, background)).toBeGreaterThanOrEqual(3);
    expect(contrast(theme.destructive, background)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(theme["primary-foreground"], theme["primary-hover"])).toBeGreaterThanOrEqual(4.5);
});
