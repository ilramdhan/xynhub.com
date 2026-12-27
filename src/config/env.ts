import { z } from "zod";

// next.config.ts imports this file by relative path, so no `server-only` and no `@/` alias here.

// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const TURNSTILE_TEST_SECRET = /^[123]x0+AA$/;

// Without `abort` the refinements below would run on an invalid URL and throw an error that holds it.
const httpUrl = z.url({ protocol: /^https?$/, abort: true });

const schema = z
  .object({
    APP_ENV: z.enum(["local", "test", "preview", "production"]),
    SITE_URL: httpUrl.refine((value) => new URL(value).origin === value, {
      message: "Must be an origin without a path or trailing slash",
    }),
    API_BASE_URL: httpUrl
      .refine(
        (value) => {
          const { username, password } = new URL(value);
          // URL.search and URL.hash are empty for a bare trailing "?" or "#".
          return !(username || password || /[?#]/.test(value));
        },
        { message: "Must not contain credentials, a query or a fragment" },
      )
      .transform((value) => value.replace(/\/+$/, ""))
      .optional(),
    // An invalid header value would make fetch throw an error that quotes the token.
    API_TOKEN: z
      .string()
      .regex(/^[\x21-\x7e]+$/, { message: "Must be printable ASCII without spaces" })
      .optional(),
    ALLOW_MOCK_WRITES: z
      .enum(["true", "false"])
      .optional()
      .transform((value) => value === "true"),
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string(),
    TURNSTILE_SECRET_KEY: z.string(),
    UPSTASH_REDIS_REST_URL: httpUrl.optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
    CLIENT_IP_SOURCE: z.enum(["vercel", "cloudflare", "none"]),
    NEXT_PUBLIC_GA_ID: z
      .string()
      .regex(/^G-[A-Z0-9]+$/, { message: "Must be a GA4 measurement ID, G-XXXXXXXXXX" })
      .optional(),
    VERCEL_ENV: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    const reject = (name: keyof typeof env, message: string) =>
      ctx.addIssue({ code: "custom", path: [name], message });

    if (env.API_BASE_URL && !env.API_TOKEN) {
      reject("API_TOKEN", "Required when API_BASE_URL is set");
    }
    if (!env.UPSTASH_REDIS_REST_URL !== !env.UPSTASH_REDIS_REST_TOKEN) {
      reject("UPSTASH_REDIS_REST_URL", "Set together with UPSTASH_REDIS_REST_TOKEN");
    }
    if (env.APP_ENV === "production") {
      // next.config.ts leaves out HSTS on http.
      if (!env.SITE_URL.startsWith("https:")) reject("SITE_URL", "Must be https in production");
      if (env.ALLOW_MOCK_WRITES) reject("ALLOW_MOCK_WRITES", "Not allowed in production");
      if (TURNSTILE_TEST_SECRET.test(env.TURNSTILE_SECRET_KEY)) {
        reject("TURNSTILE_SECRET_KEY", "Test secrets are not allowed in production");
      }
      if (env.CLIENT_IP_SOURCE === "none") {
        reject("CLIENT_IP_SOURCE", "Not allowed in production, all visitors would share one limit");
      }
      // Any other source is a header that a visitor can set there.
      if (env.VERCEL_ENV === "production" && env.CLIENT_IP_SOURCE !== "vercel") {
        reject("CLIENT_IP_SOURCE", "Must be vercel when VERCEL_ENV is production");
      }
      // Serverless instances do not share memory, so the in-memory limit would not hold there.
      if (env.CLIENT_IP_SOURCE === "vercel" && !env.UPSTASH_REDIS_REST_URL) {
        reject("UPSTASH_REDIS_REST_URL", "Required in production on Vercel");
      }
    } else if (env.VERCEL_ENV === "production") {
      reject("APP_ENV", "Must be production when VERCEL_ENV is production");
    }
  });

/** Errors name the variables, never their values. */
export function parseEnv(source: Record<string, string | undefined>) {
  const result = schema.safeParse(
    Object.fromEntries(Object.entries(source).filter(([, value]) => value !== "")),
  );
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`);
  throw new Error(`Invalid environment variables\n${lines.join("\n")}`);
}

export const env = parseEnv(process.env);
