import { describe, expect, it } from "vitest";
import { kz2026 } from "./data/kz-2026";
import type { RuleId } from "./ids";
import { resolveRateBasisPoints, resolveTenge } from "./resolve";
import type { RuleSet } from "./schema";

/** Copy of the 2026 set with one rule's value/unit replaced. */
function withRule(id: RuleId, patch: { value?: number; unit?: RuleSet["rules"][number]["unit"] }) {
  return { ...kz2026, rules: kz2026.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) };
}

describe("resolveTenge: multiples become tenge from the same year's МРП/МЗП", () => {
  it.each<[RuleId, number, string]>([
    ["mrp.value", 4_325, "stated directly in the budget law"],
    ["mzp.value", 85_000, "stated directly in the budget law"],
    ["ipn.deduction.base.monthly", 129_750, "30 x 4 325"],
    ["ipn.deduction.base.annualCap", 1_557_000, "360 x 4 325 (KGD's own page says 1 557 000)"],
    ["ipn.threshold.annual", 36_762_500, "8 500 x 4 325"],
    ["socialTax.minBase", 60_550, "14 x 4 325"],
    ["opv.cap", 4_250_000, "50 x 85 000"],
    ["opvr.min", 85_000, "1 x 85 000"],
    ["opvr.cap", 4_250_000, "50 x 85 000"],
    ["so.min", 85_000, "1 x 85 000"],
    ["so.cap", 595_000, "7 x 85 000"],
    ["vosms.cap", 1_700_000, "20 x 85 000"],
    ["oosms.cap", 3_400_000, "40 x 85 000"],
  ])("%s = %d (%s)", (id, expected) => {
    expect(resolveTenge(kz2026, id)).toBe(expected);
  });

  it("rounds a fractional МРП multiple half up (0.3 x 4 325 = 1 297.5 -> 1 298)", () => {
    const set = withRule("ipn.deduction.base.monthly", { value: 0.3 });
    expect(resolveTenge(set, "ipn.deduction.base.monthly")).toBe(1_298);
  });

  it("handles a fractional МЗП multiple exactly (1.4 x 85 000 = 119 000)", () => {
    const set = withRule("opv.cap", { value: 1.4, unit: "mzp_multiple" });
    expect(resolveTenge(set, "opv.cap")).toBe(119_000);
  });

  it("refuses to turn a percent into tenge", () => {
    expect(() => resolveTenge(kz2026, "opv.rate")).toThrow(/percent/);
  });

  it("throws when the set lacks the reference value a multiple needs", () => {
    const noMzp = { ...kz2026, rules: kz2026.rules.filter((r) => r.id !== "mzp.value") };
    expect(() => resolveTenge(noMzp, "opv.cap")).toThrow(/mzp.value/);
  });
});

describe("resolveRateBasisPoints", () => {
  it.each<[RuleId, number]>([
    ["ipn.rate.base", 1_000],
    ["ipn.rate.high", 1_500],
    ["socialTax.rate", 600],
    ["opv.rate", 1_000],
    ["opvr.rate", 350],
    ["so.rate", 500],
    ["vosms.rate", 200],
    ["oosms.rate", 300],
  ])("%s = %d basis points", (id, expected) => {
    expect(resolveRateBasisPoints(kz2026, id)).toBe(expected);
  });

  it("refuses to read a non-percent rule as a rate", () => {
    expect(() => resolveRateBasisPoints(kz2026, "opv.cap")).toThrow(/mzp_multiple/);
  });
});
