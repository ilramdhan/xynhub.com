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
