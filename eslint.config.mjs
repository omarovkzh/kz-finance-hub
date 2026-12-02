import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Architecture rule: the calculation engine is pure TypeScript. It must never import UI,
  // framework, profile, module or i18n code, so it stays unit-testable and reusable.
  {
    files: ["src/engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*"],
              message: "src/engine must stay pure: no React or Next.js imports.",
            },
            {
              group: ["next-intl", "next-intl/*"],
              message:
                "src/engine must stay pure: strings live in message files, not in the engine.",
            },
            {
              group: [
                "@/app/*",
                "@/components/*",
                "@/modules/*",
                "@/profile/*",
                "@/i18n/*",
                "@/lib/*",
                "**/app/**",
                "**/components/**",
                "**/modules/**",
                "**/profile/**",
                "**/i18n/**",
              ],
              message: "src/engine must not depend on UI, modules, profile or i18n code.",
            },
          ],
        },
      ],
    },
  },
  // Must stay last: turns off stylistic rules that would fight Prettier.
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "coverage/**", "next-env.d.ts"]),
]);

export default eslintConfig;
