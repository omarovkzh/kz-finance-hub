import {
  calculateFromNet,
  calculateMonth,
  getRule,
  parseAmount,
  type ActId,
  type EmployeeLine,
  type EmployerLine,
  type MonthResult,
  type ParseAmountFailure,
  type PayrollParams,
  type RuleId,
  type RuleSet,
} from "@/engine";

/**
 * The salary tool's logic without any React: turn what the user typed into a result, and work out
 * which legal sources and warnings belong to each line. Pure, so it is unit-tested; the component
 * only renders what this returns.
 */

export type SalaryDirection = "gross" | "net";

export interface SalaryInput {
  /** Which amount the user knows: before taxes (gross) or what they receive (net). */
  readonly direction: SalaryDirection;
  /** The amount exactly as typed. Parsed by `parseAmount`, the only amount parser in the app. */
  readonly amountText: string;
  /** The employee filed the application for the 30 МРП base deduction. */
  readonly baseDeductionApplied: boolean;
}

export type InvalidReason = Exclude<ParseAmountFailure, "empty">;

export type SalaryOutcome =
  | { readonly kind: "empty" }
  | { readonly kind: "invalid"; readonly reason: InvalidReason }
  | {
      readonly kind: "ok";
      readonly direction: SalaryDirection;
      /** The amount typed, as whole tenge. */
      readonly enteredAmount: number;
      /** A fraction was typed and rounded to whole tenge. */
      readonly rounded: boolean;
      readonly month: MonthResult;
    };

export function calculateSalary(input: SalaryInput, params: PayrollParams): SalaryOutcome {
  const parsed = parseAmount(input.amountText);
  if (!parsed.ok) {
    return parsed.reason === "empty"
      ? { kind: "empty" }
      : { kind: "invalid", reason: parsed.reason };
  }

  const context = { baseDeductionApplied: input.baseDeductionApplied };

  if (input.direction === "gross") {
    return {
      kind: "ok",
      direction: "gross",
      enteredAmount: parsed.value,
      rounded: parsed.rounded,
      month: calculateMonth(parsed.value, params, context),
    };
  }

  const found = calculateFromNet(parsed.value, params, context);
  // A net so large that no allowed gross produces it is reported like an over-limit amount.
  if (!found.ok) return { kind: "invalid", reason: "too_large" };
  return {
    kind: "ok",
    direction: "net",
    enteredAmount: parsed.value,
    rounded: parsed.rounded,
    month: found.result,
  };
}

// ---------------------------------------------------------------------------------------------
// The 15% tier note
// ---------------------------------------------------------------------------------------------

const MONTHS_PER_YEAR = 12;

export type HighIncomeStatus = "none" | "may_apply" | "applies";

/**
 * ИПН switches from 10% to 15% once a year's taxable income passes the threshold (8 500 МРП),
 * and employers withhold cumulatively. This tool shows one typical month, so it cannot show the
 * month the switch happens. Instead:
 *   applies    part of THIS month's income is already taxed at the higher rate
 *   may_apply  12 months like this one would pass the threshold
 *   none       neither
 */
export function highIncomeStatus(
  taxableIncome: number,
  highRateIncome: number,
  params: PayrollParams,
): HighIncomeStatus {
  if (highRateIncome > 0) return "applies";
  if (taxableIncome * MONTHS_PER_YEAR > params.ipn.thresholdAnnual) return "may_apply";
  return "none";
}

// ---------------------------------------------------------------------------------------------
// Sources and warnings per line
// ---------------------------------------------------------------------------------------------

export type LineId = EmployeeLine["id"] | EmployerLine["id"];

export interface SourceRef {
  readonly act: ActId;
  readonly articleNumber: string;
  readonly url: string;
}

/**
 * One link per article. A line cites several rules (rate, cap, floor) that often sit in the same
 * article; the reader needs the article once. Order of first appearance is kept.
 */
export function collectSources(ruleIds: readonly RuleId[], ruleSet: RuleSet): SourceRef[] {
  const seen = new Set<string>();
  const refs: SourceRef[] = [];
  for (const id of ruleIds) {
    const { source } = getRule(ruleSet, id);
    const key = `${source.act}:${source.articleNumber}`;
    if (seen.has(key)) continue;
    seen.add(key);
    refs.push({ act: source.act, articleNumber: source.articleNumber, url: source.url });
  }
  return refs;
}

/**
 * Assumptions (rules-data ids) that a line's number depends on. A line that rests on a flagged
 * assumption gets the "ask an accountant" badge. Assumptions that affect every line (rounding,
 * scope) are listed once under the result instead.
 */
const LINE_ASSUMPTIONS: Readonly<Record<LineId, readonly string[]>> = {
  opv: ["opv.legalStartDate"],
  vosms: [],
  ipn: [],
  opvr: [],
  so: [],
  oosms: [],
  socialTax: ["socialTax.exclusionEmployeeContributionsOnly"],
};

export type LineConfidence = "needs_accountant" | "unverified";

const SEVERITY = { verified: 0, needs_accountant: 1, unverified: 2 } as const;

/**
 * The worst confidence among the rules a line uses and the assumptions it depends on, or null
 * when everything is verified (no badge).
 */
export function lineConfidence(
  lineId: LineId,
  ruleIds: readonly RuleId[],
  ruleSet: RuleSet,
): LineConfidence | null {
  const levels = [
    ...ruleIds.map((id) => getRule(ruleSet, id).confidence),
    ...LINE_ASSUMPTIONS[lineId].flatMap((assumptionId) =>
      ruleSet.assumptions.filter((a) => a.id === assumptionId).map((a) => a.confidence),
    ),
  ];
  const worst = levels.reduce<keyof typeof SEVERITY>(
    (current, level) => (SEVERITY[level] > SEVERITY[current] ? level : current),
    "verified",
  );
  return worst === "verified" ? null : worst;
}

/** Re-exported from the engine: the salary page shows it as "last verified". */
export { latestVerification } from "@/engine";

// ---------------------------------------------------------------------------------------------
// The "where did my salary go" bar
// ---------------------------------------------------------------------------------------------

export type SegmentId = "net" | "pension" | "health" | "tax";

export interface BarSegment {
  readonly id: SegmentId;
  /** Whole tenge. */
  readonly amount: number;
}

/**
 * The four parts a gross salary splits into, always in this order so each colour always means
 * the same thing. The amounts add up to the gross salary, so the bar is complete.
 */
export function breakdownSegments(month: MonthResult): BarSegment[] {
  return [
    { id: "net", amount: month.net },
    { id: "pension", amount: month.employee.opv },
    { id: "health", amount: month.employee.vosms },
    { id: "tax", amount: month.employee.ipn },
  ];
}
