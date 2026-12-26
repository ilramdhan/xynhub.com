import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

// `regex` also catches relative paths such as ../../server/api.
const noServer = {
  regex: "^(@/|(\\.\\.?/)+)server(/|$)",
  message: "Components receive data as props. Import server code from src/app only.",
};
const restrict = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
  // no-restricted-imports ignores dynamic import(). Selector regexes cannot contain a raw "/".
  "no-restricted-syntax": [
    "error",
    ...patterns.map(({ regex, message }) => ({
      selector: `ImportExpression[source.value=/${regex.replaceAll("/", "\\u002F")}/]`,
      message,
    })),
  ],
});

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  { files: ["src/components/**/*.{ts,tsx}"], rules: restrict(noServer) },
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    ".claude/**",
    ".design/**",
    "tmp-dir/**",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
  ]),
]);
