import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Architecture rule: tool modules are independent (CLAUDE.md). A module may use the engine, the
 * profile, shared components, i18n and lib, plus the two shared files at the modules root
 * (types.ts). It must NOT import another module, the registry, or the app routes.
 *
 * This test resolves every import to a real path, so it also catches relative imports such as
 * "../other/thing" that a simple pattern rule would miss.
 */

const SRC = path.resolve(__dirname, "..");
const MODULES_DIR = path.join(SRC, "modules");

/** Import specifiers in a source text: static imports, re-exports and dynamic import(). */
export function importSpecifiers(source: string): string[] {
  const found: string[] = [];
  const pattern =
    /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of source.matchAll(pattern)) {
    const specifier = match[1] ?? match[2] ?? match[3];
    if (specifier !== undefined) found.push(specifier);
  }
  return found;
}

/** Resolves a specifier to an absolute path inside src, or null for packages (react, zod...). */
function resolveInternal(specifier: string, fromFile: string): string | null {
  if (specifier.startsWith("@/")) return path.join(SRC, specifier.slice(2));
  if (specifier.startsWith(".")) return path.resolve(path.dirname(fromFile), specifier);
  return null;
}

/**
 * Problems with the imports of one file that belongs to module `moduleName`.
 * `file` is an absolute path; `source` is its text.
 */
export function findViolations(moduleName: string, file: string, source: string): string[] {
  const ownFolder = path.join(MODULES_DIR, moduleName);
  const sharedTypes = path.join(MODULES_DIR, "types");
  const problems: string[] = [];

  for (const specifier of importSpecifiers(source)) {
    const target = resolveInternal(specifier, file);
    if (target === null) continue;

    const inside = (folder: string) => target === folder || target.startsWith(folder + path.sep);

    if (inside(ownFolder) || target === sharedTypes) continue;
    if (inside(MODULES_DIR)) {
      problems.push(`${specifier}: a module may not import other modules or the registry`);
    } else if (inside(path.join(SRC, "app"))) {
      problems.push(`${specifier}: a module may not import app routes`);
    }
  }
  return problems;
}

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return filesIn(full);
    return /\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts") ? [full] : [];
  });
}

const moduleFolders = readdirSync(MODULES_DIR).filter((name) =>
  statSync(path.join(MODULES_DIR, name)).isDirectory(),
);

describe("the violation detector itself (so a passing scan means something)", () => {
  const file = path.join(MODULES_DIR, "salary", "Thing.tsx");

  it.each<[string, string, number]>([
    ["another module via alias", `import { x } from "@/modules/mortgage/calc";`, 1],
    ["another module via relative path", `import { x } from "../mortgage/calc";`, 1],
    ["the registry", `import { getModule } from "../registry";`, 1],
    ["a dynamic import of another module", `const m = await import("@/modules/mortgage");`, 1],
    ["a re-export from another module", `export { x } from "../mortgage/calc";`, 1],
    ["an app route", `import page from "@/app/[locale]/page";`, 1],
    ["a side-effect import of another module", `import "../mortgage/style";`, 1],
    ["its own files", `import { x } from "./helper"; import { y } from "@/modules/salary/y";`, 0],
    ["the shared types", `import type { ToolModule } from "../types";`, 0],
    [
      "engine, profile, components, i18n, lib",
      `import a from "@/engine"; import b from "@/profile/useProfile"; import c from "@/components/Field"; import d from "@/i18n/routing"; import e from "@/lib/site";`,
      0,
    ],
    ["packages", `import { useTranslations } from "next-intl"; import fs from "node:fs";`, 0],
  ])("%s -> %d violation(s)", (_name, source, expected) => {
    expect(findViolations("salary", file, source)).toHaveLength(expected);
  });
});

describe("module isolation across the real code base", () => {
  it("finds at least one module to check", () => {
    expect(moduleFolders.length).toBeGreaterThan(0);
  });

  it.each(moduleFolders)("module %s imports only what it is allowed to", (moduleName) => {
    const violations = filesIn(path.join(MODULES_DIR, moduleName)).flatMap((file) =>
      findViolations(moduleName, file, readFileSync(file, "utf8")).map(
        (problem) => `${path.relative(SRC, file)}: ${problem}`,
      ),
    );
    expect(violations).toEqual([]);
  });
});
