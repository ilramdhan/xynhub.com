import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
// Fails the build when the environment is invalid.
import "./src/config/env";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
};

export default createNextIntlPlugin()(nextConfig);
