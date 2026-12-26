import { expect, test } from "vitest";
import {
  zCreateLeadBody,
  zCreateWaitlistEntryBody,
  zLeadInput,
  zWaitlistInput,
} from "@/server/api/generated/zod.gen";
import { leadSchema, waitlistSchema } from "./lead-schema";
import { BUDGETS, PRODUCTS, SERVICES } from "./lead-schema-values";

const lead = {
  name: "Budi Santoso",
  email: "budi@contoh.com",
  company: "PT Contoh",
  phone: "+6281234567890",
  service: "it-consulting",
  budget: "under-15m",
  message: "Kami perlu sistem perawatan mesin.",
  locale: "id",
  consent: true,
};
const waitlist = { email: "budi@contoh.com", product: "xyn-erp", locale: "en", consent: true };
const consentedAt = "2026-01-01T00:00:00Z";

test("what the forms accept, the contract accepts", () => {
  expect(() => zCreateLeadBody.parse({ ...leadSchema.parse(lead), consentedAt })).not.toThrow();
  expect(() =>
    zCreateWaitlistEntryBody.parse({ ...waitlistSchema.parse(waitlist), consentedAt }),
  ).not.toThrow();
});

const emailOf = (length: number) =>
  `${"a".repeat(60)}@${`${"b".repeat(60)}.`.repeat(5)}`.slice(0, length - 3).concat(".id");

test.each([
  ["name", "x".repeat(1)],
  ["name", "x".repeat(2)],
  ["name", "x".repeat(100)],
  ["name", "x".repeat(101)],
  ["company", "x".repeat(120)],
  ["company", "x".repeat(121)],
  ["message", "x".repeat(19)],
  ["message", "x".repeat(20)],
  ["message", "x".repeat(4000)],
  ["message", "x".repeat(4001)],
  ["email", emailOf(254)],
  ["email", emailOf(255)],
  ["email", "budi@"],
  ["phone", "+6281234"],
  ["phone", "+62812345"],
  ["phone", "+123456789012345"],
  ["phone", "+1234567890123456"],
  ["phone", "081234567890"],
])("%s has the limits of the contract", (field, value) => {
  const input = { ...lead, [field]: value };
  expect(leadSchema.safeParse(input).success).toBe(
    zLeadInput.safeParse({ ...input, consentedAt }).success,
  );
});

test("the options are those of the contract", () => {
  expect([...SERVICES]).toEqual(zLeadInput.shape.service.options);
  expect([...BUDGETS]).toEqual(zLeadInput.shape.budget.unwrap().options);
  expect([...PRODUCTS]).toEqual(zWaitlistInput.shape.product.options);
});

test("consent has to be true", () => {
  expect(leadSchema.safeParse({ ...lead, consent: undefined }).success).toBe(false);
});
