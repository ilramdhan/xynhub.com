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
  // Clients stay anonymous (U2). Their names are not listed here because the repo is public.
  expect(JSON.stringify(fixtures)).not.toMatch(/\b(PT|CV)\b\.? ?[A-Z]/);
  expect(fixtures.en.caseStudies.map(({ clientLabel }) => clientLabel)).toEqual([
    "Textile company",
    "Retail business",
    "Manufacturing company",
    "Personal project, open source",
    "Personal project, architecture showcase",
    "Textile company",
  ]);
});

test.each(["id", "en"] as const)(
  "%s fixtures are complete and reference real entries",
  (locale) => {
    const { services, caseStudies, articles, faqs, products } = fixtures[locale];
    // The slugs are public URLs, listed in docs/CONTENT.md.
    expect(services.map(({ slug }) => slug)).toEqual([
      "custom-software",
      "it-consulting",
      "developer-talent",
      "cloud-infrastructure",
      "product-design",
      "maintenance-support",
    ]);
    expect(caseStudies.map(({ slug }) => slug)).toEqual([
      "semi-erp-manufacturing",
      "retail-pos",
      "industrial-cmms",
      "personal-finance-app",
      "golang-grpc-platform",
      "kubernetes-monitoring",
    ]);
    expect(articles.map(({ slug }) => slug)).toEqual([
      "startup-infrastructure-strategy",
      "laravel-vs-golang",
      "cost-of-bad-it-vendors",
    ]);
    expect([faqs.length, products.length]).toEqual([30, 9]);
    // The only products that WaitlistInput accepts.
    expect(products.filter((item) => item.waitlistOpen).map(({ slug }) => slug)).toEqual([
      "xyn-erp",
      "xyn-pos",
    ]);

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
    const pages = [`/${locale}/contact`, ...slugs.map((slug) => `/${locale}/work/${slug}`)];
    const links = articles.flatMap(({ bodyMarkdown }) =>
      [...bodyMarkdown.matchAll(/\]\(([^)]*)\)/g)].map(([, href]) => href),
    );
    expect(links.filter((href) => !pages.includes(href ?? ""))).toEqual([]);
    for (const { diagram } of caseStudies) {
      expect(diagram.edges.length).toBeGreaterThan(0);
      const nodes = diagram.nodes.map(({ id }) => id);
      expect(new Set(nodes).size).toBe(nodes.length);
      expect(nodes).toEqual(
        expect.arrayContaining(diagram.edges.flatMap(({ from, to }) => [from, to])),
      );
    }
  },
);

test("everything that is not translated is the same in both locales", () => {
  const shared = ({ services, caseStudies, articles, faqs, products }: typeof fixtures.id) => ({
    services: services.map((item) => [
      item.featured,
      item.activities.length,
      item.technologies,
      item.relatedCaseStudySlugs,
      item.relatedFaqIds,
    ]),
    caseStudies: caseStudies.map((item) => [
      item.industry,
      item.period,
      item.featured,
      item.technologies,
      item.features.length,
      item.outcomes.length,
      item.diagram.nodes.map(({ id }) => id),
      item.diagram.edges,
    ]),
    articles: articles.map((item) => [item.publishedAt, item.updatedAt, item.authorName]),
    faqs: faqs.map(({ category }) => category),
    products: products.map((item) => [item.name, item.status, item.waitlistOpen]),
  });
  expect(shared(fixtures.id)).toEqual(shared(fixtures.en));
});

test("no text was left untranslated", () => {
  const texts = ({ services, caseStudies, articles, faqs, products }: typeof fixtures.id) => [
    ...services.map((item) => item.description),
    ...caseStudies.map((item) => item.solution),
    ...articles.map((item) => item.bodyMarkdown),
    ...faqs.map((item) => item.answer),
    ...products.map((item) => item.description),
  ];
  const en = texts(fixtures.en);
  // This answer is a list of product names.
  const same = texts(fixtures.id).filter((text, i) => text === en[i]);
  expect(same.filter((text) => !text.startsWith("Frontend:"))).toEqual([]);
});
