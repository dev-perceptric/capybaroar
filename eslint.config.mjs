import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The iPhone app: pictures and fonts load with require(), and its images use accessibilityLabel.
  { files: ["apps/mobile/**"], rules: { "@typescript-eslint/no-require-imports": "off", "jsx-a11y/alt-text": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Agent skills and their scripts are tooling, not app code.
    ".claude/**",
    "apps/mobile/dist/**",
    "apps/mobile/.expo/**",
    // Line figures from the hairline package, kept as they came.
    "src/vendor/**",
  ]),
]);

export default eslintConfig;
