import { expect, test } from "@playwright/test";

for (const [accept, locale] of [
  ["id-ID", "id"],
  ["en-US", "en"],
  ["fr-FR", "id"],
] as const) {
  test(`/ sends a ${accept} browser to /${locale}`, async ({ browser }) => {
    const context = await browser.newContext({ locale: accept });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(new RegExp(`/${locale}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await context.close();
  });
}

test("unprefixed paths get a locale, API paths and files do not", async ({ request }) => {
  const get = (path: string) =>
    request.get(path, { maxRedirects: 0, headers: { "Accept-Language": "id" } });

  const page = await get("/apiary");
  expect(page.status()).toBe(307);
  expect(page.headers().location).toMatch(/\/id\/apiary$/);
  expect((await get("/api/missing")).status()).toBe(404);
  expect((await get("/missing.txt")).status()).toBe(404);
  expect((await get("/id/missing")).status()).toBe(404);
});
