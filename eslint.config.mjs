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
  // "No hardcoded rates": payroll calculation code may not contain numeric literals other than
  // 0 and 1. Every rate, cap and threshold comes from the rules data via PayrollParams.
  {
    files: ["src/engine/payroll/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-magic-numbers": ["error", { ignore: [0, 1], ignoreDefaultValues: true }],
    },
  },
  // Tool modules are independent: a module may not import the registry, another module or app
  // routes. Inside its own folder it uses relative imports. (modules/architecture.test.ts also
  // resolves every import to a real path, which catches relative imports into other modules.)
  {
    files: ["src/modules/*/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/**", "@/app/**"],
              message:
                "Modules are independent: no registry, no other modules, no app routes. Use relative imports inside the module and ../types for the contract.",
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
