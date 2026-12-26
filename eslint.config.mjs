import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

// `regex` also catches relative paths such as ../../server/api.
const noServer = {
  regex: "^(@/|(\\.\\.?/)+)server(/|$)",
  message: "Components receive data as props. Import server code from src/app only.",
};
const noThree = {
  regex: "^(three|@react-three/[^/]+)(/|$)",
  message: "three is only allowed in src/components/synapse.",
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
  // Later blocks replace the rule for the files they match, they do not merge.
  { files: ["src/**/*.{ts,tsx}"], rules: restrict(noThree) },
  { files: ["src/components/**/*.{ts,tsx}"], rules: restrict(noThree, noServer) },
  { files: ["src/components/synapse/**/*.{ts,tsx}"], rules: restrict(noServer) },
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
