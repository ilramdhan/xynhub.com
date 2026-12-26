import { afterEach, expect, test, vi } from "vitest";
import { messageKey, newKey, normalize, post, toValues, whatsappLink } from "./send";

afterEach(() => vi.unstubAllGlobals());

test("values are trimmed, empty ones left out and consent becomes true", () => {
  const data = new FormData();
  for (const [name, value] of Object.entries({
    name: "  Budi ",
    company: "   ",
    phone: "+62 (812) 3456-78.90",
    budget: "",
    website: "",
    consent: "on",
  })) {
    data.set(name, value);
  }
  expect(toValues(data)).toEqual({ name: "Budi", phone: "+6281234567890", consent: true });
  expect(normalize("consent", "")).toBeUndefined();
});

test("problems map to a message, unseen fields to none", () => {
  expect(messageKey("name", "too_small", true)).toBe("name.required");
  expect(messageKey("message", "too_big", false)).toBe("message.tooLong");
  expect(messageKey("email", "invalid_format", false)).toBe("email.invalid");
  for (const field of ["turnstileToken", "Idempotency-Key", "locale", ""]) {
    expect(messageKey(field, "custom", false)).toBeUndefined();
  }
});

test("a key is a UUID, also without randomUUID", () => {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  expect(newKey()).toMatch(uuid);
  const real = crypto;
  vi.stubGlobal("crypto", { getRandomValues: real.getRandomValues.bind(real) });
  expect(newKey()).toMatch(uuid);
});

test("the WhatsApp link stays short and never splits a character", () => {
  const link = whatsappLink("https://wa.me/1", `Halo & \ud800${"😀".repeat(1000)}`);
  const text = link.split("?text=")[1]!;
  expect(text.length).toBeLessThanOrEqual(1500);
  expect(decodeURIComponent(text).startsWith("Halo & 😀")).toBe(true);
});

const answer = (status: number, body: string, headers?: Record<string, string>) => {
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("fetch", async () => new Response(body, { status, headers }));
  return post("/api/leads", {}, "key");
};

test.each([
  [429, "90", 2],
  [429, "1", 1],
  [429, "", 1],
  [429, "soon", 1],
])("%i with Retry-After %j means %i minutes", async (status, after, minutes) => {
  expect(await answer(status, "", { "Retry-After": after })).toMatchObject({
    code: "rate_limited",
    minutes,
  });
});

test("an answer that is not a problem does not throw", async () => {
  expect(await answer(503, "<html>")).toMatchObject({ code: "unavailable", errors: [] });
  expect(await answer(500, "null")).toMatchObject({ code: "internal_error" });
  expect(await answer(200, "<html>")).toEqual({ status: "connection" });
  expect(await answer(201, "{}")).toEqual({ status: "connection" });
  expect(await answer(201, '{"data":{"id":"x"}}')).toEqual({ status: "sent" });
});

test("a failed request is offline or a lost connection", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("failed");
  });
  vi.stubGlobal("navigator", { onLine: false });
  expect(await post("/api/leads", {}, "key")).toEqual({ status: "offline" });
  vi.stubGlobal("navigator", { onLine: true });
  expect(await post("/api/leads", {}, "key")).toEqual({ status: "connection" });
});
