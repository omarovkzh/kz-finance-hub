import { describe, expect, it } from "vitest";
import { kz2026 } from "./data/kz-2026";
import { RULE_IDS, type RuleId } from "./ids";
import { getRule, getRuleSet, listRuleSets } from "./index";
import { RuleSetSchema, type Unit } from "./schema";

/**
 * Independent record of the legal values for 2026, typed by hand from the article texts on
 * adilet.zan.kz (read 2026-12-02). It is deliberately NOT generated from the data file: if
 * someone edits a rate by accident, this table fails. When the law changes on purpose, update
 * the data file AND this table in the same commit.
 */
const LEGAL_VALUES_2026: ReadonlyArray<readonly [RuleId, number, Unit]> = [
  ["mrp.value", 4325, "tenge"], // Law 239-VIII, ст. 7
  ["mzp.value", 85000, "tenge"], // Law 239-VIII, ст. 7
  ["ipn.rate.base", 10, "percent"], // Tax Code ст. 363
  ["ipn.rate.high", 15, "percent"], // Tax Code ст. 363
  ["ipn.threshold.annual", 8500, "mrp_multiple"], // Tax Code ст. 363
  ["ipn.deduction.base.monthly", 30, "mrp_multiple"], // Tax Code ст. 403
  ["ipn.deduction.base.annualCap", 360, "mrp_multiple"], // Tax Code ст. 403
  ["socialTax.rate", 6, "percent"], // Tax Code ст. 557
  ["socialTax.minBase", 14, "mrp_multiple"], // Tax Code ст. 556 п. 3
  ["opv.rate", 10, "percent"], // Social Code ст. 249
  ["opv.cap", 50, "mzp_multiple"], // Social Code ст. 249
  ["opvr.rate", 3.5, "percent"], // Social Code ст. 251
  ["opvr.min", 1, "mzp_multiple"], // Social Code ст. 251
  ["opvr.cap", 50, "mzp_multiple"], // Social Code ст. 251
  ["so.rate", 5, "percent"], // Social Code ст. 244
  ["so.min", 1, "mzp_multiple"], // Social Code ст. 245
  ["so.cap", 7, "mzp_multiple"], // Social Code ст. 245
  ["vosms.rate", 2, "percent"], // Law 405-V ст. 28
  ["vosms.cap", 20, "mzp_multiple"], // Law 405-V ст. 28
  ["oosms.rate", 3, "percent"], // Law 405-V ст. 27
  ["oosms.cap", 40, "mzp_multiple"], // Law 405-V ст. 27
];

describe("kz-2026 rule data", () => {
  it("passes the schema", () => {
    expect(RuleSetSchema.safeParse(kz2026).error?.issues ?? []).toEqual([]);
  });

  it("contains exactly the rule ids the engine knows about", () => {
    expect(kz2026.rules.map((r) => r.id).sort()).toEqual([...RULE_IDS].sort());
  });

  it.each(LEGAL_VALUES_2026)("%s = %d (%s) matches the law", (id, value, unit) => {
    const rule = getRule(kz2026, id);
    expect(rule.value).toBe(value);
    expect(rule.unit).toBe(unit);
  });

  it("covers every rule id in the legal-values table", () => {
    expect(LEGAL_VALUES_2026.map(([id]) => id).sort()).toEqual([...RULE_IDS].sort());
  });

  it("never claims a verification date in the future", () => {
    const today = new Date().toISOString().slice(0, 10);
    for (const rule of kz2026.rules) {
      expect(rule.last_verified <= today, `${rule.id} last_verified ${rule.last_verified}`).toBe(
        true,
      );
    }
  });

  it("links every rule to an article anchor, not just a document root", () => {
    for (const rule of kz2026.rules) {
      expect(new URL(rule.source.url).hash, rule.id).toMatch(/^#z\d+/);
    }
  });

  it("keeps articleNumber and the deep-link anchor in agreement (one cannot drift from the other)", () => {
    for (const rule of kz2026.rules) {
      expect(new URL(rule.source.url).hash, rule.id).toBe(`#z${rule.source.articleNumber}`);
    }
  });

  it("flags every uncertainty explicitly", () => {
    expect(kz2026.assumptions.length).toBeGreaterThan(0);
    for (const a of kz2026.assumptions) expect(a.confidence).not.toBe("verified");
  });
});

describe("rule set lookup", () => {
  it("finds 2026 and not years without verified data", () => {
    expect(getRuleSet(2026)).toBe(kz2026);
    expect(getRuleSet(2027)).toBeUndefined();
    expect(getRuleSet(2025)).toBeUndefined();
  });

  it("has unique rule set years", () => {
    const years = listRuleSets().map((s) => s.year);
    expect(new Set(years).size).toBe(years.length);
  });

  it("throws for an id missing from a set instead of returning undefined", () => {
    const empty = { ...kz2026, rules: [] };
    expect(() => getRule(empty, "opv.rate")).toThrow(/opv.rate/);
  });
});
