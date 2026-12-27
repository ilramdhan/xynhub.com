import { expect, test, type Page, type Route } from "@playwright/test";

// Only the success tests reach the real route and Cloudflare, with its test keys. The others get
// this widget, so they need no network and every token is a different one.
const WIDGET = "https://challenges.cloudflare.com/turnstile/v0/api.js*";
const widget = `(() => {
  let count = 0;
  let options;
  const solve = () => setTimeout(() => options.callback("token-" + ++count), 50);
  window.turnstile = {
    render: (_, given) => ((options = given), solve(), "widget"),
    reset: solve,
    remove: () => {},
    getResponse: () => "token-" + count,
  };
  window[new URL(document.currentScript.src).searchParams.get("onload")]();
})()`;

const forms = [
  {
    endpoint: "leads",
    path: "/id/contact",
    submit: "Kirim Kebutuhan Proyek",
    success: "Pesan Anda terkirim",
    failure: "Pesan belum terkirim",
    first: /^Nama/,
    fill: async (page: Page) => {
      await page.locator("main [name=name]").fill("Budi Santoso");
      await page.locator("main [name=email]").fill("budi@contoh.com");
      await page.getByRole("combobox", { name: /Layanan yang dibutuhkan/ }).click();
      await page.getByRole("option", { name: "Konsultasi IT dan strategi teknologi" }).click();
      await page.locator("main [name=message]").fill("Kami perlu sistem perawatan mesin.");
      await page.getByRole("checkbox").click();
    },
  },
  {
    endpoint: "waitlist",
    path: "/id/ecosystem",
    submit: "Gabung Waitlist",
    success: "Anda masuk waitlist Xyn ERP",
    failure: "Email belum terdaftar",
    first: /^Email/,
    fill: async (page: Page) => {
      await page.locator("main [name=email]").fill("budi@contoh.com");
      await page.locator("main [name=product]").selectOption("xyn-erp");
      await page.getByRole("checkbox").click();
    },
  },
];

const problem = (status: number, code: string, extra = {}, headers = {}) => ({
  status,
  headers: { "Content-Type": "application/problem+json", ...headers },
  body: JSON.stringify({ status, code, ...extra }),
});

/** Records what the form sends, and answers with the next response. The last one repeats. */
async function answer(
  page: Page,
  endpoint: string,
  ...responses: Parameters<Route["fulfill"]>[0][]
) {
  const sent: { key: string; body: Record<string, unknown> }[] = [];
  await page.route(`**/api/${endpoint}`, async (route) => {
    const request = route.request();
    sent.push({ key: request.headers()["idempotency-key"]!, body: request.postDataJSON() });
    await route.fulfill(responses[Math.min(sent.length, responses.length) - 1]);
  });
  return sent;
}

for (const form of forms) {
  test.describe(form.endpoint, () => {
    const button = (page: Page) => page.getByRole("button", { name: form.submit });
    const alert = (page: Page) => page.locator("main form [role=alert]");

    test.beforeEach(async ({ page }) => {
      await page.route(WIDGET, (route) =>
        route.fulfill({ contentType: "text/javascript", body: widget }),
      );
      await page.goto(form.path);
      await expect(button(page)).toBeEnabled();
    });

    test("a message that arrives is confirmed, and takes the focus", async ({ page }) => {
      test.slow();
      await page.unroute(WIDGET);
      await page.reload();
      await expect(button(page)).toBeEnabled();
      await form.fill(page);
      await button(page).click();
      await expect(page.getByRole("group", { name: form.success })).toBeFocused({
        timeout: 15_000,
      });
      expect(new URL(page.url()).search).toBe("");
    });

    test("wrong fields get one summary and the first one the focus", async ({ page }) => {
      const sent = await answer(page, form.endpoint, { status: 201 });
      await button(page).click();
      await expect(alert(page)).toHaveCount(1);
      await expect(alert(page)).toContainText("perlu diperbaiki");
      await expect(page.locator("main form :focus")).toHaveAccessibleName(form.first);
      await expect(page.locator("main form :focus")).toHaveAccessibleDescription(/\S/);
      expect(sent).toEqual([]);
    });

    test("a field is checked when the visitor leaves it", async ({ page }) => {
      const email = page.locator("main [name=email]");
      await email.fill("budi@");
      await email.blur();
      await expect(email).toHaveAccessibleDescription(/Tulis email lengkap/);
      await expect(alert(page)).toHaveCount(0);
      await email.fill("budi@contoh.com");
      await email.blur();
      await expect(email).not.toHaveAttribute("aria-invalid", "true");
    });

    test("a normal send has a token, consent and an empty honeypot", async ({ page }) => {
      const sent = await answer(page, form.endpoint, problem(503, "unavailable"));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText(form.failure);
      expect(sent[0]!.body).toMatchObject({ consent: true, locale: "id" });
      expect(sent[0]!.body.turnstileToken).toBeTruthy();
      expect(sent[0]!.body).not.toHaveProperty("website");
      for (const value of Object.values(sent[0]!.body)) expect(value).not.toBe("");
    });

    test("503 keeps what was typed and offers the other ways", async ({ page }) => {
      await answer(page, form.endpoint, problem(503, "unavailable"));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Form sedang tidak bisa menerima pesan");
      await expect(page.locator("main [name=email]")).toHaveValue("budi@contoh.com");
      const whatsapp = alert(page).getByRole("link", { name: "Chat WhatsApp" });
      await expect(whatsapp).toHaveAttribute("target", "_blank");
      // Nothing typed is in the DOM, where analytics would read it. The click adds it.
      await expect(whatsapp).toHaveAttribute("href", "https://wa.me/6285723458828");
      if (form.endpoint === "leads") {
        await page
          .context()
          .route("https://wa.me/**", (route) => route.fulfill({ contentType: "text/html" }));
        const opened = page.waitForEvent("popup");
        await whatsapp.click();
        await expect(await opened).toHaveURL(/\?text=.*Budi%20Santoso.*perawatan%20mesin/);
        await expect(page).toHaveURL(/\/id\/contact$/);
      }
      await expect(alert(page).getByRole("link", { name: "info@xynhub.com" })).toBeVisible();
    });

    test("422 marks a field the visitor can see", async ({ page }) => {
      const errors = [{ field: "email", code: "invalid_format" }];
      await answer(page, form.endpoint, problem(422, "validation_failed", { errors }));
      await form.fill(page);
      await button(page).click();
      await expect(page.locator("main [name=email]")).toBeFocused();
      await expect(page.locator("main [name=email]")).toHaveAttribute("aria-invalid", "true");
    });

    test("422 on an unseen field gets the general message", async ({ page }) => {
      const errors = [{ field: "", code: "unrecognized_keys" }];
      await answer(page, form.endpoint, problem(422, "validation_failed", { errors }));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Ada isian yang belum sesuai");
    });

    test("429 says how long to wait", async ({ page }) => {
      await answer(page, form.endpoint, problem(429, "rate_limited", {}, { "Retry-After": "90" }));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("2 menit");
    });

    test("offline is named, and nothing is sent", async ({ page, context }) => {
      const sent = await answer(page, form.endpoint, { status: 201 });
      await form.fill(page);
      await context.setOffline(true);
      await button(page).click();
      await expect(alert(page)).toContainText("sedang offline");
      expect(sent).toEqual([]);
    });

    test("a lost connection is named", async ({ page }) => {
      await page.route(`**/api/${form.endpoint}`, (route) => route.abort("connectionreset"));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Koneksi ke situs kami terputus");
      await expect(alert(page)).toContainText("mungkin belum");
    });

    test("after an unknown result a changed form keeps its key until the 409", async ({ page }) => {
      const keys: string[] = [];
      await page.route(`**/api/${form.endpoint}`, async (route) => {
        keys.push(route.request().headers()["idempotency-key"]!);
        if (keys.length === 1) return route.abort("connectionreset");
        return route.fulfill(problem(409, "idempotency_conflict"));
      });
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Koneksi ke situs kami terputus");
      await page.locator("main [name=email]").fill("lain@contoh.com");
      await button(page).click();
      await expect(alert(page)).toContainText("Kiriman sebelumnya");
      expect(keys[1]).toBe(keys[0]);
      await button(page).click();
      await expect.poll(() => keys.length).toBe(3);
      expect(keys[2]).not.toBe(keys[0]);
    });

    test("a double click sends once", async ({ page }) => {
      let count = 0;
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route(`**/api/${form.endpoint}`, async (route) => {
        count++;
        await held;
        await route.fulfill(problem(503, "unavailable"));
      });
      await form.fill(page);
      await button(page).dblclick();
      await expect(page.locator("main form [aria-busy=true]")).toHaveCount(1);
      // What is on screen stays what was sent.
      await expect(button(page)).toHaveCount(0);
      await expect(page.locator("main form [inert] [name=email]")).toHaveCount(1);
      await expect(page.locator("main form :focus")).toHaveAttribute("type", "submit");
      release();
      await expect(alert(page)).toContainText(form.failure);
      expect(count).toBe(1);
    });

    test("a retry goes through sending, with the same key and a new token", async ({ page }) => {
      const sent = await answer(page, form.endpoint, problem(429, "rate_limited"));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText(form.failure);
      const first = await alert(page).elementHandle();
      await button(page).click();
      await expect.poll(() => sent.length).toBe(2);
      await expect(alert(page)).toContainText(form.failure);
      // A new element, so it is announced again.
      expect(await first!.evaluate((element) => element.isConnected)).toBe(false);
      expect(sent[1]!.key).toBe(sent[0]!.key);
      expect(sent[1]!.body.turnstileToken).not.toBe(sent[0]!.body.turnstileToken);

      await page.locator("main [name=email]").fill("lain@contoh.com");
      await button(page).click();
      await expect.poll(() => sent.length).toBe(3);
      expect(sent[2]!.key).not.toBe(sent[0]!.key);
    });

    test("after 409 the same content gets a new key", async ({ page }) => {
      const sent = await answer(page, form.endpoint, problem(409, "idempotency_conflict"));
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Kiriman sebelumnya");
      await button(page).click();
      await expect.poll(() => sent.length).toBe(2);
      expect(sent[1]!.key).not.toBe(sent[0]!.key);
    });

    test("a widget that cannot load is named", async ({ page }) => {
      await page.route("https://challenges.cloudflare.com/**", (route) => route.abort());
      await page.reload();
      await expect(button(page)).toBeEnabled();
      await form.fill(page);
      await button(page).click();
      await expect(alert(page)).toContainText("Pemeriksaan keamanan gagal dimuat");
    });
  });
}

test("a product chosen before the scripts run is kept", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/id/ecosystem", { waitUntil: "commit" });
  const product = page.locator("main [name=product]");
  await product.selectOption("xyn-pos");
  release();
  await expect(page.getByRole("button", { name: "Gabung Waitlist" })).toBeEnabled();
  await page.getByRole("button", { name: "Gabung Waitlist" }).click();
  await expect(page.locator("main form [role=alert]")).toBeVisible();
  await expect(product).toHaveValue("xyn-pos");
});

test("a pasted text that is too long is named, not cut", async ({ page }) => {
  await page.goto("/id/contact");
  const message = page.locator("main [name=message]");
  await expect(page.getByRole("button", { name: "Kirim Kebutuhan Proyek" })).toBeEnabled();
  await message.fill("x".repeat(4001));
  await message.blur();
  await expect(message).toHaveAccessibleDescription(/maksimal 4000 karakter/);
  await expect(message).toHaveValue("x".repeat(4001));
});
