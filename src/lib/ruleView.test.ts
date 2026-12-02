import { describe, expect, it } from "vitest";
import { getRuleSet, getRule, listRuleSets, RULE_IDS, type RuleId, type RuleSet } from "@/engine";
import { describeRuleValue, GROUP_ORDER, groupOf, groupRules } from "./ruleView";

const NBSP = " ";
const ruleSet = getRuleSet(2026) as RuleSet;
const describe_ = (id: RuleId) => describeRuleValue(getRule(ruleSet, id), ruleSet);

describe("describeRuleValue: how a rule's value is shown", () => {
  // Expected values are the legal values worked out by hand in the engine tests
  // (МРП 4 325, МЗП 85 000).
  it.each<[RuleId, string, string, string | undefined]>([
    // [id, kind, number shown, equivalent in tenge for multiples]
    ["opv.rate", "percent", "10", undefined],
    ["opvr.rate", "percent", "3,5", undefined],
    ["mrp.value", "tenge", `4${NBSP}325`, undefined],
    ["mzp.value", "tenge", `85${NBSP}000`, undefined],
    ["ipn.deduction.base.monthly", "mrp", "30", `129${NBSP}750`],
    ["ipn.threshold.annual", "mrp", `8${NBSP}500`, `36${NBSP}762${NBSP}500`],
    ["socialTax.minBase", "mrp", "14", `60${NBSP}550`],
    ["vosms.cap", "mzp", "20", `1${NBSP}700${NBSP}000`],
    ["so.cap", "mzp", "7", `595${NBSP}000`],
    ["opv.cap", "mzp", "50", `4${NBSP}250${NBSP}000`],
  ])("%s -> %s %s (= %s)", (id, kind, number, tenge) => {
    expect(describe_(id)).toEqual({ kind, number, ...(tenge !== undefined && { tenge }) });
  });

  it("writes a fractional multiple with a decimal comma", () => {
    const rule = { ...getRule(ruleSet, "so.min"), value: 0.3, unit: "mrp_multiple" as const };
    expect(describeRuleValue(rule, ruleSet)).toEqual({
      kind: "mrp",
      number: "0,3",
      tenge: "1 298", // 0.3 x 4 325 = 1 297.5, rounded half up
    });
  });

  it("can describe every rule of every rule set (no rule is left without a display)", () => {
    for (const set of listRuleSets()) {
      for (const rule of set.rules) {
        expect(() => describeRuleValue(rule, set), `${set.id} ${rule.id}`).not.toThrow();
      }
    }
  });
});

describe("groupRules: the rules page is organised by topic", () => {
  const groups = groupRules(ruleSet);

  it("uses a known group for every rule, so a new rule cannot silently go missing", () => {
    for (const id of RULE_IDS) {
      expect(GROUP_ORDER as readonly string[], id).toContain(groupOf(id));
    }
  });

  it("lists every rule exactly once", () => {
    const ids = groups.flatMap((g) => g.rules.map((r) => r.id));
    expect(ids.sort()).toEqual([...RULE_IDS].sort());
  });

  it("keeps the fixed group order and drops empty groups", () => {
    const keys = groups.map((g) => g.key);
    const expected = GROUP_ORDER.filter((key) => RULE_IDS.some((id) => groupOf(id) === key));
    expect(keys).toEqual(expected);
  });

  it("puts МРП and МЗП under the reference values", () => {
    const reference = groups.find((g) => g.key === "reference");
    expect(reference?.rules.map((r) => r.id)).toEqual(["mrp.value", "mzp.value"]);
  });

  it("keeps the order of rules from the data file inside a group", () => {
    const ipn = groups.find((g) => g.key === "ipn");
    expect(ipn?.rules.map((r) => r.id)).toEqual([
      "ipn.rate.base",
      "ipn.rate.high",
      "ipn.threshold.annual",
      "ipn.deduction.base.monthly",
      "ipn.deduction.base.annualCap",
    ]);
  });
});
