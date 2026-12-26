import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "docs/api/openapi.yaml",
  output: { path: "src/server/api/generated", postProcess: ["prettier"] },
  // RFC 3339 allows offsets, zod rejects them by default.
  plugins: ["@hey-api/typescript", { name: "zod", dates: { offset: true } }],
});
