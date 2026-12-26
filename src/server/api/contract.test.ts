import { randomUUID } from "node:crypto";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod";
import { handleMock } from "@/server/mock/handler";
import type { LeadInput, Problem, WaitlistInput } from "./generated";
import {
  zArticle,
  zCaseStudy,
  zCreateLeadResponse,
  zCreateWaitlistEntryResponse,
  zIndustry,
  zLeadInput,
  zListArticlesResponse,
  zListCaseStudiesResponse,
  zListFaqsResponse,
  zListProductsResponse,
  zListServicesResponse,
  zProblem,
  zService,
  zWaitlistInput,
} from "./generated/zod.gen";

// Runs against the mock, or against any backend:
//   CONTRACT_BASE_URL=http://localhost:8080/v1 CONTRACT_API_TOKEN=... \
//     pnpm vitest run src/server/api/contract.test.ts
// It stores test leads, so never point it at production.
// The required data and what is not covered are listed in docs/BACKEND_HANDOFF.md.

// The mock reads nothing else from the app's env, and a real backend needs none of it.
vi.mock("@/config/env", () => ({ env: { ALLOW_MOCK_WRITES: true } }));

const baseUrl = process.env.CONTRACT_BASE_URL?.replace(/\/+$/, "") || undefined;
const token = process.env.CONTRACT_API_TOKEN;
if (baseUrl && !token) throw new Error("CONTRACT_API_TOKEN is required with CONTRACT_BASE_URL");
if (baseUrl && new URL(baseUrl).hostname === "api.xynhub.com") {
  throw new Error("This suite stores test leads and must not run against production");
}

const locales = ["id", "en"] as const;

type Options = {
  body?: unknown;
  key?: string;
  /** null sends no Authorization header. */
  authorization?: string | null;
};

async function send(
  path: string,
  { body, key, authorization = `Bearer ${token}` }: Options = {},
): Promise<{ response: Response; requestId: string; json: unknown }> {
  const requestId = randomUUID();
  const request = new Request((baseUrl ?? "http://mock.invalid/v1") + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      Accept: "application/json, application/problem+json",
      "X-Request-Id": requestId,
      ...(authorization !== null && { Authorization: authorization }),
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(key !== undefined && { "Idempotency-Key": key }),
    },
    body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
    redirect: "manual",
  });
  const response = await (baseUrl ? fetch(request) : handleMock(request));
  expect(response.headers.get("X-Request-Id"), `X-Request-Id of ${path}`).toBe(requestId);
  return { response, requestId, json: await response.json() };
}

const mediaType = (response: Response) =>
  response.headers.get("Content-Type")?.split(";")[0]!.trim().toLowerCase();

async function expectSuccess<T>(
  status: 200 | 201,
  schema: z.ZodType<T>,
  path: string,
  options?: Options,
): Promise<T> {
  const { response, json } = await send(path, options);
  expect(response.status, `${path} ${JSON.stringify(json).slice(0, 300)}`).toBe(status);
  expect(mediaType(response)).toBe("application/json");
  return schema.parse(json);
}

/** Checks the whole problem document. `field` must be among the reported fields. */
async function expectProblem(
  status: number,
  code: Problem["code"],
  path: string,
  { field, ...options }: Options & { field?: string } = {},
) {
  const { response, requestId, json } = await send(path, options);
  const label = `${path} ${field ?? ""}`;
  expect(response.status, label).toBe(status);
  expect(mediaType(response), label).toBe("application/problem+json");
  const problem = zProblem.parse(json);
  expect(problem, label).toMatchObject({
    type: `/problems/${code}`,
    status,
    code,
    requestId,
  });
  if (field)
    expect(
      problem.errors?.map((error) => error.field),
      label,
    ).toContain(field);
  // Next drops an error whose code has another shape.
  for (const error of problem.errors ?? []) expect(error.code).toMatch(/^[a-z_]{1,40}$/);
}

/** Follows nextCursor to the end. */
async function walk<T extends { slug: string }>(
  path: string,
  schema: z.ZodType<{ data: T[]; meta: { nextCursor: string | null } }>,
  query: Record<string, string>,
  limit: number,
) {
  const items: T[] = [];
  const cursors = new Set<string>();
  let cursor: string | null = null;
  do {
    const params = new URLSearchParams({
      ...query,
      limit: String(limit),
      ...(cursor && { cursor }),
    });
    const page: { data: T[]; meta: { nextCursor: string | null } } = await expectSuccess(
      200,
      schema,
      `${path}?${params}`,
    );
    expect(page.data.length).toBeLessThanOrEqual(limit);
    items.push(...page.data);
    cursor = page.meta.nextCursor;
    if (cursor !== null) {
      expect(cursors, "a cursor was returned twice").not.toContain(cursor);
      expect(cursor.length).toBeLessThanOrEqual(200);
      cursors.add(cursor);
    }
  } while (cursor !== null);
  const slugs = items.map(({ slug }) => slug);
  expect(new Set(slugs).size, "an item was returned twice").toBe(slugs.length);
  return items;
}

/** An empty target would let the checks below pass without checking anything. */
function expectSeeded(path: string, items: unknown[], minimum = 1) {
  expect(
    items.length,
    `${path} needs at least ${minimum} item(s), see docs/BACKEND_HANDOFF.md`,
  ).toBeGreaterThanOrEqual(minimum);
}

const lead = (): LeadInput => ({
  name: "Contract Test",
  email: `contract-${randomUUID()}@example.com`,
  company: "Example",
  phone: "+6281200000000",
  service: "unsure",
  budget: "unsure",
  message: "Test submission from the contract suite.",
  locale: "id",
  consentedAt: new Date().toISOString(),
});
const waitlistEntry = (): WaitlistInput => ({
  email: `contract-${randomUUID()}@example.com`,
  product: "xyn-erp",
  locale: "id",
  consentedAt: new Date().toISOString(),
});

describe(
  `contract against ${baseUrl ? "CONTRACT_BASE_URL" : "the mock"}`,
  { timeout: 60_000 },
  () => {
    describe.each(locales)("content in %s", (locale) => {
      test("services, FAQs and products", async () => {
        const services = await expectSuccess(
          200,
          zListServicesResponse,
          `/services?locale=${locale}`,
        );
        const faqs = await expectSuccess(200, zListFaqsResponse, `/faqs?locale=${locale}`);
        const products = await expectSuccess(
          200,
          zListProductsResponse,
          `/products?locale=${locale}`,
        );
        expectSeeded("/services", services.data);
        expectSeeded("/faqs", faqs.data);
        expectSeeded("/products", products.data);
        for (const keys of [
          services.data.map(({ slug }) => slug),
          faqs.data.map(({ id }) => id),
          products.data.map(({ slug }) => slug),
        ]) {
          expect(new Set(keys).size).toBe(keys.length);
        }
      });

      test.each([
        ["/services", zListServicesResponse, zService],
        ["/case-studies", zListCaseStudiesResponse, zCaseStudy],
        ["/articles", zListArticlesResponse, zArticle],
      ])(
        "%s: every listed item has a detail that agrees with the list",
        async (path, list, item) => {
          const { data } = await expectSuccess<{ data: { slug: string }[] }>(
            200,
            list,
            `${path}?locale=${locale}`,
          );
          expectSeeded(path, data);
          for (const summary of data) {
            const url = `${path}/${summary.slug}?locale=${locale}`;
            const detail = await expectSuccess(200, z.object({ data: item }), url);
            expect(detail.data, url).toMatchObject(summary);
          }
        },
      );

      test.each([
        ["/case-studies", zListCaseStudiesResponse],
        ["/articles", zListArticlesResponse],
      ] as const)("%s: pages join up to the full list", async (path, schema) => {
        const pages = schema as z.ZodType<{
          data: { slug: string }[];
          meta: { nextCursor: string | null };
        }>;
        const all = await walk(path, pages, { locale }, 50);
        expectSeeded(path, all, 2);
        expect(await walk(path, pages, { locale }, 1)).toEqual(all);
        const first = await expectSuccess(200, pages, `${path}?locale=${locale}`);
        expect(first.data, "the default limit is 12").toEqual(all.slice(0, 12));
      });

      test("case studies filter by industry and keep their order", async () => {
        const all = await walk("/case-studies", zListCaseStudiesResponse, { locale }, 50);
        for (const industry of zIndustry.options) {
          const filtered = await walk(
            "/case-studies",
            zListCaseStudiesResponse,
            { locale, industry },
            1,
          );
          expect(filtered, industry).toEqual(all.filter((item) => item.industry === industry));
        }
      });

      test("articles are newest first", async () => {
        const all = await walk("/articles", zListArticlesResponse, { locale }, 50);
        const times = all.map(({ publishedAt }) => Date.parse(publishedAt));
        expect(times).toEqual(times.toSorted((a, b) => b - a));
      });

      test("an unknown slug is 404", async () => {
        for (const path of ["/services", "/case-studies", "/articles"]) {
          await expectProblem(
            404,
            "not_found",
            `${path}/contract-test-missing-slug?locale=${locale}`,
          );
        }
      });
    });

    test("the locale changes the text", async () => {
      for (const path of ["/services", "/case-studies", "/articles", "/faqs", "/products"]) {
        const [id, en] = await Promise.all(
          locales.map(async (locale) => (await send(`${path}?locale=${locale}`)).json),
        );
        expect(id, path).not.toEqual(en);
      }
    });

    test("invalid queries are 422", async () => {
      const lists = ["/services", "/case-studies", "/articles", "/faqs", "/products"];
      for (const path of [...lists, "/services/a", "/case-studies/a", "/articles/a"]) {
        await expectProblem(422, "validation_failed", path, { field: "locale" });
        await expectProblem(422, "validation_failed", `${path}?locale=fr`, { field: "locale" });
      }
      for (const path of ["/case-studies", "/articles"]) {
        for (const limit of ["0", "51", "1.5", "many"]) {
          await expectProblem(422, "validation_failed", `${path}?locale=id&limit=${limit}`, {
            field: "limit",
          });
        }
        for (const cursor of ["nope", "a".repeat(201)]) {
          await expectProblem(422, "validation_failed", `${path}?locale=id&cursor=${cursor}`, {
            field: "cursor",
          });
        }
      }
      await expectProblem(422, "validation_failed", "/case-studies?locale=id&industry=nope", {
        field: "industry",
      });
    });

    describe.each([
      ["/leads", zCreateLeadResponse, lead, { message: "Another message for the same key." }],
      ["/waitlist-entries", zCreateWaitlistEntryResponse, waitlistEntry, { product: "xyn-pos" }],
    ] as const)("POST %s", (path, schema, create, change) => {
      const post = async (body: unknown, key: string) =>
        (await expectSuccess(201, schema, path, { body, key })).data;

      test("a replay returns the first receipt and ignores consentedAt", async () => {
        const key = randomUUID();
        const body = create();
        const receipt = await post(body, key);
        expect(await post(body, key)).toEqual(receipt);
        const consentedAt = new Date(Date.parse(body.consentedAt) + 5000).toISOString();
        expect(await post({ ...body, consentedAt }, key)).toEqual(receipt);
        const reordered = Object.fromEntries(Object.entries(body).reverse());
        expect(await post(reordered, key), "the order of fields has no meaning").toEqual(receipt);
        expect(await post(body, key.toUpperCase()), "a UUID has no case").toEqual(receipt);
        expect((await post(create(), randomUUID())).id).not.toBe(receipt.id);
      });

      test("the same key with another body is 409", async () => {
        const key = randomUUID();
        const body = create();
        const receipt = await post(body, key);
        const other = { ...body, ...change };
        await expectProblem(409, "idempotency_conflict", path, { body: other, key });
        expect(await post(body, key), "a conflict keeps the first result").toEqual(receipt);
      });

      test("a rejected request does not use up the key", async () => {
        // The browser keeps the key while the visitor corrects the form.
        const key = randomUUID();
        const body = create();
        await expectProblem(422, "validation_failed", path, { body: { ...body, email: "x" }, key });
        await post(body, key);
      });

      test("simultaneous replays store one entry", async () => {
        const key = randomUUID();
        const body = create();
        const receipts = await Promise.all(Array.from({ length: 5 }, () => post(body, key)));
        expect(new Set(receipts.map(({ id }) => id)).size).toBe(1);
      });

      test("a missing or malformed Idempotency-Key is 422", async () => {
        for (const key of [undefined, "not-a-uuid"]) {
          await expectProblem(422, "validation_failed", path, {
            body: create(),
            key,
            field: "Idempotency-Key",
          });
        }
      });

      test("malformed JSON is 422", async () => {
        await expectProblem(422, "validation_failed", path, { body: "{", key: randomUUID() });
      });

      test("every invalid field is 422", async () => {
        const values: Record<string, unknown[]> = {
          email: [undefined, "nope", `${"a".repeat(250)}@example.com`],
          locale: [undefined, "fr"],
          consentedAt: [undefined, "yesterday"],
          unknown: ["value"],
          ...(path === "/leads"
            ? {
                name: [undefined, "A", "a".repeat(101)],
                company: ["a".repeat(121), null],
                phone: ["081200000000", null],
                service: [undefined, "nope"],
                budget: ["nope", null],
                message: [undefined, "a".repeat(19), "a".repeat(4001)],
              }
            : { product: [undefined, "xyn-hub"] }),
        };
        for (const [field, invalid] of Object.entries(values)) {
          for (const value of invalid) {
            await expectProblem(422, "validation_failed", path, {
              body: { ...create(), [field]: value },
              key: randomUUID(),
              field,
            });
          }
        }
      });
    });

    test("keys of the two endpoints are separate", async () => {
      const key = randomUUID();
      await expectSuccess(201, zCreateLeadResponse, "/leads", { body: lead(), key });
      await expectSuccess(201, zCreateWaitlistEntryResponse, "/waitlist-entries", {
        body: waitlistEntry(),
        key,
      });
    });

    test("every enum value is accepted", async () => {
      const { service, budget } = zLeadInput.shape;
      const budgets = budget.unwrap().options;
      for (const [index, value] of service.options.entries()) {
        const body = {
          ...lead(),
          service: value,
          budget: budgets[index % budgets.length],
          locale: locales[index % 2],
        };
        await expectSuccess(201, zCreateLeadResponse, "/leads", { body, key: randomUUID() });
      }
      for (const [index, product] of zWaitlistInput.shape.product.options.entries()) {
        await expectSuccess(201, zCreateWaitlistEntryResponse, "/waitlist-entries", {
          body: { ...waitlistEntry(), product, locale: locales[index % 2] },
          key: randomUUID(),
        });
      }
    });

    test("a lead at the edges of the schema is accepted", async () => {
      const { name, email, service, message, locale, consentedAt } = lead();
      for (const body of [
        { name, email, service, message, locale, consentedAt },
        // Lengths count characters, not bytes, and an empty company is valid.
        { ...lead(), name: "字".repeat(100), message: "字".repeat(4000), company: "" },
        // Valid JSON that PostgreSQL text columns reject.
        { ...lead(), message: "A NUL character \0 in the message." },
        { ...lead(), consentedAt: "2026-01-01T07:00:00+07:00" },
        { ...lead(), email: `a.b+c'd-${randomUUID()}@example.com` },
        // Too short once trimmed.
        { ...lead(), name: " A", message: ` ${"a".repeat(18)} ` },
      ]) {
        await expectSuccess(201, zCreateLeadResponse, "/leads", { body, key: randomUUID() });
      }
    });

    test("joining the waitlist twice does not disclose the first entry", async () => {
      const body = waitlistEntry();
      const join = async () =>
        (
          await expectSuccess(201, zCreateWaitlistEntryResponse, "/waitlist-entries", {
            body,
            key: randomUUID(),
          })
        ).data;
      const first = await join();
      // An old createdAt would reveal the entry. The pause covers timestamps in whole seconds.
      await new Promise((resolve) => setTimeout(resolve, 1100));
      const second = await join();
      // A time-ordered id, such as UUIDv7, would reveal it too.
      expect(second.id).not.toBe(first.id);
      expect(Date.parse(second.createdAt)).toBeGreaterThan(Date.parse(first.createdAt));
    });

    // The mock runs in the same process and never checks the token.
    test.skipIf(!baseUrl)("a missing or wrong token is 401 (URL mode only)", async () => {
      for (const authorization of [null, "Bearer wrong-token"]) {
        for (const path of ["/services", "/case-studies", "/articles", "/faqs", "/products"]) {
          await expectProblem(401, "unauthorized", `${path}?locale=id`, { authorization });
        }
        for (const [path, body] of [
          ["/leads", lead()],
          ["/waitlist-entries", waitlistEntry()],
        ] as const) {
          await expectProblem(401, "unauthorized", path, {
            body,
            key: randomUUID(),
            authorization,
          });
        }
      }
    });
  },
);
