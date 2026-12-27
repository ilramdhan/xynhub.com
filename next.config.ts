import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";
// Fails the build when the environment is invalid.
import { env } from "./src/config/env";

// docs/SECURITY.md, "Header". Evaluated at build time, so SITE_URL of the build decides the
// https-only parts.
function securityHeaders(dev: boolean) {
  const https = new URL(env.SITE_URL).protocol === "https:";
  // React and Turbopack need eval in `next dev` only.
  const evalSource = dev ? " 'unsafe-eval'" : "";
  // Google's guide for Analytics without any Ads features, only when it is on.
  // https://developers.google.com/tag-platform/security/guides/csp
  const ga = (...sources: string[]) => (env.NEXT_PUBLIC_GA_ID ? ` ${sources.join(" ")}` : "");
  const tag = "https://www.googletagmanager.com";
  const collect = "https://*.google-analytics.com";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${evalSource} https://challenges.cloudflare.com${ga(tag)}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${ga(tag, collect)}`,
    "font-src 'self'",
    `connect-src 'self'${ga(tag, collect, "https://*.google.com")}`,
    "frame-src https://challenges.cloudflare.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  return Object.entries({
    "Content-Security-Policy": csp,
    ...(https && { "Strict-Transport-Security": "max-age=63072000" }),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  }).map(([key, value]) => ({ key, value }));
}

const withNextIntl = createNextIntlPlugin();

export default function config(phase: string) {
  const nextConfig: NextConfig = {
    output: "standalone",
    poweredByHeader: false,
    reactStrictMode: true,
    // The container file system is read-only. Each replica keeps its ISR cache in memory.
    experimental: { isrFlushToDisk: false },
    headers: async () => [
      { source: "/:path*", headers: securityHeaders(phase === PHASE_DEVELOPMENT_SERVER) },
    ],
  };
  return withNextIntl(nextConfig);
}
