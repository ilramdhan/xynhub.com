import { expect, test, type APIRequestContext } from "@playwright/test";

test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "Only requests");

/** Sitemap entries as paths. The host comes from the build, which the first test checks. */
async function sitemap(request: APIRequestContext) {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  return [...(await response.text()).matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => ({
    url: /<loc>([^<]+)<\/loc>/.exec(entry!)![1]!,
    languages: Object.fromEntries(
      [...entry!.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]),
    ),
  }));
}

test("every sitemap URL answers 200 and has its pair", async ({ request, baseURL }) => {
  test.slow();
  const entries = await sitemap(request);
  const urls = new Set(entries.map(({ url }) => url));
  // 8 fixed pages, 6 services, 6 case studies and 3 articles, in two languages.
  expect(urls.size).toBe(46);
  expect(entries).toHaveLength(46);

  for (const { url, languages } of entries) {
    const rest = url.slice(`${baseURL}/id`.length);
    expect(languages, url).toEqual({
      id: `${baseURL}/id${rest}`,
      en: `${baseURL}/en${rest}`,
      "x-default": `${baseURL}${rest || "/"}`,
    });
    expect(urls.has(languages.id!) && urls.has(languages.en!), url).toBe(true);

    const response = await request.get(url, { maxRedirects: 0 });
    expect(response.status(), url).toBe(200);
    const html = await response.text();
    expect(html, url).toContain(`<link rel="canonical" href="${url}"/>`);
    expect(html, url).toContain(`${baseURL}/${url.includes("/id") ? "id" : "en"}/opengraph-image`);
  }
});

test("no internal link is broken, and the sitemap has every indexable page", async ({
  request,
  baseURL,
}) => {
  test.slow();
  const listed = new Set((await sitemap(request)).map(({ url }) => new URL(url).pathname));
  const paths = ["/id", "/en"];
  const seen = new Set(paths);
  const anchors = new Map<string, Set<string>>();
  const ids = new Map<string, Set<string>>();

  for (const path of paths) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    ids.set(path, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!)));
    for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
      const link = new URL(href!.replaceAll("&amp;", "&"), `${baseURL}${path}`);
      if (link.origin !== baseURL) continue;
      if (link.hash) {
        const id = decodeURIComponent(link.hash.slice(1));
        anchors.set(link.pathname, (anchors.get(link.pathname) ?? new Set()).add(id));
      }
      if (!seen.has(link.pathname)) {
        seen.add(link.pathname);
        paths.push(link.pathname);
      }
    }
  }
  for (const [path, wanted] of anchors) {
    for (const id of wanted) expect(ids.get(path)?.has(id), `${path}#${id}`).toBe(true);
  }
  expect(paths.filter((path) => !path.includes("/legal/")).toSorted()).toEqual(
    [...listed].toSorted(),
  );
});

test("structured data is absolute and says only what is known", async ({ request, baseURL }) => {
  const types: string[] = [];
  for (const path of [
    "/id",
    "/en/services/custom-software",
    "/id/work/retail-pos",
    "/en/insights/laravel-vs-golang",
  ]) {
    const html = await (await request.get(path)).text();
    for (const [, json] of html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    )) {
      const schema = JSON.parse(json!);
      expect(schema["@context"]).toBe("https://schema.org");
      types.push(schema["@type"]);
      expect(json).not.toMatch(/rating|review/i);
      for (const [url] of json!.matchAll(/https?:\/\/[^"]+/g)) {
        if (url !== "https://schema.org") expect(url.startsWith(baseURL!), url).toBe(true);
      }
    }
  }
  expect(types).toEqual([
    "Organization",
    "Service",
    "BreadcrumbList",
    "BreadcrumbList",
    "Article",
    "BreadcrumbList",
  ]);
});

test("images, icons and the manifest are served", async ({ request }) => {
  for (const [path, type] of [
    ["/id/opengraph-image", "image/png"],
    ["/en/opengraph-image", "image/png"],
    ["/icon.png", "image/png"],
    ["/favicon.ico", "image/x-icon"],
    ["/manifest.webmanifest", "application/manifest+json"],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toContain(type);
  }
  // The proxy sends an unknown locale to /id/xx/opengraph-image first.
  expect((await request.get("/xx/opengraph-image")).status()).toBe(404);
});

test("nothing outside production may be indexed", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  // Crawling stays allowed, or the noindex below would never be read.
  expect(robots).not.toContain("Disallow");
  expect(robots).not.toContain("Sitemap");
  for (const path of ["/id", "/en/services/custom-software", "/id/dev/ui"]) {
    expect(await (await request.get(path)).text(), path).toContain(
      '<meta name="robots" content="noindex, nofollow"/>',
    );
  }
});
