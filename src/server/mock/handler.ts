import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "@/config/env";
import type { Problem, Receipt } from "@/server/api/generated";
import {
  zCreateLeadBody,
  zCreateWaitlistEntryBody,
  zGetArticleResponse,
  zGetCaseStudyResponse,
  zGetServiceResponse,
  zIdempotencyKey,
  zListArticlesQuery,
  zListArticlesResponse,
  zListCaseStudiesQuery,
  zListCaseStudiesResponse,
  zListFaqsResponse,
  zListProductsResponse,
  zListServicesQuery,
  zListServicesResponse,
  zSlug,
} from "@/server/api/generated/zod.gen";
import { fixtures } from "./fixtures";

const DAY = 24 * 60 * 60 * 1000;
const MAX_KEYS = 1000;

// Holds a hash, never the submission itself.
const receipts = new Map<string, { hash: string; receipt: Receipt; storedAt: number }>();

class MockProblem extends Error {
  constructor(
    readonly status: number,
    readonly code: Problem["code"],
    readonly errors?: Problem["errors"],
  ) {
    super(code);
  }
}

const invalid = (field: string, code: string) =>
  new MockProblem(422, "validation_failed", [{ field, code }]);

function validate<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new MockProblem(
    422,
    "validation_failed",
    result.error.issues.flatMap((issue): { field: string; code: string }[] =>
      issue.code === "unrecognized_keys"
        ? issue.keys.map((field) => ({ field, code: issue.code }))
        : [{ field: issue.path.join("."), code: issue.code }],
    ),
  );
}

function paginate<T>(items: T[], { cursor, limit }: { cursor?: string; limit: number }) {
  const start = cursor === undefined ? 0 : Number(Buffer.from(cursor, "base64url").toString());
  if (!Number.isSafeInteger(start) || start < 0) throw invalid("cursor", "invalid_format");
  const end = start + limit;
  const nextCursor = end < items.length ? Buffer.from(String(end)).toString("base64url") : null;
  return { data: items.slice(start, end), meta: { nextCursor } };
}

function read(resource: string | undefined, slug: string | undefined, params: URLSearchParams) {
  const query = {
    ...Object.fromEntries(params),
    ...(params.has("limit") && {
      // Number() alone accepts "0x10" and "1e1".
      limit: /^\d+$/.test(params.get("limit")!) ? Number(params.get("limit")) : NaN,
    }),
  };
  const content = () => fixtures[validate(zListServicesQuery, query).locale];
  const find = <T extends { slug: string }>(items: T[]) => {
    const { slug: wanted } = validate(z.object({ slug: zSlug }), { slug });
    const data = items.find((item) => item.slug === wanted);
    if (!data) throw new MockProblem(404, "not_found");
    return { data };
  };

  // Parsing the response reduces full fixtures to the summaries that lists return.
  switch (slug === undefined ? resource : `${resource}/{slug}`) {
    case "services":
      return zListServicesResponse.parse({ data: content().services });
    case "services/{slug}":
      return zGetServiceResponse.parse(find(content().services));
    case "case-studies": {
      const { locale, industry, ...page } = validate(zListCaseStudiesQuery, query);
      const items = fixtures[locale].caseStudies.filter(
        (item) => !industry || item.industry === industry,
      );
      return zListCaseStudiesResponse.parse(paginate(items, page));
    }
    case "case-studies/{slug}":
      return zGetCaseStudyResponse.parse(find(content().caseStudies));
    case "articles": {
      const { locale, ...page } = validate(zListArticlesQuery, query);
      const items = fixtures[locale].articles.toSorted(
        (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
      );
      return zListArticlesResponse.parse(paginate(items, page));
    }
    case "articles/{slug}":
      return zGetArticleResponse.parse(find(content().articles));
    case "faqs":
      return zListFaqsResponse.parse({ data: content().faqs });
    case "products":
      return zListProductsResponse.parse({ data: content().products });
    default:
      throw new MockProblem(404, "not_found");
  }
}

async function write(resource: string, request: Request) {
  if (!env.ALLOW_MOCK_WRITES) throw new MockProblem(503, "unavailable");

  const key = zIdempotencyKey.safeParse(request.headers.get("Idempotency-Key"));
  if (!key.success) throw invalid("Idempotency-Key", "invalid_format");

  const json: unknown = await request.json().catch(() => {
    throw new MockProblem(422, "validation_failed");
  });
  // The contract forbids unknown fields, the generated schemas silently drop them.
  const body = validate<object>(
    resource === "leads" ? zCreateLeadBody.strict() : zCreateWaitlistEntryBody.strict(),
    json,
  );
  // Zod returns fields in schema order, so the order sent does not change the hash.
  const hash = createHash("sha256")
    .update(JSON.stringify({ ...body, consentedAt: undefined }))
    .digest("hex");

  const id = `${resource}:${key.data.toLowerCase()}`;
  const stored = receipts.get(id);
  if (stored && Date.now() - stored.storedAt < DAY) {
    if (stored.hash !== hash) throw new MockProblem(409, "idempotency_conflict");
    return { data: stored.receipt };
  }

  const receipt = { id: randomUUID(), createdAt: new Date().toISOString() };
  // Deleting first keeps the map ordered by age.
  receipts.delete(id);
  receipts.set(id, { hash, receipt, storedAt: Date.now() });
  if (receipts.size > MAX_KEYS) receipts.delete(receipts.keys().next().value!);
  return { data: receipt };
}

/** Serves every operation in docs/api/openapi.yaml from fixtures. */
export async function handleMock(request: Request): Promise<Response> {
  const requestId = request.headers.get("X-Request-Id") ?? randomUUID();
  const { pathname, searchParams } = new URL(request.url);
  const [resource, slug, ...rest] = pathname.replace(/^\/v1\//, "").split("/");
  const headers = { "X-Request-Id": requestId };

  try {
    if (rest.length === 0 && request.method === "GET") {
      return Response.json(read(resource, slug, searchParams), { headers });
    }
    if (
      slug === undefined &&
      request.method === "POST" &&
      (resource === "leads" || resource === "waitlist-entries")
    ) {
      return Response.json(await write(resource, request), { status: 201, headers });
    }
    throw new MockProblem(404, "not_found");
  } catch (error) {
    if (!(error instanceof MockProblem)) throw error;
    const problem: Problem = {
      type: `/problems/${error.code}`,
      title: error.code,
      status: error.status,
      code: error.code,
      requestId,
      errors: error.errors,
    };
    return Response.json(problem, {
      status: error.status,
      headers: { ...headers, "Content-Type": "application/problem+json" },
    });
  }
}
