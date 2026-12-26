import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  zFaq,
  zIndustry,
  zLeadInput,
  zProblem,
  zWaitlistInput,
} from "@/server/api/generated/zod.gen";
import en from "../../messages/en.json";
import id from "../../messages/id.json";

const entries = (value: unknown, path = ""): [string, unknown][] =>
  typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, child]) => entries(child, `${path}.${key}`))
    : [[path, value]];

test("both locales have the same keys and no empty text", () => {
  const keys = (messages: unknown) =>
    entries(messages)
      .map(([path]) => path)
      .sort();
  expect(keys(en)).toEqual(keys(id));
  for (const [path, text] of [...entries(id), ...entries(en)]) expect(text, path).toMatch(/\S/);
});

test.each([id, en])("every contract value has a label", (messages) => {
  const { forms, errors, work, faq } = messages;
  const has = (labels: object, values: readonly string[]) =>
    expect(Object.keys(labels).sort()).toEqual([...values].sort());
  // The last three codes exist only in the Next layer, see docs/API.md.
  has(errors.codes, [
    ...zProblem.shape.code.options,
    "bot_check_failed",
    "origin_not_allowed",
    "unsupported_media_type",
  ]);
  has(forms.service.options, zLeadInput.shape.service.options);
  has(forms.budget.options, zLeadInput.shape.budget.unwrap().options);
  has(forms.waitlist.product.options, zWaitlistInput.shape.product.options);
  has(work.filter.industries, zIndustry.options);
  has(faq.categories, zFaq.shape.category.options);
});

test("ICU arguments and rich text tags match in both locales", () => {
  const marks = (messages: unknown) =>
    Object.fromEntries(
      entries(messages).map(([path, text]) => [
        path,
        [...new Set(String(text).match(/\{\w+(?=[,}])|<\/?\w+>/g))].sort(),
      ]),
    );
  expect(marks(en)).toEqual(marks(id));
});

test("copy and legal text avoid what docs/CONTENT.md and DESIGN.md ban", () => {
  const legal = readdirSync("content/legal").map((file) =>
    readFileSync(`content/legal/${file}`, "utf8"),
  );
  const text = JSON.stringify([id, en, legal]).toLowerCase();
  const banned = [
    ...["24/7", "99.9", "99,9", "many of our clients", "10 juta", "10 million", "top-tier"],
    ...["cutting-edge", "world-class", "seamless", "empower", "leverage", "robust", "unlock"],
    ...["kelas dunia", "terkini", "solusi inovatif", "solusi terbaik", "revolusioner"],
    ...["transformasi digital", "digital transformation", '"eyebrow"', '"kicker"', '"label"'],
    ...["—", "!", "→", "·"],
  ];
  expect(banned.filter((word) => text.includes(word))).toEqual([]);
  expect(JSON.stringify([id, en, legal])).not.toMatch(/\b(PT|CV)\b\.? ?[A-Z]/);
});
