// The parts of sending a form that need neither React nor Zod.

/** The browser gives up after this. The server itself can need about 26 seconds: 10 to read a slow
 *  body, 6 for two Turnstile attempts and 10 for two backend writes, see docs/ARCHITECTURE.md. */
const TIMEOUT_MS = 30_000;
const MAX_WHATSAPP_TEXT = 1500;

const CODES = [
  "validation_failed",
  "unauthorized",
  "not_found",
  "idempotency_conflict",
  "payload_too_large",
  "rate_limited",
  "internal_error",
  "unavailable",
  "bot_check_failed",
  "origin_not_allowed",
  "unsupported_media_type",
] as const;

type Code = (typeof CODES)[number];
type MessageKey =
  | `${"name" | "message"}.${"required" | "tooShort" | "tooLong"}`
  | `email.${"required" | "tooLong" | "invalid"}`
  | "company.tooLong"
  | "phone.invalid"
  | `${"service" | "consent"}.required`
  | "waitlist.product.required";

/** One field as it is checked and sent. `undefined` means leave it out. */
export function normalize(field: string, raw: string): string | true | undefined {
  if (field === "consent") return raw === "on" || undefined;
  const value = field === "phone" ? raw.replace(/[\s().-]/g, "") : raw.trim();
  return value || undefined;
}

export function toValues(data: FormData): Record<string, string | true> {
  const values: Record<string, string | true> = {};
  for (const [field, raw] of data) {
    const value = typeof raw === "string" ? normalize(field, raw) : undefined;
    if (value !== undefined) values[field] = value;
  }
  return values;
}

/**
 * Which message under `forms` explains a problem with a field. `code` is a Zod issue code, from the
 * browser or from a 422. Undefined for a field the visitor cannot see.
 */
export function messageKey(field: string, code: string, empty: boolean): MessageKey | undefined {
  const size = code === "too_big" ? "tooLong" : "tooShort";
  switch (field) {
    case "name":
    case "message":
      return `${field}.${empty ? "required" : size}`;
    case "email":
      return `email.${empty ? "required" : code === "too_big" ? "tooLong" : "invalid"}`;
    case "company":
      return "company.tooLong";
    case "phone":
      return "phone.invalid";
    case "service":
    case "consent":
      return `${field}.required`;
    case "product":
      return "waitlist.product.required";
  }
}

/** `crypto.randomUUID` is missing on plain http, `getRandomValues` is not. */
export function newKey(): string {
  return (
    crypto.randomUUID?.() ??
    "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (digit) =>
      (
        Number(digit) ^
        (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(digit) / 4)))
      ).toString(16),
    )
  );
}

/** Cuts the text so that the encoded link stays short enough for every phone and browser. */
export function whatsappLink(href: string, text: string): string {
  // A lone surrogate would make encodeURIComponent throw.
  let encoded = "";
  for (const character of text.replace(/\p{Cs}/gu, "")) {
    const next = encodeURIComponent(character);
    if (encoded.length + next.length > MAX_WHATSAPP_TEXT) break;
    encoded += next;
  }
  return `${href}?text=${encoded}`;
}

export type SendResult =
  | { status: "sent" }
  | { status: "offline" | "connection" }
  | {
      status: "refused";
      code: Code;
      minutes: number;
      errors: { field: string; code: string }[];
    };

export async function post(url: string, body: object, key: string): Promise<SendResult> {
  const lost = (): SendResult => ({
    status: navigator.onLine === false ? "offline" : "connection",
  });
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return lost();
  }
  // A proxy or a captive portal can answer with anything.
  const json = await response.json().catch(() => null);
  if (response.status === 201 && json?.data?.id) return { status: "sent" };
  if (response.ok) return lost();

  const { status } = response;
  const known = CODES.find((code) => code === json?.code);
  const code =
    known ??
    (status === 429
      ? "rate_limited"
      : status === 413
        ? "payload_too_large"
        : status >= 502 && status <= 504
          ? "unavailable"
          : "internal_error");
  const errors = Array.isArray(json?.errors) ? json.errors.filter(Boolean) : [];
  const minutes = Math.max(1, Math.ceil(Number(response.headers.get("Retry-After")) / 60) || 1);
  return { status: "refused", code, minutes, errors };
}
