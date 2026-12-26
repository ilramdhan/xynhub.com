import { expect, test } from "vitest";
import { fixtures } from "./fixtures";

// Importing the module already validates every fixture against the contract.
test("both locales publish the same entries", () => {
  const keys = ({ services, caseStudies, articles, faqs, products }: typeof fixtures.id) => [
    ...[services, caseStudies, articles, products].map((items) => items.map(({ slug }) => slug)),
    faqs.map(({ id }) => id),
  ];
  expect(keys(fixtures.id)).toEqual(keys(fixtures.en));
});

test("fixtures avoid claims and words that docs/CONTENT.md bans", () => {
  const text = JSON.stringify(fixtures).toLowerCase();
  const banned = [
    "24/7",
    "99.9",
    "99,9",
    "Mutu Gading",
    "many of our clients",
    "10 juta pengguna",
    "10 million users",
    "SLA-backed",
    "top-tier",
    "cutting-edge",
    "world-class",
    "seamless",
    "empower",
    "leverage",
    "robust",
    "kelas dunia",
    "terkini",
    "solusi inovatif",
    "solusi terbaik",
    "transformasi digital",
    "digital transformation",
    "revolusioner",
    "unlock",
    "—",
    "!",
  ];
  expect(banned.filter((word) => text.includes(word.toLowerCase()))).toEqual([]);
});

test.each(["id", "en"] as const)(
  "%s fixtures are complete and reference real entries",
  (locale) => {
    const { services, caseStudies, articles, faqs, products } = fixtures[locale];
    expect([services.length, caseStudies.length, articles.length]).toEqual([6, 6, 3]);

    const slugs = caseStudies.map(({ slug }) => slug);
    const faqIds = faqs.map(({ id }) => id);
    for (const keys of [
      slugs,
      faqIds,
      ...[services, articles, products].map((items) => items.map(({ slug }) => slug)),
    ]) {
      expect(new Set(keys).size).toBe(keys.length);
    }
    for (const service of services) {
      expect(slugs).toEqual(expect.arrayContaining(service.relatedCaseStudySlugs));
      expect(faqIds).toEqual(expect.arrayContaining(service.relatedFaqIds));
    }
    for (const { diagram } of caseStudies) {
      const nodes = diagram.nodes.map(({ id }) => id);
      expect(new Set(nodes).size).toBe(nodes.length);
      expect(nodes).toEqual(
        expect.arrayContaining(diagram.edges.flatMap(({ from, to }) => [from, to])),
      );
    }
  },
);

test("diagrams have the same topology in both locales", () => {
  const topology = ({ caseStudies }: typeof fixtures.id) =>
    caseStudies.map(({ diagram }) => ({
      nodes: diagram.nodes.map(({ id }) => id),
      edges: diagram.edges,
    }));
  expect(topology(fixtures.id)).toEqual(topology(fixtures.en));
});
