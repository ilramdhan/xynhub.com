import { beforeEach, expect, test, vi } from "vitest";
import * as content from "@/server/api/content";
import sitemap from "./sitemap";

vi.mock("@/config/env", () => ({ env: { SITE_URL: "https://xyn.test" } }));
vi.mock("@/server/api/content");

const page = (slugs: string[], nextCursor: string | null = null) =>
  ({
    data: slugs.map((slug) => ({ slug, updatedAt: "2026-01-01" })),
    meta: { nextCursor },
  }) as never;

beforeEach(() => {
  vi.mocked(content.getServices).mockResolvedValue([]);
  vi.mocked(content.getCaseStudies).mockResolvedValue(page([]));
});

test("an untranslated article points only to the language it has", async () => {
  vi.mocked(content.getArticles).mockImplementation(async (locale) =>
    page(locale === "en" ? ["both", "english"] : ["both"]),
  );
  const entries = await sitemap();
  const languages = (url: string) =>
    entries.filter((entry) => entry.url === url).map((entry) => entry.alternates!.languages);

  expect(languages("https://xyn.test/en/insights/english")).toEqual([
    {
      en: "https://xyn.test/en/insights/english",
      "x-default": "https://xyn.test/en/insights/english",
    },
  ]);
  expect(languages("https://xyn.test/id/insights/english")).toEqual([]);
  expect(languages("https://xyn.test/id/insights/both")).toEqual([
    {
      id: "https://xyn.test/id/insights/both",
      en: "https://xyn.test/en/insights/both",
      "x-default": "https://xyn.test/insights/both",
    },
  ]);
});

test("follows cursors, and stops when they go in circles", async () => {
  vi.mocked(content.getArticles).mockImplementation(async (_, query) =>
    query?.cursor ? page(["second"]) : page(["first"], "A"),
  );
  const urls = (await sitemap()).map(({ url }) => url);
  expect(urls).toContain("https://xyn.test/id/insights/first");
  expect(urls).toContain("https://xyn.test/id/insights/second");

  vi.mocked(content.getArticles).mockImplementation(async (_, query) =>
    page([], query?.cursor === "A" ? "B" : "A"),
  );
  await expect(sitemap()).rejects.toThrow("repeats a cursor");
});
