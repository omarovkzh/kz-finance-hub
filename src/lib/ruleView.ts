import { resolveRuleTenge, type Rule, type RuleSet } from "@/engine";
import { formatAmount } from "./formatAmount";
import { formatRate } from "./formatRate";

/**
 * How rules are presented on the Sources & methodology page. Pure functions over the rules data,
 * so the page is generated from the data and nothing on it is typed in by hand.
 */

/** Topics, in the order they appear on the page. A rule's group is the first part of its id. */
export const GROUP_ORDER = [
  "reference",
  "ipn",
  "socialTax",
  "opv",
  "opvr",
  "so",
  "vosms",
  "oosms",
] as const;

export type RuleGroupKey = (typeof GROUP_ORDER)[number];

/** "opv.rate" -> "opv". The budget-law values (mrp, mzp) are the "reference" group. */
export function groupOf(ruleId: string): string {
  const prefix = ruleId.split(".")[0] ?? "";
  return prefix === "mrp" || prefix === "mzp" ? "reference" : prefix;
}

export interface RuleGroup {
  readonly key: RuleGroupKey;
  readonly rules: readonly Rule[];
}

/** The rules of a set, grouped by topic in a fixed order; rules keep the data file's order. */
export function groupRules(set: RuleSet): RuleGroup[] {
  return GROUP_ORDER.map((key) => ({
    key,
    rules: set.rules.filter((rule) => groupOf(rule.id) === key),
  })).filter((group) => group.rules.length > 0);
}

/** What to print for a rule's value; the page puts the unit's words around `number`. */
export interface RuleValueView {
  readonly kind: "percent" | "tenge" | "mrp" | "mzp";
  /** The number as text, e.g. "10", "3,5", "4 325". */
  readonly number: string;
  /** For multiples of МРП/МЗП: what that is in tenge, e.g. "129 750". */
  readonly tenge?: string;
}

const PERCENT_SCALE = 100;

export function describeRuleValue(rule: Rule, set: RuleSet): RuleValueView {
  switch (rule.unit) {
    case "percent":
      return { kind: "percent", number: formatRate(Math.round(rule.value * PERCENT_SCALE)) };
    case "tenge":
      return { kind: "tenge", number: formatAmount(rule.value) };
    case "mrp_multiple":
    case "mzp_multiple":
      return {
        kind: rule.unit === "mrp_multiple" ? "mrp" : "mzp",
        number: Number.isInteger(rule.value)
          ? formatAmount(rule.value)
          : String(rule.value).replace(".", ","),
        tenge: formatAmount(resolveRuleTenge(set, rule)),
      };
  }
}
