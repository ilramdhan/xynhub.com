import { expect, test } from "@playwright/test";

test("home page renders with its stylesheet", async ({ page }) => {
  const failed: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });

  const response = await page.goto("/id");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Perluas Batas Digital Anda.");
  // Tailwind's reset removes the browser's default body margin.
  await expect(page.locator("body")).toHaveCSS("margin", "0px");
  expect(failed.filter((entry) => !entry.endsWith("/favicon.ico"))).toEqual([]);
});
