import { createHmac } from "node:crypto";
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const PRODUCTION = {
  APP_ENV: "production",
  SITE_URL: "https://xynhub.com",
  TURNSTILE_SECRET_KEY: "real-secret",
  CLIENT_IP_SOURCE: "cloudflare",
  ALLOW_MOCK_WRITES: "",
};
const IP = "203.0.113.7";

/** env.ts and the memory limiter live at module level, so every test loads fresh modules. */
async function load(env: Record<string, string> = {}) {
  vi.resetModules();
  const values = {
    ...PRODUCTION,
    API_BASE_URL: "",
    API_TOKEN: "",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site-key",
    UPSTASH_REDIS_REST_URL: "",
    UPSTASH_REDIS_REST_TOKEN: "",
    VERCEL_ENV: "",
    ...env,
  };
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  return {
    ...(await import("./problem")),
    ...(await import("./read-json")),
    ...(await import("./origin")),
    ...(await import("./client-ip")),
    ...(await import("./rate-limit")),
    ...(await import("./turnstile")),
    ...(await import("@/server/api/client")),
  };
}

const post = (headers: Record<string, string>, body?: BodyInit) =>
  new Request("http://0.0.0.0:3000/api/leads", {
    method: "POST",
    headers,
    body,
    duplex: "half",
  } as RequestInit);

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("problem", () => {
  test("turns a GuardError into problem+json without its reason", async () => {
    const { problem, GuardError } = await load();
    const errors = [{ field: "email", code: "invalid_format" }];
    const response = problem(
      new GuardError("validation_failed", { reason: "internal words", errors }),
      "id-1",
    );
    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.has("retry-after")).toBe(false);
    expect(await response.json()).toEqual({
      type: "/problems/validation_failed",
      title: "Request is invalid",
      status: 422,
      code: "validation_failed",
      requestId: "id-1",
      errors,
    });
  });

  test("hides unknown errors", async () => {
    const { problem } = await load();
    const response = problem(new Error("person@example.com"), "id");
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("person@example.com");
  });

  test.each([
    [502, "unavailable", 503],
    [409, "idempotency_conflict", 409],
    [401, "unauthorized", 500],
    [404, "not_found", 500],
  ] as const)("maps an ApiError %i %s to %i", async (status, code, expected) => {
    const { problem, ApiError } = await load();
    expect(problem(new ApiError(status, code, "backend-id"), "id").status).toBe(expected);
  });
});

describe("readJson", () => {
  const json = { "Content-Type": "application/json" };

  test("accepts JSON up to exactly 32 KB, with parameters on the type", async () => {
    const { readJson } = await load();
    const body = JSON.stringify("a".repeat(32 * 1024 - 2));
    const type = { "Content-Type": "Application/JSON; charset=utf-8" };
    expect(await readJson(post(type, body))).toHaveLength(32 * 1024 - 2);
    await expect(readJson(post(json, `${body} `))).rejects.toMatchObject({
      code: "payload_too_large",
    });
  });

  test.each([
    {},
    { "Content-Type": "text/plain" },
    { "Content-Type": "text/plain; application/json" },
    { "Content-Type": "application/json, text/plain" },
    { "Content-Type": "application/jsonp" },
  ])("rejects the type %o without reading the body", async (headers) => {
    const { readJson } = await load();
    const request = post(headers as Record<string, string>, new Blob(["{}"]));
    await expect(readJson(request)).rejects.toMatchObject({ code: "unsupported_media_type" });
    expect(request.bodyUsed).toBe(false);
  });

  test.each([
    ["no Content-Length", {}],
    ["a false Content-Length", { "Content-Length": "2" }],
  ])("stops an endless body with %s and cancels the stream", async (_, headers) => {
    const { readJson } = await load();
    const cancel = vi.fn();
    let sent = 0;
    const body = new ReadableStream({
      pull(controller) {
        sent += 1024;
        controller.enqueue(new Uint8Array(1024));
      },
      cancel,
    });
    const request = post({ ...json, ...headers }, body);
    expect(request.headers.get("content-length")).toBe(
      "Content-Length" in headers ? headers["Content-Length"] : null,
    );
    await expect(readJson(request)).rejects.toMatchObject({ code: "payload_too_large" });
    expect(cancel).toHaveBeenCalledOnce();
    expect(sent).toBeLessThan(40 * 1024);
  });

  test("gives up on a body that stops arriving", async () => {
    vi.useFakeTimers();
    const { readJson } = await load();
    const cancel = vi.fn();
    const start = (controller: ReadableStreamDefaultController) =>
      controller.enqueue(new TextEncoder().encode("{}"));
    const result = readJson(post(json, new ReadableStream({ start, cancel }))).catch((e) => e);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(cancel).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    // The part that arrived is valid JSON and must still not be accepted.
    expect(await result).toMatchObject({ code: "unavailable" });
    expect(cancel).toHaveBeenCalledOnce();
  });

  test("a connection that breaks is not a server error", async () => {
    const { readJson } = await load();
    const pull = (controller: ReadableStreamDefaultController) =>
      controller.error(new Error("person@example.com"));
    const error = await readJson(post(json, new ReadableStream({ pull }))).catch((e) => e);
    expect(error).toMatchObject({ code: "validation_failed" });
    expect(String(error)).not.toContain("person");
  });

  test("keeps one buffer, however small the chunks are", async () => {
    const { readJson } = await load();
    let sent = 0;
    const body = new ReadableStream({
      pull(controller) {
        controller.enqueue(new TextEncoder().encode(sent === 0 || sent === 999 ? '"' : "a"));
        if (++sent === 1000) controller.close();
      },
    });
    const concat = vi.spyOn(Buffer, "concat");
    expect(await readJson(post(json, body))).toBe("a".repeat(998));
    expect(concat).not.toHaveBeenCalled();
  });

  test("ignores a Content-Length that claims too much", async () => {
    const { readJson } = await load();
    expect(await readJson(post({ ...json, "Content-Length": "9999999" }, "{}"))).toEqual({});
  });

  test.each([
    ["empty", undefined],
    ["broken", '{"email":"person@example.com'],
    ["not UTF-8", new Uint8Array([0x22, 0xff, 0x22])],
  ])("rejects a body that is %s without quoting it", async (_, body) => {
    const { readJson } = await load();
    const error = await readJson(post(json, body)).catch((error: unknown) => error);
    expect(error).toMatchObject({ code: "validation_failed" });
    expect(String(error)).not.toContain("person");
  });
});

describe("assertSameOrigin", () => {
  test.each([
    ["https://xynhub.com", "xynhub.com"],
    ["https://xynhub.com", "XYNHUB.com:443"],
    ["http://localhost:3000", "localhost:3000"],
  ])("accepts %s on %s", async (origin, host) => {
    const { assertSameOrigin } = await load();
    expect(() => assertSameOrigin(post({ Origin: origin, Host: host }))).not.toThrow();
  });

  test.each([
    ["missing", {}],
    ["empty", { Origin: "" }],
    ["null", { Origin: "null" }],
    ["malformed", { Origin: "xynhub.com" }],
    ["not http", { Origin: "ftp://xynhub.com" }],
    ["with a path", { Origin: "https://xynhub.com/x" }],
    ["a list", { Origin: "https://xynhub.com, https://evil.test" }],
    ["another site", { Origin: "https://evil.test" }],
    ["a suffix match", { Origin: "https://xynhub.com.evil.test" }],
    ["another port", { Origin: "https://xynhub.com:8443" }],
    ["forwarded", { Origin: "https://evil.test", "X-Forwarded-Host": "evil.test" }],
    ["request.url", { Origin: "http://0.0.0.0:3000" }],
  ])("rejects an Origin that is %s", async (_, headers) => {
    const { assertSameOrigin } = await load();
    const request = post({ Host: "xynhub.com", ...headers } as Record<string, string>);
    expect(() => assertSameOrigin(request)).toThrow("origin_not_allowed");
  });

  test("rejects a request without Host", async () => {
    const { assertSameOrigin } = await load();
    expect(() => assertSameOrigin(post({ Origin: "https://xynhub.com" }))).toThrow();
  });
});

describe("getClientIp", () => {
  const all = {
    "X-Forwarded-For": "198.51.100.1",
    "X-Real-IP": "198.51.100.2",
    "X-Vercel-Forwarded-For": "198.51.100.3",
    "CF-Connecting-IP": "198.51.100.4",
  };
  const upstash = { UPSTASH_REDIS_REST_URL: "https://redis.test", UPSTASH_REDIS_REST_TOKEN: "t" };

  test.each([
    ["vercel", "198.51.100.3", "X-Vercel-Forwarded-For"],
    ["cloudflare", "198.51.100.4", "CF-Connecting-IP"],
    ["none", null, ""],
  ])("with %s reads only its own header", async (source, expected, own) => {
    const { getClientIp } = await load({
      ...upstash,
      APP_ENV: "test",
      CLIENT_IP_SOURCE: source,
    });
    expect(getClientIp(post(all))).toBe(expected);
    expect(getClientIp(post({ ...all, [own || "X-Other"]: "" }))).toBeNull();
  });

  test.each(["unknown", "203.0.113.7, 198.51.100.1", "203.0.113.7:80", "fe80::1%a", "1.2.3"])(
    "rejects %s",
    async (value) => {
      const { getClientIp } = await load();
      expect(getClientIp(post({ "CF-Connecting-IP": value }))).toBeNull();
    },
  );

  test.each([
    [null, "unknown"],
    [IP, IP],
    ["::ffff:203.0.113.7", IP],
    ["::FFFF:cb00:7107", IP],
    ["2001:db8:1:2::1", "2001:db8:1:2::/64"],
    ["2001:0DB8:0001:0002:ffff:ffff:ffff:ffff", "2001:db8:1:2::/64"],
    ["2001:db8:1:3::1", "2001:db8:1:3::/64"],
    ["2001:db8::1", "2001:db8:0:0::/64"],
    ["::1", "0:0:0:0::/64"],
    ["1::", "1:0:0:0::/64"],
  ])("puts %s in bucket %s", async (ip, bucket) => {
    const { ipBucket } = await load();
    expect(ipBucket(ip)).toBe(bucket);
  });
});

describe("limit in memory", () => {
  test("allows 5 per 10 minutes per visitor and endpoint", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { limit, problem } = await load();
    for (let i = 0; i < 5; i++) await limit("leads", IP);
    vi.advanceTimersByTime(60_000);
    const error = await limit("leads", IP).catch((error: unknown) => error);
    const response = problem(error, "id");
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("540");

    await limit("waitlist", IP);
    await limit("leads", "203.0.113.8");

    // Rejected attempts do not extend the wait.
    vi.advanceTimersByTime(540_000);
    await limit("leads", IP);
    expect(warn).not.toHaveBeenCalled();
  });

  test("counts a whole IPv6 /64 as one visitor", async () => {
    const { limit } = await load();
    for (let i = 0; i < 5; i++) await limit("leads", `2001:db8:1:2::${i}`);
    await expect(limit("leads", "2001:db8:1:2:ffff::1")).rejects.toThrow("rate_limited");
    await limit("leads", "2001:db8:1:3::1");
  });

  test("shares one bucket between visitors without an address", async () => {
    const { limit, getClientIp } = await load();
    for (let i = 0; i < 5; i++) {
      await limit("leads", getClientIp(post({ "X-Forwarded-For": `198.51.100.${i}` })));
    }
    await expect(limit("leads", getClientIp(post({})))).rejects.toMatchObject({
      code: "rate_limited",
    });
  });

  test("forgets the least recently used key above 10,000", async () => {
    const { limit } = await load();
    for (let i = 0; i < 5; i++) {
      await limit("leads", "192.0.2.1");
      await limit("leads", "192.0.2.2");
    }
    const others = (from: number, to: number) =>
      Promise.all(
        Array.from({ length: to - from }, (_, i) =>
          limit("leads", `10.0.${(from + i) >> 8}.${(from + i) & 255}`),
        ),
      );
    await others(0, 9_998);
    // A blocked attempt keeps a key alive. The other key is now the oldest.
    await expect(limit("leads", "192.0.2.1")).rejects.toThrow();
    await others(9_998, 9_999);
    await expect(limit("leads", "192.0.2.1")).rejects.toThrow();
    await limit("leads", "192.0.2.2");
  });
});

describe("limit in Upstash", () => {
  let server: Server | undefined;
  let bodies: string[] = [];

  async function start(listener: RequestListener) {
    bodies = [];
    server = createServer((request, response) => {
      let body = "";
      request.on("data", (chunk) => (body += chunk));
      request.on("end", () => {
        bodies.push(body);
        listener(request, response);
      });
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    return load({
      CLIENT_IP_SOURCE: "vercel",
      UPSTASH_REDIS_REST_URL: `http://127.0.0.1:${port}`,
      UPSTASH_REDIS_REST_TOKEN: "upstash-token",
    });
  }
  afterEach(() => {
    server?.closeAllConnections();
    server?.close();
    server = undefined;
  });

  /** The key as Redis saw it, with everything a log must not hold. */
  function expectSafeWarnings(times: number) {
    expect(warn).toHaveBeenCalledTimes(times);
    const logs = JSON.stringify(warn.mock.calls);
    const hash = /leads:([\w-]{43})/.exec(bodies.join())?.[1];
    expect(hash).toBeDefined();
    for (const secret of [IP, hash!, "upstash-token", "real-secret", "raw words"]) {
      expect(logs).not.toContain(secret);
    }
  }

  test("follows Redis and sends only a hash of the address", async () => {
    let remaining = 0;
    const { limit } = await start((_, response) =>
      response.end(JSON.stringify([{ result: [remaining--, 5] }])),
    );
    await limit("leads", IP);
    const error = await limit("leads", IP).catch((error: unknown) => error);
    expect(error).toMatchObject({ code: "rate_limited" });
    const { retryAfter } = (error as { details: { retryAfter: number } }).details;
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(600);
    expect(bodies).toHaveLength(2);
    expect(bodies.join()).not.toContain(IP);
    // Keyed with the secret: a plain hash of an IPv4 address can be reversed by trying them all.
    const hash = createHmac("sha256", "real-secret").update(IP).digest("base64url");
    expect(bodies[0]).toContain(`leads:${hash}`);
    // Limit, now, window and cost, as the library's script receives them.
    const [max, now, window, cost] = JSON.parse(bodies[0]!).flat().slice(-4).map(Number);
    expect([max, window, cost]).toEqual([5, 600_000, 1]);
    expect(Math.abs(Date.now() - now!)).toBeLessThan(60_000);
    expect(warn).not.toHaveBeenCalled();
  });

  test.each([
    ["the request", 500, '{"error":"raw words"}', "UpstashError"],
    ["the command", 200, '[{"error":"raw words"}]', "UpstashError"],
    ["with an unknown reply", 200, '{"raw words":1}', "TypeError"],
  ])("moves to memory when Redis fails %s", async (_, status, body, name) => {
    const { limit } = await start((_, response) => {
      response.statusCode = status;
      response.end(body);
    });
    for (let i = 0; i < 5; i++) await limit("leads", IP);
    await expect(limit("leads", IP)).rejects.toMatchObject({ code: "rate_limited" });
    expectSafeWarnings(6);
    expect(String(warn.mock.calls[0])).toContain(name);
  });

  test("moves to memory when Redis cannot be reached", async () => {
    const { limit } = await load({
      UPSTASH_REDIS_REST_URL: "http://127.0.0.1:1",
      UPSTASH_REDIS_REST_TOKEN: "t",
    });
    for (let i = 0; i < 5; i++) await limit("leads", IP);
    await expect(limit("leads", IP)).rejects.toMatchObject({ code: "rate_limited" });
  });

  test("moves to memory when Redis hangs for a second", { timeout: 15_000 }, async () => {
    const { limit } = await start(() => {});
    const startedAt = Date.now();
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => limit("leads", IP)));
    expect(Date.now() - startedAt).toBeLessThan(1400);
    expect(results.filter(({ status }) => status === "rejected")).toHaveLength(1);
    expectSafeWarnings(6);
    expect(String(warn.mock.calls[0])).toContain("(timeout)");
    // The open request is aborted later. Vitest fails the run if that rejection is unhandled.
    await new Promise((resolve) => setTimeout(resolve, 800));
  });
});

describe("verifyTurnstile", () => {
  const good = { success: true, "error-codes": [], hostname: "xynhub.com", action: "leads" };
  // Recorded from Cloudflare with the secret 1x0000000000000000000000000000000AA.
  const testKey = {
    success: true,
    "error-codes": [],
    challenge_ts: "2026-12-26T04:52:23.952Z",
    hostname: "example.com",
    metadata: { result_with_testing_key: true },
  };
  const failed = (...codes: string[]) => ({ success: false, "error-codes": codes, messages: [] });

  type Answer = () => Response | Promise<Response>;
  /** Answers in order. The last answer repeats. */
  function mockSiteverify(...answers: Answer[]) {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve((answers.length > 1 ? answers.shift()! : answers[0]!)()),
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  }
  const answer =
    (body: unknown, status = 200): Answer =>
    () =>
      Response.json(body, { status });
  const sent = (fetch: ReturnType<typeof mockSiteverify>) =>
    fetch.mock.calls.map(([, init]) => JSON.parse(init.body as string));

  test("accepts a token for this site and action", async () => {
    const { verifyTurnstile } = await load();
    const fetch = mockSiteverify(answer(good));
    await verifyTurnstile("token", "leads", IP);
    await verifyTurnstile("token", "leads", null);
    // The body holds the secret, so the address and the redirect mode matter.
    expect(fetch.mock.calls[0]).toMatchObject([
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", redirect: "error", cache: "no-store" },
    ]);
    const [first, second] = sent(fetch);
    expect(first).toEqual({
      secret: "real-secret",
      response: "token",
      remoteip: IP,
      idempotency_key: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    expect(second).not.toHaveProperty("remoteip");
    expect(second.idempotency_key).not.toBe(first.idempotency_key);
  });

  test.each([
    ["another hostname", { ...good, hostname: "evil.test" }],
    ["no hostname", { ...good, hostname: undefined }],
    ["another action", { ...good, action: "waitlist" }],
    ["no action", { ...good, action: undefined }],
    ["an invalid token", failed("invalid-input-response")],
    ["a used token", failed("timeout-or-duplicate")],
    ["a test secret in production", testKey],
    ["a test secret with matching fields", { ...good, metadata: testKey.metadata }],
  ])("answers 403 for %s, without a retry", async (_, body) => {
    const { verifyTurnstile } = await load();
    const fetch = mockSiteverify(answer(body));
    await expect(verifyTurnstile("token", "leads", IP)).rejects.toMatchObject({
      code: "bot_check_failed",
    });
    expect(fetch).toHaveBeenCalledOnce();
  });

  test.each(["local", "test", "preview"])("accepts the test secret in %s", async (APP_ENV) => {
    const { verifyTurnstile } = await load({ APP_ENV });
    mockSiteverify(answer(testKey));
    await verifyTurnstile("token", "leads", null);
  });

  test("checks hostname and action of a real secret outside production", async () => {
    const { verifyTurnstile } = await load({ APP_ENV: "preview" });
    mockSiteverify(answer({ ...good, hostname: "example.com" }));
    await expect(verifyTurnstile("token", "leads", IP)).rejects.toThrow("hostname");
  });

  test.each(["", "a".repeat(2049)])("rejects a token of bad length without a call", async (t) => {
    const { verifyTurnstile } = await load();
    const fetch = mockSiteverify(answer(good));
    await expect(verifyTurnstile(t, "leads", IP)).rejects.toMatchObject({
      code: "bot_check_failed",
    });
    expect(fetch).not.toHaveBeenCalled();
    await verifyTurnstile("a".repeat(2048), "leads", IP);
  });

  test.each<[string, Answer, number]>([
    ["is unreachable", () => Promise.reject(new TypeError("fetch failed")), 2],
    ["answers 500", answer(good, 500), 2],
    ["answers HTML", () => new Response("<html>"), 2],
    ["breaks the schema", answer({ success: "true" }), 2],
    ["has an internal error", answer(failed("internal-error")), 2],
    ["rejects the secret", answer(failed("invalid-input-secret"), 400), 1],
    ["misses the secret", answer(failed("missing-input-secret"), 400), 1],
    ["mixes both kinds of error", answer(failed("invalid-input-response", "new-code")), 1],
    ["gives no reason", answer(failed()), 1],
  ])("answers 503 when siteverify %s", async (_, reply, calls) => {
    const { verifyTurnstile, problem } = await load();
    const fetch = mockSiteverify(reply);
    const error = await verifyTurnstile("visitor-token", "leads", IP).catch((e: unknown) => e);
    expect(problem(error, "id").status).toBe(503);
    expect(fetch).toHaveBeenCalledTimes(calls);
    expect(new Set(sent(fetch).map((body) => body.idempotency_key)).size).toBe(1);
    for (const secret of ["visitor-token", "real-secret", IP]) {
      expect(String(error)).not.toContain(secret);
    }
  });

  test("answers 503 when siteverify hangs", async () => {
    const { verifyTurnstile } = await load();
    const realTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => realTimeout(10));
    const fetch = vi.fn(
      (_url: string, { signal }: RequestInit) =>
        new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason))),
    );
    vi.stubGlobal("fetch", fetch);
    await expect(verifyTurnstile("token", "leads", IP)).rejects.toMatchObject({
      code: "unavailable",
    });
    expect(timeout.mock.calls).toEqual([[3000], [3000]]);
  });

  test("recovers on the second attempt with the same idempotency key", async () => {
    const { verifyTurnstile } = await load();
    const fetch = mockSiteverify(answer(failed("internal-error")), answer(good));
    await verifyTurnstile("token", "leads", IP);
    const [first, second] = sent(fetch);
    expect(second.idempotency_key).toBe(first.idempotency_key);
  });
});
