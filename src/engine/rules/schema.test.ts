import { describe, expect, it } from "vitest";
import { kz2026 } from "./data/kz-2026";
import { RuleSchema, RuleSetSchema, type Rule, type RuleSet } from "./schema";

/** A valid rule to mutate in tests. */
const validRule: Rule = {
  id: "opv.rate",
  value: 10,
  unit: "percent",
  source: {
    act: "socialCode",
    title: "Социальный кодекс РК",
    articleNumber: "249",
    article: "ст. 249",
    url: "https://adilet.zan.kz/rus/docs/K2300000224#z249",
  },
  effective_from: "2026-01-01",
  effective_from_basis: "legal",
  effective_to: null,
  last_verified: "2026-12-02",
  confidence: "verified",
};

const ruleSetWith = (rules: Rule[]): RuleSet => ({ ...kz2026, rules });
const rejects = (rule: unknown) => RuleSchema.safeParse(rule).success === false;

describe("RuleSchema", () => {
  it("accepts a valid rule", () => {
    expect(RuleSchema.safeParse(validRule).success).toBe(true);
  });

  it.each([
    ["http (not https) url", { source: { ...validRule.source, url: "http://adilet.zan.kz/x" } }],
    ["unofficial host", { source: { ...validRule.source, url: "https://mybuh.kz/article" } }],
    ["not a url", { source: { ...validRule.source, url: "adilet.zan.kz" } }],
    ["missing article", { source: { ...validRule.source, article: "" } }],
    ["unknown act", { source: { ...validRule.source, act: "civilCode" } }],
    ["article number with text", { source: { ...validRule.source, articleNumber: "ст. 249" } }],
    ["empty article number", { source: { ...validRule.source, articleNumber: "" } }],
    ["impossible date", { last_verified: "2026-13-45" }],
    ["wrong date format", { effective_from: "01.01.2026" }],
    ["unknown unit", { unit: "euro" }],
    ["date that rolls over (Feb 30)", { last_verified: "2026-02-30" }],
    ["unknown confidence", { confidence: "probably" }],
    ["negative value", { value: -1 }],
    ["zero value", { value: 0 }],
    ["NaN value", { value: Number.NaN }],
    ["percent with 3 decimals", { value: 3.505 }],
    ["percent above 100", { value: 120 }],
    ["fractional tenge", { unit: "tenge", value: 4325.5 }],
    ["effective_to before effective_from", { effective_to: "2025-12-31" }],
    ["unverified without a note", { confidence: "needs_accountant" }],
    ["rule_set_start without a note", { effective_from_basis: "rule_set_start" }],
    ["malformed id (no dot)", { id: "opv" }],
    ["malformed id (uppercase start)", { id: "Opv.rate" }],
  ])("rejects %s", (_name, patch) => {
    expect(rejects({ ...validRule, ...patch })).toBe(true);
  });

  it("accepts a fractional multiple (0.6 МРП) and a 2-decimal percent (1.25)", () => {
    expect(RuleSchema.safeParse({ ...validRule, unit: "mrp_multiple", value: 0.6 }).success).toBe(
      true,
    );
    expect(RuleSchema.safeParse({ ...validRule, value: 1.25 }).success).toBe(true);
  });

  it.each([
    ["МРП multiple with 3 decimals", { unit: "mrp_multiple", value: 0.123 }],
    ["МЗП multiple with 3 decimals", { unit: "mzp_multiple", value: 1.405 }],
  ])("rejects %s (resolve.ts needs exact hundredths)", (_name, patch) => {
    expect(rejects({ ...validRule, ...patch })).toBe(true);
  });

  it("accepts a non-verified rule that has a note", () => {
    const rule = { ...validRule, confidence: "needs_accountant", note: "Wording is ambiguous." };
    expect(RuleSchema.safeParse(rule).success).toBe(true);
  });
});

describe("RuleSetSchema", () => {
  it("accepts the real kz-2026 data", () => {
    const result = RuleSetSchema.safeParse(kz2026);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("rejects duplicate rule ids", () => {
    const [first] = kz2026.rules;
    expect(RuleSetSchema.safeParse(ruleSetWith([...kz2026.rules, first as Rule])).success).toBe(
      false,
    );
  });

  it("rejects an id that is a dotted prefix of another id (message keys would collide)", () => {
    const parent = { ...validRule, id: "opv.rate" };
    const child = { ...validRule, id: "opv.rate.reduced" };
    expect(RuleSetSchema.safeParse(ruleSetWith([parent, child])).success).toBe(false);
  });

  it("rejects a rule that starts after the rule set's year", () => {
    const late = { ...validRule, effective_from: "2027-01-01" };
    expect(RuleSetSchema.safeParse(ruleSetWith([late])).success).toBe(false);
  });

  it("rejects a rule that ended before the rule set's year", () => {
    const old = { ...validRule, effective_from: "2024-01-01", effective_to: "2025-12-31" };
    expect(RuleSetSchema.safeParse(ruleSetWith([old])).success).toBe(false);
  });

  it("requires rule_set_start to equal January 1 of the year", () => {
    const wrong = {
      ...validRule,
      effective_from: "2026-03-01",
      effective_from_basis: "rule_set_start" as const,
      note: "No start date in the article.",
    };
    expect(RuleSetSchema.safeParse(ruleSetWith([wrong])).success).toBe(false);
  });

  it("rejects duplicate assumption ids", () => {
    const [first] = kz2026.assumptions;
    const dup = {
      ...kz2026,
      assumptions: [...kz2026.assumptions, first as RuleSet["assumptions"][number]],
    };
    expect(RuleSetSchema.safeParse(dup).success).toBe(false);
  });

  it("rejects an assumption marked verified", () => {
    const bad = { ...kz2026, assumptions: [{ id: "a.b", confidence: "verified", note: "x" }] };
    expect(RuleSetSchema.safeParse(bad).success).toBe(false);
  });
});
