import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // Dashboards show small previews of files the person just uploaded.
  { files: ["src/components/dash/**", "src/components/site/logo.tsx"], rules: { "@next/next/no-img-element": "off" } },
]);

export default eslintConfig;
