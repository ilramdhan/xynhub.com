import { expect, test } from "vitest";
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
