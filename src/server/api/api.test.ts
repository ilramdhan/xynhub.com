import { randomUUID } from "node:crypto";
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Article, CaseStudy, LeadInput, Service } from "./generated";

const TOKEN = "test-token";

const service: Service = {
  slug: "svc-a",
  title: "Service A",
  summary: "Summary",
  featured: true,
  description: "Description",
  activities: [],
  technologies: [],
  relatedCaseStudySlugs: [],
  relatedFaqIds: [],
};
const caseStudy = (n: number, industry: CaseStudy["industry"]): CaseStudy => ({
  slug: `case-${n}`,
  title: `Case ${n}`,
  summary: "Summary",
  industry,
  clientLabel: "Client",
  period: "2024",
  cover: null,
  featured: false,
  role: "Role",
  problem: "Problem",
  solution: "Solution",
  features: [],
  diagram: { nodes: [{ id: "node", label: "Node" }], edges: [] },
  technologies: [],
  outcomes: [],
});
const article = (n: number): Article => ({
  slug: `article-${n}`,
  title: `Article ${n}`,
  excerpt: "Excerpt",
  category: "Category",
  publishedAt: `2026-01-0${n}T00:00:00+07:00`,
  updatedAt: `2026-01-0${n}T00:00:00+07:00`,
  readingMinutes: 1,
  authorName: "Author",
  bodyMarkdown: "Body",
});
const empty = { services: [], caseStudies: [], articles: [], faqs: [], products: [] };

vi.mock("@/server/mock/fixtures", () => ({
  fixtures: {
    id: {
      ...empty,
      services: [service],
      caseStudies: [
        caseStudy(1, "retail"),
        caseStudy(2, "finance"),
        caseStudy(3, "retail"),
        caseStudy(4, "retail"),
      ],
      articles: [article(1), article(3), article(2)],
      faqs: [{ id: "faq", category: "about", question: "Q", answer: "A" }],
      products: [
        {
          slug: "product",
          name: "Product",
          tagline: null,
          description: "Description",
          status: "planned",
          waitlistOpen: true,
        },
      ],
    },
    en: empty,
  },
}));

const lead = (): LeadInput => ({
  name: "Test Person",
  email: "person@example.com",
  service: "unsure",
  message: "A message that is long enough.",
  locale: "id",
  consentedAt: new Date().toISOString(),
});

let server: Server | undefined;

async function listen(listener: RequestListener) {
  server = createServer(listener);
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
}

/** Loads fresh modules, so every test starts with its own env, breaker and mock storage. */
async function load(env: Record<string, string> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({
    APP_ENV: "test",
    SITE_URL: "http://localhost:3000",
    API_BASE_URL: "",
    API_TOKEN: "",
    ALLOW_MOCK_WRITES: "true",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "key",
    TURNSTILE_SECRET_KEY: "secret",
    UPSTASH_REDIS_REST_URL: "",
    UPSTASH_REDIS_REST_TOKEN: "",
    CLIENT_IP_SOURCE: "none",
    VERCEL_ENV: "",
    ...env,
  })) {
    vi.stubEnv(name, value);
  }
  return {
    ...(await import("./client")),
    ...(await import("./content")),
    ...(await import("./leads")),
    ...(await import("@/server/mock/handler")),
    ...(await import("./generated/zod.gen")),
  };
}

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  server?.closeAllConnections();
  await new Promise((resolve) => (server ? server.close(resolve) : resolve(undefined)));
  server = undefined;
});

/** Runs the mock behind a real HTTP server. */
async function loadOverHttp(env: Record<string, string> = {}) {
  const url = await listen(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(401).end();
      return;
    }
    const response = await api.handleMock(
      new Request(`http://localhost${req.url}`, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  });
  const api = await load({ API_BASE_URL: url, API_TOKEN: TOKEN, ...env });
  return api;
}

describe.each([
  ["mock", load],
  ["HTTP server", loadOverHttp],
])("contract against the %s", (_, start) => {
  let api: Awaited<ReturnType<typeof load>>;
  beforeEach(async () => {
    api = await start();
  });

  test("lists return summaries in one locale", async () => {
    const { description, activities, technologies, relatedCaseStudySlugs, relatedFaqIds, ...rest } =
      service;
    expect(description && activities && technologies).toBeTruthy();
    expect(relatedCaseStudySlugs && relatedFaqIds).toBeTruthy();
    expect(await api.getServices("id")).toEqual([rest]);
    expect(await api.getServices("en")).toEqual([]);
    expect(await api.getFaqs("id")).toHaveLength(1);
    expect(await api.getProducts("id")).toHaveLength(1);
  });

  test("details resolve by slug, or to null when missing", async () => {
    expect(await api.getService("id", "svc-a")).toEqual(service);
    expect(await api.getCaseStudy("id", "case-2")).toMatchObject({ role: "Role" });
    expect(await api.getArticle("id", "article-1")).toMatchObject({ bodyMarkdown: "Body" });
    expect(await api.getService("en", "svc-a")).toBeNull();
    expect(await api.getCaseStudy("id", "missing")).toBeNull();
    expect(await api.getArticle("id", "../services")).toBeNull();
  });

  test("case studies paginate and filter", async () => {
    const slugs = (page: { data: { slug: string }[] }) => page.data.map(({ slug }) => slug);

    const first = await api.getCaseStudies("id", { industry: "retail", limit: 2 });
    expect(slugs(first)).toEqual(["case-1", "case-3"]);
    const cursor = first.meta.nextCursor!;
    const last = await api.getCaseStudies("id", { industry: "retail", limit: 2, cursor });
    expect(slugs(last)).toEqual(["case-4"]);
    expect(last.meta.nextCursor).toBeNull();
    expect(slugs(await api.getCaseStudies("id"))).toHaveLength(4);
  });

  test("articles are newest first", async () => {
    const { data } = await api.getArticles("id");
    expect(data.map(({ slug }) => slug)).toEqual(["article-3", "article-2", "article-1"]);
  });

  test("invalid queries are 422 with the field", async () => {
    await expect(api.getCaseStudies("id", { limit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_failed",
      errors: [{ field: "limit", code: "too_big" }],
    });
    await expect(api.getArticles("id", { cursor: "nope" })).rejects.toMatchObject({
      errors: [{ field: "cursor", code: "invalid_format" }],
    });
    await expect(api.getServices("fr" as "id")).rejects.toMatchObject({
      errors: [{ field: "locale", code: "invalid_value" }],
    });
  });

  test("unknown paths are 404", async () => {
    await expect(api.apiFetch("/nope", api.zListFaqsResponse)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  test("a replay ignores consentedAt, another body conflicts", async () => {
    const key = randomUUID();
    const body = lead();
    const receipt = await api.createLead(body, key);
    const later = { ...body, consentedAt: new Date(Date.now() + 5000).toISOString() };
    expect(await api.createLead(later, key)).toEqual(receipt);
    expect(await api.createLead(body, randomUUID())).not.toEqual(receipt);
    await expect(api.createLead({ ...body, name: "Other" }, key)).rejects.toMatchObject({
      status: 409,
      code: "idempotency_conflict",
    });
  });

  test("the waitlist accepts entries", async () => {
    const { email, locale, consentedAt } = lead();
    const body = { email, locale, consentedAt, product: "xyn-erp" } as const;
    expect(await api.createWaitlistEntry(body, randomUUID())).toHaveProperty("id");
  });

  test("invalid submissions are 422", async () => {
    const fields = async (body: object, key: string = randomUUID()) => {
      const error = await api.createLead(body as LeadInput, key).catch((cause: unknown) => cause);
      expect(error).toMatchObject({ status: 422, code: "validation_failed" });
      return (error as { errors: { field: string }[] }).errors.map(({ field }) => field);
    };
    expect(await fields({ ...lead(), email: "nope", message: "short" })).toEqual([
      "email",
      "message",
    ]);
    expect(await fields({ ...lead(), extra: true })).toEqual(["extra"]);
    expect(await fields(lead(), "not-a-uuid")).toEqual(["Idempotency-Key"]);
  });

  test("writes are 503 without ALLOW_MOCK_WRITES", async () => {
    server?.closeAllConnections();
    server?.close();
    api = await start({ ALLOW_MOCK_WRITES: "" });
    await expect(api.createLead(lead(), randomUUID())).rejects.toMatchObject({
      status: 503,
      code: "unavailable",
    });
  });
});

describe("mock storage", () => {
  test("keys expire after 24 hours", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { createLead } = await load();
    const key = randomUUID();
    const body = lead();
    const receipt = await createLead(body, key);
    vi.advanceTimersByTime(24 * 3600_000 - 1);
    expect(await createLead(body, key)).toEqual(receipt);
    vi.advanceTimersByTime(1);
    expect(await createLead(body, key)).not.toEqual(receipt);
  });

  test("only the newest 1000 keys are kept", async () => {
    const { createLead } = await load();
    const [oldest, newest] = [randomUUID(), randomUUID()];
    const body = lead();
    const first = await createLead(body, oldest);
    for (let i = 0; i < 999; i++) await createLead(body, randomUUID());
    const last = await createLead(body, newest);
    expect(await createLead(body, newest)).toEqual(last);
    expect(await createLead(body, oldest)).not.toEqual(first);
  });

  test("malformed JSON is 422 as a problem document", async () => {
    const { handleMock, zProblem } = await load();
    const response = await handleMock(
      new Request("http://localhost/v1/leads", {
        method: "POST",
        headers: { "Idempotency-Key": randomUUID(), "X-Request-Id": "request-1" },
        body: "{",
      }),
    );
    expect(response.status).toBe(422);
    expect(response.headers.get("Content-Type")).toBe("application/problem+json");
    expect(response.headers.get("X-Request-Id")).toBe("request-1");
    expect(zProblem.parse(await response.json()).requestId).toBe("request-1");
  });
});

describe("network resilience", () => {
  /** The backend answers each request with the next reply and repeats the last one. */
  async function backend(...replies: ("hang" | "drop" | number | [number, unknown])[]) {
    const seen: { method?: string; headers: Record<string, unknown> }[] = [];
    const url = await listen((req, res) => {
      const reply = replies[Math.min(seen.length, replies.length - 1)]!;
      seen.push({ method: req.method, headers: req.headers });
      if (reply === "hang") return;
      if (reply === "drop") return void req.socket.destroy();
      const [status, body] = Array.isArray(reply) ? reply : [reply, undefined];
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(typeof body === "string" ? body : JSON.stringify(body));
    });
    return { seen, url, api: await load({ API_BASE_URL: url, API_TOKEN: TOKEN }) };
  }

  const ok: [number, unknown] = [200, { data: [] }];
  const receipt = { id: randomUUID(), createdAt: new Date().toISOString() };
  const unavailable = { status: 503, code: "unavailable" };

  /** Shortens backoff and per-attempt timeouts and records the requested delays. */
  function shortenTimers() {
    const delays: number[] = [];
    const original = globalThis.setTimeout;
    vi.spyOn(globalThis, "setTimeout").mockImplementation(((
      callback: () => void,
      ms = 0,
      ...args: []
    ) => {
      // undici passes extra arguments to its own timers, cockatiel does not.
      if (args.length) return original(callback, ms, ...args);
      delays.push(ms);
      return original(callback, Math.min(ms, 50));
    }) as typeof setTimeout);
    return delays;
  }

  test("sends the documented headers", async () => {
    const { api, seen } = await backend(ok, [201, { data: receipt }]);
    await api.getServices("id");
    const key = randomUUID();
    await api.createLead(lead(), key);
    expect(seen[0]!.headers).toMatchObject({ authorization: `Bearer ${TOKEN}` });
    expect(seen[0]!.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(seen[0]!.headers).not.toHaveProperty("idempotency-key");
    expect(seen[1]!.headers).toMatchObject({
      authorization: `Bearer ${TOKEN}`,
      "content-type": "application/json",
      "idempotency-key": key,
    });
  });

  test.each([["drop" as const], [502], [503], [504]])(
    "GET retries twice on %s",
    async (failure) => {
      shortenTimers();
      const { api, seen } = await backend(failure, failure, ok);
      expect(await api.getServices("id")).toEqual([]);
      expect(seen).toHaveLength(3);
    },
  );

  test("GET gives up after the second retry", async () => {
    shortenTimers();
    const { api, seen } = await backend(503);
    await expect(api.getServices("id")).rejects.toMatchObject(unavailable);
    expect(seen).toHaveLength(3);
  });

  test("POST retries once with the same key", async () => {
    shortenTimers();
    const { api, seen } = await backend("drop", [201, { data: receipt }]);
    const key = randomUUID();
    expect(await api.createLead(lead(), key)).toEqual(receipt);
    expect(seen.map(({ headers }) => headers["idempotency-key"])).toEqual([key, key]);

    const failing = await backend(503);
    await expect(failing.api.createLead(lead(), key)).rejects.toMatchObject(unavailable);
    expect(failing.seen).toHaveLength(2);
  });

  test.each([400, 401, 404, 409, 422, 429, 500, 501])("%i is not retried", async (status) => {
    const { api, seen } = await backend(status);
    await expect(api.getServices("id")).rejects.toMatchObject({ status });
    expect(seen).toHaveLength(1);
  });

  test("times out after 3 seconds for reads and 5 for writes", async () => {
    const delays = shortenTimers();
    const { api, seen } = await backend("hang");
    await expect(api.getServices("id")).rejects.toMatchObject(unavailable);
    expect(delays.filter((ms) => ms === 3000)).toHaveLength(3);
    await expect(api.createLead(lead(), randomUUID())).rejects.toMatchObject(unavailable);
    expect(delays.filter((ms) => ms === 5000)).toHaveLength(2);
    expect(seen).toHaveLength(5);
  });

  test("the breaker opens after 5 failures and recovers after 30 seconds", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { api, seen } = await backend(500, 500, 500, 500, 500, ok);
    for (let i = 0; i < 5; i++) {
      await expect(api.getServices("id")).rejects.toMatchObject({ code: "internal_error" });
    }
    await expect(api.getServices("id")).rejects.toMatchObject(unavailable);
    vi.advanceTimersByTime(29_999);
    await expect(api.getServices("id")).rejects.toMatchObject(unavailable);
    expect(seen).toHaveLength(5);

    vi.advanceTimersByTime(1);
    expect(await api.getServices("id")).toEqual([]);
    expect(await api.getServices("id")).toEqual([]);
    expect(seen).toHaveLength(7);
  });

  test("4xx does not open the breaker", async () => {
    const { api, seen } = await backend(...Array<number>(10).fill(429), ok);
    for (let i = 0; i < 10; i++) {
      await expect(api.getServices("id")).rejects.toMatchObject({ code: "rate_limited" });
    }
    expect(await api.getServices("id")).toEqual([]);
    expect(seen).toHaveLength(11);
  });

  test.each<[string, [number, unknown]]>([
    ["another shape", [200, { data: [{ slug: "secret value" }] }]],
    ["HTML", [200, "<html>secret value</html>"]],
    ["another success status", [202, { data: [] }]],
  ])("a success with %s becomes a safe ApiError", async (_, reply) => {
    const { api, seen } = await backend(reply);
    const error = await api.getServices("id").catch((cause: unknown) => cause);
    expect(error).toBeInstanceOf(api.ApiError);
    expect(error).toMatchObject({ status: 500, code: "internal_error" });
    expect(String(error)).not.toContain("secret value");
    expect(seen).toHaveLength(1);
  });

  test("a problem keeps its code and field names but none of its text", async () => {
    const problem = {
      type: "about:blank",
      title: "secret value",
      detail: "secret value",
      status: 422,
      code: "validation_failed",
      requestId: "secret value",
      errors: [
        { field: "email", code: "invalid_format" },
        { field: "secret value", code: "x" },
      ],
    };
    const { api } = await backend([422, problem]);
    const error = await api.getServices("id").catch((cause: unknown) => cause);
    expect(error).toMatchObject({ errors: [{ field: "email", code: "invalid_format" }] });
    expect(JSON.stringify(error) + String(error)).not.toContain("secret value");
  });

  test.each<[number, unknown, string]>([
    [404, "<html>", "not_found"],
    [418, { code: "made_up" }, "internal_error"],
    [
      500,
      { type: "t", title: "t", status: 404, code: "not_found", requestId: "r" },
      "internal_error",
    ],
  ])("an untrusted %i problem falls back to the status", async (status, body, code) => {
    const { api } = await backend([status, body]);
    const error = await api.apiFetch("/services", api.zListServicesResponse).catch((e) => e);
    expect(error).toBeInstanceOf(api.ApiError);
    expect(error).toMatchObject({ status, code });
  });

  test("redirects are not followed", async () => {
    let followed = 0;
    const target = createServer((_, res) => {
      followed++;
      res.end("{}");
    });
    await new Promise<void>((resolve) => target.listen(0, "127.0.0.1", resolve));
    const location = `http://127.0.0.1:${(target.address() as AddressInfo).port}`;
    const url = await listen((_, res) => res.writeHead(307, { Location: location }).end());
    const api = await load({ API_BASE_URL: url, API_TOKEN: TOKEN });
    await expect(api.getServices("id")).rejects.toMatchObject({ code: "internal_error" });
    await expect(api.createLead(lead(), randomUUID())).rejects.toMatchObject({ status: 500 });
    target.close();
    expect(followed).toBe(0);
  });
});
