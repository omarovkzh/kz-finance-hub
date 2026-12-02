import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The design tokens live in src/app/globals.css (one source of truth). This test reads that file
 * and enforces the accessibility promise: every text/background pair meets WCAG 2.2 AA in BOTH
 * light and dark mode, so a palette tweak cannot silently make the app harder to read.
 *
 * WCAG AA: 4.5:1 for normal text, 3:1 for non-text UI parts (input borders, focus ring).
 */

const SRC = path.resolve(__dirname, "..");
const css = readFileSync(path.join(SRC, "app", "globals.css"), "utf8");

const REQUIRED_TOKENS = [
  "background",
  "surface",
  "foreground",
  "muted",
  "border",
  "border-strong",
  "accent",
  "accent-foreground",
  "accent-soft",
  "highlight",
  "highlight-foreground",
  "link",
  "error",
  "focus",
  "warning-bg",
  "warning-foreground",
  "bar-net",
  "bar-pension",
  "bar-health",
  "bar-tax",
  "band",
  "band-foreground",
  "band-muted",
] as const;

type Tokens = Record<string, string>;

/** Reads `--ds-name: #hex;` declarations out of a CSS block. */
function readTokens(block: string): Tokens {
  const tokens: Tokens = {};
  for (const match of block.matchAll(/--ds-([\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[match[1] ?? ""] = (match[2] ?? "").trim().toLowerCase();
  }
  return tokens;
}

const darkBlock = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(css);
const lightBlock = /:root\s*\{([^}]*)\}/.exec(css);

const modes: Record<"light" | "dark", Tokens> = {
  light: readTokens(lightBlock?.[1] ?? ""),
  dark: readTokens(darkBlock?.[1] ?? ""),
};

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe("contrastRatio (the checker itself)", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // Well-known reference: #767676 on white is the lightest grey that still passes AA (4.54:1).
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#0f766e", "#fafaf7")).toBeCloseTo(
      contrastRatio("#fafaf7", "#0f766e"),
      10,
    );
  });
});

describe.each(["light", "dark"] as const)("%s palette", (mode) => {
  const t = modes[mode];

  it("defines every required token as a 6-digit hex colour", () => {
    expect(Object.keys(t).sort()).toEqual([...REQUIRED_TOKENS].sort());
    for (const [name, value] of Object.entries(t)) {
      expect(value, name).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  // [description, foreground token, background token, minimum ratio]
  const text = 4.5;
  const ui = 3;
  it.each<[string, string, string, number]>([
    ["body text on the page", "foreground", "background", text],
    ["body text on the pay slip and cards", "foreground", "surface", text],
    ["secondary text on the page", "muted", "background", text],
    ["secondary text on the pay slip and cards", "muted", "surface", text],
    ["links on the page", "link", "background", text],
    ["links on the pay slip and cards", "link", "surface", text],
    ["links on hover backgrounds", "link", "accent-soft", text],
    ["text on primary buttons", "accent-foreground", "accent", text],
    ["text on the gold take-home band", "highlight-foreground", "highlight", text],
    ["error text on the page", "error", "background", text],
    ["error text on cards", "error", "surface", text],
    ["body text on hover backgrounds", "foreground", "accent-soft", text],
    ["text in warning notices", "warning-foreground", "warning-bg", text],
    ["input borders against the page (non-text)", "border-strong", "background", ui],
    ["input borders against cards (non-text)", "border-strong", "surface", ui],
    ["focus ring against the page (non-text)", "focus", "background", ui],
    ["focus ring against cards (non-text)", "focus", "surface", ui],
    ["primary button edge against the page (non-text)", "accent", "background", ui],
    ["text on the dark facts band", "band-foreground", "band", text],
    ["secondary text on the dark facts band", "band-muted", "band", text],
    ["gold headings on the dark facts band", "highlight", "band", text],
    ["bar segment: take-home (non-text)", "bar-net", "surface", ui],
    ["bar segment: pension (non-text)", "bar-pension", "surface", ui],
    ["bar segment: health insurance (non-text)", "bar-health", "surface", ui],
    ["bar segment: income tax (non-text)", "bar-tax", "surface", ui],
  ])("%s meets WCAG AA", (_name, foreground, background, minimum) => {
    const ratio = contrastRatio(t[foreground] ?? "#000000", t[background] ?? "#000000");
    expect(ratio, `${foreground} on ${background}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(
      minimum,
    );
  });
});

describe("global styles", () => {
  it("tells the browser both colour schemes are supported (native controls follow dark mode)", () => {
    expect(css).toMatch(/color-scheme:\s*light dark/);
  });

  it("draws the focus ring with the focus token, not an arbitrary colour", () => {
    const focusRule = /:focus-visible\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(focusRule).toContain("var(--ds-focus)");
  });

  it("respects reduced-motion preferences", () => {
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });
});

describe("components use the tokens", () => {
  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) return sourceFiles(full);
      return name.endsWith(".tsx") ? [full] : [];
    });
  }
  const files = sourceFiles(SRC).map((file) => ({
    name: path.relative(SRC, file),
    text: readFileSync(file, "utf8"),
  }));

  it("finds components to check", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it("does not fake secondary text with opacity (its contrast would be unchecked); use text-muted", () => {
    const offenders = files.filter((f) => /(?<!disabled:)(?<![\w-])opacity-\d+/.test(f.text));
    expect(offenders.map((f) => f.name)).toEqual([]);
  });

  it("does not use Tailwind's built-in palette colours; use the design tokens", () => {
    const palette =
      /\b(?:text|bg|border|ring|fill|stroke|accent|outline|divide)-(?:red|green|blue|zinc|gray|slate|neutral|stone|amber|yellow|orange|teal|emerald|sky|indigo|violet|purple|pink|rose)-\d{2,3}\b/;
    const offenders = files.filter((f) => palette.test(f.text));
    expect(offenders.map((f) => f.name)).toEqual([]);
  });

  it("does not use currentColor-opacity borders (unchecked contrast); use border-border tokens", () => {
    const offenders = files.filter((f) => /border-current\//.test(f.text));
    expect(offenders.map((f) => f.name)).toEqual([]);
  });
});
