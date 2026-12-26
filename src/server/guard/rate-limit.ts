import "server-only";
import { createHmac } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "@/config/env";
import { ipBucket } from "./client-ip";
import { GuardError } from "./problem";

const MAX_REQUESTS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_MEMORY_KEYS = 10_000;

const upstash =
  env.UPSTASH_REDIS_REST_URL &&
  new Ratelimit({
    redis: new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
      // The memory limiter is the retry.
      retry: false,
      // The limiter's timeout stops waiting but leaves the request open. This closes it.
      signal: () => AbortSignal.timeout(1500),
    }),
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, `${WINDOW_MS} ms`),
    timeout: 1000,
    // The default cache is a Map that never shrinks.
    ephemeralCache: false,
  });

// Times of the accepted requests per key, least recently used first.
// ponytail: per process, so N replicas allow N times the limit. D-27 covers when Upstash is required.
const memory = new Map<string, number[]>();

/** Returns when the next request is allowed, or null if this one is. */
function limitInMemory(key: string): number | null {
  const now = Date.now();
  const times = (memory.get(key) ?? []).filter((time) => time > now - WINDOW_MS);
  const [oldest] = times;
  const reset = oldest !== undefined && times.length >= MAX_REQUESTS ? oldest + WINDOW_MS : null;
  if (reset === null) times.push(now);
  memory.delete(key);
  memory.set(key, times);
  if (memory.size > MAX_MEMORY_KEYS) memory.delete(memory.keys().next().value!);
  return reset;
}

async function limitInUpstash(limiter: Ratelimit, key: string): Promise<number | null> {
  let failure: string;
  try {
    const { success, reset, reason } = await limiter.limit(key);
    // The library lets the request through when Redis is slow.
    if (reason !== "timeout") return success ? null : reset;
    failure = "timeout";
  } catch (error) {
    // Only the name: the message of an UpstashError holds the whole command, including the key.
    failure = error instanceof Error ? error.name : "unknown error";
  }
  console.warn(`Rate limiter: Upstash failed (${failure}), using memory`);
  return limitInMemory(key);
}

/** Allows 5 requests per 10 minutes per visitor and endpoint. Pass the result of `getClientIp`. */
export async function limit(endpoint: "leads" | "waitlist", ip: string | null) {
  const hash = createHmac("sha256", env.TURNSTILE_SECRET_KEY).update(ipBucket(ip));
  const key = `${endpoint}:${hash.digest("base64url")}`;
  const reset = upstash ? await limitInUpstash(upstash, key) : limitInMemory(key);
  if (reset !== null) {
    const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
    throw new GuardError("rate_limited", { retryAfter });
  }
}
