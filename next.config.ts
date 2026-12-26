import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
// Fails the build when the environment is invalid.
import "./src/config/env";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // The container file system is read-only. Each replica keeps its ISR cache in memory.
  experimental: { isrFlushToDisk: false },
};

export default createNextIntlPlugin()(nextConfig);
