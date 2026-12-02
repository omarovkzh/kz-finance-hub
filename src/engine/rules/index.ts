import { kz2026 } from "./data/kz-2026";
import type { RuleId } from "./ids";
import type { Rule, RuleSet } from "./schema";

export { RULE_IDS, type RuleId } from "./ids";
export type { ActId, Assumption, Confidence, Rule, RuleSet, Source, Unit } from "./schema";

/** Register each year's rule set here (one line per year). */
const RULE_SETS: readonly RuleSet[] = [kz2026];

export function listRuleSets(): readonly RuleSet[] {
  return RULE_SETS;
}

/** Returns the rule set for a year, or undefined if that year has no verified data. */
export function getRuleSet(year: number): RuleSet | undefined {
  return RULE_SETS.find((set) => set.year === year);
}

/** Looks a rule up by typed id. Throws if the data file is missing it (tests prevent this). */
export function getRule(set: RuleSet, id: RuleId): Rule {
  const rule = set.rules.find((r) => r.id === id);
  if (rule === undefined) throw new Error(`Rule ${id} is missing from rule set ${set.id}`);
  return rule;
}

/** The most recent day anyone compared a rule with its source (shown as "last verified"). */
export function latestVerification(set: RuleSet): string {
  return set.rules.reduce(
    (latest, rule) => (rule.last_verified > latest ? rule.last_verified : latest),
    "",
  );
}
