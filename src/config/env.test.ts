import { readFileSync } from "node:fs";
import { parseEnv as parse } from "node:util";
import { beforeAll, expect, test, vi } from "vitest";

// .env.example doubles as the valid baseline, which also proves that it works as documented.
const example = parse(readFileSync(".env.example", "utf8")) as Record<string, string>;
const production = {
  ...example,
  APP_ENV: "production",
  SITE_URL: "https://xynhub.com",
  ALLOW_MOCK_WRITES: "",
  TURNSTILE_SECRET_KEY: "0x4AAAAAAA-real-secret",
  CLIENT_IP_SOURCE: "cloudflare",
};

const vercel = {
  ...production,
  CLIENT_IP_SOURCE: "vercel",
  UPSTASH_REDIS_REST_URL: "https://redis.test",
  UPSTASH_REDIS_REST_TOKEN: "t",
};

let parseEnv: typeof import("./env").parseEnv;

beforeAll(async () => {
  for (const [name, value] of Object.entries(example)) vi.stubEnv(name, value);
  ({ parseEnv } = await import("./env"));
});

test("accepts .env.example and treats empty strings as unset", () => {
  expect(parseEnv(example)).toMatchObject({ APP_ENV: "local", ALLOW_MOCK_WRITES: true });
  expect(parseEnv(example).API_BASE_URL).toBeUndefined();
  expect(parseEnv(production).ALLOW_MOCK_WRITES).toBe(false);
});

test("accepts a GA4 measurement ID, and none", () => {
  expect(parseEnv({ ...example, NEXT_PUBLIC_GA_ID: "G-TEST000000" }).NEXT_PUBLIC_GA_ID).toBe(
    "G-TEST000000",
  );
  expect(parseEnv(example).NEXT_PUBLIC_GA_ID).toBeUndefined();
});

test("strips trailing slashes from API_BASE_URL", () => {
  const env = parseEnv({ ...example, API_BASE_URL: "https://api.test/v1//", API_TOKEN: "t" });
  expect(env.API_BASE_URL).toBe("https://api.test/v1");
});

test.each([
  "APP_ENV",
  "SITE_URL",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "CLIENT_IP_SOURCE",
])("requires %s", (name) => {
  expect(() => parseEnv({ ...example, [name]: "" })).toThrow(name);
});

test.each([
  ["API_TOKEN", { ...example, API_BASE_URL: "https://api.test/v1" }],
  ["API_TOKEN", { ...example, API_BASE_URL: "https://api.test/v1", API_TOKEN: "a\nb" }],
  ["API_BASE_URL", { ...example, API_BASE_URL: "ftp://api.test", API_TOKEN: "t" }],
  ["API_BASE_URL", { ...example, API_BASE_URL: "https://u:p@api.test", API_TOKEN: "t" }],
  ["API_BASE_URL", { ...example, API_BASE_URL: "https://api.test/v1?", API_TOKEN: "t" }],
  ["API_BASE_URL", { ...example, API_BASE_URL: "https://api.test/v1#", API_TOKEN: "t" }],
  ["NEXT_PUBLIC_GA_ID", { ...example, NEXT_PUBLIC_GA_ID: "UA-1234-5" }],
  ["NEXT_PUBLIC_GA_ID", { ...example, NEXT_PUBLIC_GA_ID: "G-abc" }],
  ["NEXT_PUBLIC_GA_ID", { ...example, NEXT_PUBLIC_GA_ID: "G-A1&l=x" }],
  ["SITE_URL", { ...example, SITE_URL: "https://xynhub.com/" }],
  ["SITE_URL", { ...production, SITE_URL: "http://xynhub.com" }],
  ["UPSTASH_REDIS_REST_URL", { ...example, UPSTASH_REDIS_REST_TOKEN: "t" }],
  ["UPSTASH_REDIS_REST_URL", { ...vercel, UPSTASH_REDIS_REST_TOKEN: "" }],
  [
    "UPSTASH_REDIS_REST_URL",
    { ...vercel, UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "" },
  ],
  ["CLIENT_IP_SOURCE", { ...production, CLIENT_IP_SOURCE: "none" }],
  ["CLIENT_IP_SOURCE", { ...production, VERCEL_ENV: "production" }],
  ["ALLOW_MOCK_WRITES", { ...production, ALLOW_MOCK_WRITES: "true" }],
  ["TURNSTILE_SECRET_KEY", { ...production, TURNSTILE_SECRET_KEY: example.TURNSTILE_SECRET_KEY }],
  ...["2x", "3x"].map((prefix): [string, Record<string, string>] => [
    "TURNSTILE_SECRET_KEY",
    { ...production, TURNSTILE_SECRET_KEY: `${prefix}0000000000000000000000000000000AA` },
  ]),
  ["APP_ENV", { ...example, VERCEL_ENV: "production" }],
])("rejects a bad %s", (name, source) => {
  expect(() => parseEnv(source)).toThrow(`- ${name}: `);
});

test("accepts production on Vercel and previews on Vercel", () => {
  expect(parseEnv({ ...vercel, VERCEL_ENV: "production" }).APP_ENV).toBe("production");
  expect(parseEnv({ ...example, APP_ENV: "preview", VERCEL_ENV: "preview" }).APP_ENV).toBe(
    "preview",
  );
});

test("allows the in-memory rate limiter outside production on Vercel", () => {
  for (const source of [
    production,
    { ...example, APP_ENV: "preview", CLIENT_IP_SOURCE: "vercel" },
  ]) {
    expect(parseEnv(source).UPSTASH_REDIS_REST_URL).toBeUndefined();
  }
});

test("https adds HSTS and upgrades requests, only next dev allows eval", async () => {
  vi.stubEnv("SITE_URL", "https://xynhub.com");
  vi.resetModules();
  const { default: config } = await import("../../next.config");
  const headers = async (phase: string) => {
    const [rule] = await config(phase).headers!();
    return Object.fromEntries(rule!.headers.map(({ key, value }) => [key, value]));
  };
  const built = await headers("phase-production-build");
  expect(built["Strict-Transport-Security"]).toBe("max-age=63072000");
  expect(built["Content-Security-Policy"]).toMatch(/; upgrade-insecure-requests$/);
  expect(built["Content-Security-Policy"]).not.toContain("unsafe-eval");
  const dev = await headers("phase-development-server");
  expect(dev["Content-Security-Policy"]).toContain("'unsafe-eval'");
});

test("never prints a value", () => {
  const secret = "s3cret value";
  const source = Object.fromEntries(Object.keys(example).map((name) => [name, secret]));
  let message = "";
  try {
    parseEnv({ ...source, VERCEL_ENV: secret });
  } catch (error) {
    message = String(error);
  }
  expect(message).toContain("API_TOKEN");
  expect(message).not.toContain(secret);
});
