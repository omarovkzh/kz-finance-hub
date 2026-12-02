import { mulDivRound, percentToBasisPoints, toHundredths, type Tenge } from "../money";
import type { RuleId } from "./ids";
import { getRule } from "./index";
import type { Rule, RuleSet } from "./schema";

/**
 * Turns a rule into a number the calculation code can use.
 *
 * Why this layer exists: the law states caps as multiples ("50 МЗП", "30 МРП"). We keep them
 * that way in the data and convert here, using the SAME rule set's МРП/МЗП, so changing the
 * minimum wage in next year's data file moves every cap automatically.
 */

/** Rule -> whole tenge. Works for units `tenge`, `mrp_multiple` and `mzp_multiple`. */
export function resolveTenge(set: RuleSet, id: RuleId): Tenge {
  return resolveRuleTenge(set, getRule(set, id));
}

/** Same as `resolveTenge`, for a rule object already in hand (multiples use the set's МРП/МЗП). */
export function resolveRuleTenge(set: RuleSet, rule: Rule): Tenge {
  switch (rule.unit) {
    case "tenge":
      return rule.value;
    case "mrp_multiple":
      return multiple(rule.value, getRule(set, "mrp.value").value);
    case "mzp_multiple":
      return multiple(rule.value, getRule(set, "mzp.value").value);
    case "percent":
      throw new TypeError(`Rule ${rule.id} has unit percent; it is a rate, not an amount of tenge`);
  }
}

/** Rule -> basis points. Only valid for `percent` rules. */
export function resolveRateBasisPoints(set: RuleSet, id: RuleId): number {
  const rule = getRule(set, id);
  if (rule.unit !== "percent") {
    throw new TypeError(`Rule ${id} has unit ${rule.unit}, expected percent`);
  }
  return percentToBasisPoints(rule.value);
}

const HUNDREDTHS_PER_WHOLE = 100;

/** value (up to 2 decimals) x base, rounded half up to whole tenge. */
function multiple(value: number, baseTenge: Tenge): Tenge {
  return mulDivRound(baseTenge, toHundredths(value, "multiple"), HUNDREDTHS_PER_WHOLE);
}
