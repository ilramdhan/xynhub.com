import { randomUUID } from "node:crypto";
import { inspect } from "node:util";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const SITE = "http://localhost:3000";
const BACKEND = { API_BASE_URL: "http://backend.test/v1", API_TOKEN: "test-token" };
const EMAIL = "budi@example.com";
const MESSAGE = "We need a warehouse system";
const TOKEN = "visitor-turnstile-token";
const IP = "203.0.113.7";

const FORMS = {
  leads: {
    path: "/leads",
    fields: { name: "Budi Santoso", phone: "+6281234567890", service: "unsure", message: MESSAGE },
  },
  waitlist: { path: "/waitlist-entries", fields: { product: "xyn-erp" } },
};
type Form = keyof typeof FORMS;

const input = (form: Form) => ({ ...FORMS[form].fields, email: EMAIL, locale: "id" });
const valid = (form: Form) => ({ ...input(form), consent: true, turnstileToken: TOKEN });

const PASS = { success: true, hostname: "localhost" };
/** Replies of the two servers. The action of siteverify follows the form. */
let siteverify: object;
let backend: () => Response | Promise<Response>;
let calls: { url: string; init: RequestInit }[];
let logs: { level: "info" | "warn" | "error"; args: unknown[] }[];

/** Every test loads fresh modules, because the env, limiter, breaker and mock keep state. */
async function load(form: Form, env: Record<string, string> = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({
    APP_ENV: "test",
    SITE_URL: SITE,
    API_BASE_URL: "",
    API_TOKEN: "",
    ALLOW_MOCK_WRITES: "true",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site-key",
    TURNSTILE_SECRET_KEY: "secret",
    UPSTASH_REDIS_REST_URL: "",
    UPSTASH_REDIS_REST_TOKEN: "",
    CLIENT_IP_SOURCE: "cloudflare",
    VERCEL_ENV: "",
    ...env,
  })) {
    vi.stubEnv(name, value);
  }
  siteverify = { ...PASS, action: form };
  const { POST } =
    form === "leads"
      ? await import("@/app/api/leads/route")
      : await import("@/app/api/waitlist/route");
  return (body: unknown = valid(form), headers: Record<string, string> = {}) =>
    POST(
      new Request(`${SITE}/api/${form}`, {
        method: "POST",
        headers: {
          Host: "localhost:3000",
          Origin: SITE,
          "Content-Type": "application/json",
          "Idempotency-Key": randomUUID(),
          "CF-Connecting-IP": IP,
          ...headers,
        },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
}

const backendCalls = () => calls.filter(({ url }) => url.startsWith(BACKEND.API_BASE_URL));

beforeEach(() => {
  calls = [];
  logs = [];
  backend = () => Response.json({ data: { id: randomUUID(), createdAt: "2026-01-01T00:00:00Z" } });
  vi.stubGlobal("fetch", async (url: string | URL, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return String(url).includes("siteverify") ? Response.json(siteverify) : backend();
  });
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args) => void logs.push({ level, args }));
  }
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const problemOf = (status: number, code: string, headers?: Record<string, string>) => () =>
  Response.json(
    { type: "t", title: "backend words", status, code, requestId: "backend-id" },
    { status, headers },
  );

/** Checks what every failure has in common and returns the body. */
async function expectProblem(response: Response, status: number, code: string) {
  const body = await response.json();
  expect(body).toMatchObject({ status, code, type: `/problems/${code}` });
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toBe("application/problem+json");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-request-id")).toBe(body.requestId);
  expect(JSON.stringify(body)).not.toMatch(/backend/);
  expect(logs).toHaveLength(1);
  expect(logs[0]!.level).toBe(status >= 500 ? "error" : "info");
  expect(JSON.parse(logs[0]!.args[0] as string)).toMatchObject({
    requestId: body.requestId,
    status,
    code,
  });
  return body;
}

describe.each(["leads", "waitlist"] as const)("POST /api/%s", (form) => {
  test("201 forwards the contract body, the key and one request ID", async () => {
    const receipt = { id: randomUUID(), createdAt: "2026-01-01T00:00:00Z" };
    backend = () => Response.json({ data: receipt }, { status: 201 });
    const key = randomUUID();
    const send = await load(form, BACKEND);
    const response = await send(
      { ...valid(form), website: "" },
      { "Idempotency-Key": key.toUpperCase() },
    );

    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ data: receipt });
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({
      response: TOKEN,
      remoteip: IP,
    });
    const [{ url, init }] = backendCalls() as [(typeof calls)[number]];
    expect(url).toBe(BACKEND.API_BASE_URL + FORMS[form].path);
    const { consentedAt, ...sent } = JSON.parse(init.body as string);
    expect(sent).toEqual(input(form));
    expect(Math.abs(Date.now() - Date.parse(consentedAt))).toBeLessThan(5000);
    const requestId = response.headers.get("x-request-id");
    expect(init.headers).toMatchObject({ "Idempotency-Key": key, "X-Request-Id": requestId });
    expect(logs).toEqual([{ level: "info", args: [expect.any(String)] }]);
    expect(JSON.parse(logs[0]!.args[0] as string)).toEqual({
      requestId,
      route: `/api/${form}`,
      status: 201,
      durationMs: expect.any(Number),
    });
  });

  test("a replay returns the same receipt, another body is 409", async () => {
    const send = await load(form);
    const headers = { "Idempotency-Key": randomUUID() };
    const first = await (await send(undefined, headers)).json();
    const replay = { ...valid(form), turnstileToken: "a-new-token" };
    expect(await (await send(replay, headers)).json()).toEqual(first);
    expect(await (await send()).json()).not.toEqual(first);
    logs = [];
    const other = await send({ ...valid(form), email: "other@example.com" }, headers);
    await expectProblem(other, 409, "idempotency_conflict");
  });

  // Each step repairs one fault of a request that starts with all of them.
  test("the guards run in the documented order", async () => {
    const send = await load(form, BACKEND);
    for (let i = 0; i < 5; i++) await send({});
    siteverify = { success: false, "error-codes": ["invalid-input-response"] };
    backend = problemOf(500, "internal_error");
    const step = async (status: number, code: string, body: unknown, headers = {}) => {
      logs = [];
      await expectProblem(await send(body, headers), status, code);
    };
    const large = "x".repeat(32 * 1024 + 1);
    const noKey = { "Idempotency-Key": "" };
    const origin = { ...noKey, Origin: "https://evil.example" };

    await step(415, "unsupported_media_type", large, { ...origin, "Content-Type": "text/plain" });
    await step(403, "origin_not_allowed", large, origin);
    await step(413, "payload_too_large", large, noKey);
    await step(429, "rate_limited", { website: "x" }, noKey);
    const fresh = { "CF-Connecting-IP": "198.51.100.1" };
    await step(422, "validation_failed", { website: "x" }, { ...noKey, ...fresh });
    expect(calls).toHaveLength(0);
    expect((await send({ ...valid(form), website: "x" }, fresh)).status).toBe(201);
    expect(calls).toHaveLength(0);
    await step(403, "bot_check_failed", valid(form), fresh);
    expect(backendCalls()).toHaveLength(0);
    siteverify = { ...PASS, action: form };
    await step(500, "internal_error", valid(form), fresh);
    expect(backendCalls()).toHaveLength(1);
  });

  test("a filled honeypot looks like a success, also when sent again", async () => {
    const send = await load(form);
    const key = randomUUID();
    const bot = { ...valid(form), website: "https://spam.example" };
    const real = await send();
    const fake = await send(bot, { "Idempotency-Key": key });
    expect(calls).toHaveLength(1);

    expect(fake.status).toBe(real.status);
    expect([...fake.headers.keys()]).toEqual([...real.headers.keys()]);
    const [realBody, fakeBody] = [await real.json(), await fake.json()];
    expect(JSON.stringify(fakeBody)).toHaveLength(JSON.stringify(realBody).length);
    expect(Object.keys(fakeBody.data)).toEqual(Object.keys(realBody.data));
    expect(fakeBody.data.id[14]).toBe(realBody.data.id[14]);

    const again = await send(bot, { "Idempotency-Key": key.toUpperCase() });
    expect(await again.json()).toEqual(fakeBody);
    expect(await (await send(bot)).json()).not.toEqual(fakeBody);
    expect(logs[1]!.args[0]).toContain('"reason":"honeypot"');
  });

  test("422 names the fields and never repeats input", async () => {
    const send = await load(form);
    const { consent, ...rest } = valid(form);
    expect(consent).toBe(true);
    const body = await expectProblem(
      await send(
        { ...rest, email: "typed-secret", turnstileToken: "x".repeat(2049), "typed-name": 1 },
        { "Idempotency-Key": "typed-key" },
      ),
      422,
      "validation_failed",
    );
    expect(body.errors).toEqual(
      expect.arrayContaining([
        { field: "email", code: "invalid_format" },
        { field: "consent", code: "invalid_value" },
        { field: "turnstileToken", code: "too_big" },
        { field: "", code: "unrecognized_keys" },
        { field: "Idempotency-Key", code: "invalid_format" },
      ]),
    );
    expect(body.errors).toHaveLength(5);
    expect(JSON.stringify([body, logs])).not.toContain("typed-");
  });

  test.each([
    ["consent false", { consent: false }],
    ["its own consentedAt", { consentedAt: "2020-01-01T00:00:00Z" }],
    ["no token", { turnstileToken: undefined }],
    ["an empty token", { turnstileToken: "" }],
    ["a honeypot of another type", { website: 1 }],
  ])("422 for %s", async (_, change) => {
    const send = await load(form);
    await expectProblem(await send({ ...valid(form), ...change }), 422, "validation_failed");
  });

  test.each(["{", "null", "[]", '"text"'])("422 for the body %s", async (body) => {
    await expectProblem(await (await load(form))(body), 422, "validation_failed");
  });

  test("429 of the limiter has Retry-After", async () => {
    const send = await load(form);
    for (let i = 0; i < 5; i++) expect((await send()).status).toBe(201);
    logs = [];
    const response = await send();
    await expectProblem(response, 429, "rate_limited");
    expect(Number(response.headers.get("retry-after"))).toBeGreaterThan(590);
  });

  test.each([
    ["30", "30"],
    ["86400", "86400"],
    ["86401", "60"],
    ["0", "60"],
    ["-5", "60"],
    ["1.5", "60"],
    ["1e3", "60"],
    ["", "60"],
    [undefined, "60"],
    ["Wed, 21 Oct 2026 07:28:00 GMT", "60"],
    ["secret words", "60"],
  ])("429 of the backend with Retry-After %s sends %s", async (value, expected) => {
    backend = problemOf(429, "rate_limited", value === undefined ? {} : { "Retry-After": value });
    const response = await (await load(form, BACKEND))();
    await expectProblem(response, 429, "rate_limited");
    expect(response.headers.get("retry-after")).toBe(expected);
  });

  test.each([
    [401, "unauthorized", 500, "internal_error"],
    [404, "not_found", 500, "internal_error"],
    [409, "idempotency_conflict", 409, "idempotency_conflict"],
    [413, "payload_too_large", 413, "payload_too_large"],
    [422, "validation_failed", 422, "validation_failed"],
    [500, "internal_error", 500, "internal_error"],
    [503, "unavailable", 503, "unavailable"],
  ])("a backend %i %s becomes %i", async (status, code, expected, expectedCode) => {
    backend = problemOf(status, code);
    await expectProblem(await (await load(form, BACKEND))(), expected, expectedCode);
    expect(logs[0]!.args[0]).toContain(`${status} ${code}`);
  });

  test("503 without a backend, and when siteverify is down", async () => {
    const closed = await load(form, { ALLOW_MOCK_WRITES: "" });
    await expectProblem(await closed(), 503, "unavailable");
    logs = [];
    const send = await load(form);
    siteverify = { success: false, "error-codes": ["internal-error"] };
    await expectProblem(await send(), 503, "unavailable");
  });

  test("logs hold no personal data on any path", async () => {
    const key = randomUUID();
    const headers = { "Idempotency-Key": key };
    const quoting = () => {
      const error = new Error(`${EMAIL} ${MESSAGE} ${TOKEN} ${IP} ${key}`);
      return Promise.reject(Object.assign(error, { cause: valid(form) }));
    };
    const send = await load(form, BACKEND);
    backend = () => Response.json({ data: { id: EMAIL, createdAt: MESSAGE } }, { status: 201 });
    expect((await send(undefined, headers)).status).toBe(500);
    backend = quoting;
    const response = await send(undefined, headers);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain(EMAIL);
    expect(logs[1]!.args[0]).toContain('"reason":"Error"');
    await send({ ...valid(form), website: EMAIL }, headers);
    await send({ ...valid(form), [EMAIL]: MESSAGE }, headers);
    await send(`{"email":"${EMAIL}"`, headers);
    await send(undefined, headers);
    const mock = await load(form);
    await mock(undefined, headers);

    expect(logs).toHaveLength(7);
    const text = inspect(logs, { depth: 9, showHidden: true });
    for (const secret of [EMAIL, MESSAGE, TOKEN, IP, key, "Budi", "+6281234567890"]) {
      expect(text).not.toContain(secret);
    }
    for (const { args } of logs) expect(args).toEqual([expect.stringMatching(/^\{.*\}$/)]);
  });
});

test("the forms share neither the rate limit nor honeypot receipts", async () => {
  const leads = await load("leads");
  const { POST } = await import("@/app/api/waitlist/route");
  const key = randomUUID();
  const bot = { ...valid("leads"), website: "x" };
  const fake = await (await leads(bot, { "Idempotency-Key": key })).json();
  for (let i = 0; i < 4; i++) await leads();
  expect((await leads()).status).toBe(429);

  const response = await POST(
    new Request(`${SITE}/api/waitlist`, {
      method: "POST",
      headers: {
        Host: "localhost:3000",
        Origin: SITE,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
        "CF-Connecting-IP": IP,
      },
      body: JSON.stringify({ ...valid("waitlist"), website: "x" }),
    }),
  );
  expect(response.status).toBe(201);
  expect(await response.json()).not.toEqual(fake);
});

test("GET /api/health is dynamic and does not call the backend", async () => {
  const { GET, dynamic } = await import("@/app/api/health/route");
  const response = GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.text()).toBe('{"status":"ok"}');
  expect(dynamic).toBe("force-dynamic");
  expect(calls).toHaveLength(0);
});
