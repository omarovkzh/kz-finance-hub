import type { Tenge } from "../money";
import type { RuleId } from "../rules/ids";

/**
 * What the calculation needs to know about the months already paid this calendar year.
 *
 * Why this exists: employers withhold ИПН cumulatively from 1 January (Tax Code ст. 441), so
 * the 15% tier starts in whichever month the running total passes 8 500 МРП. For a normal
 * salary the defaults (a fresh year) are all that is needed; a later "full year" view fills
 * these in month by month.
 */
export interface MonthContext {
  /** Taxable income (after deductions) of all earlier months of this year. */
  readonly ytdTaxableIncome: Tenge;
  /** ИПН already withheld in earlier months of this year. */
  readonly ytdIpnWithheld: Tenge;
  /**
   * The employee filed the application for the 30 МРП base deduction at this employer
   * (ст. 437). It can be used at only one employer.
   */
  readonly baseDeductionApplied: boolean;
  /**
   * The month the worker is hired or dismissed. The 14 МРП minimum social-tax base does not
   * apply then (ст. 556 п. 3).
   */
  readonly isHireOrDismissalMonth: boolean;
}

export const DEFAULT_MONTH_CONTEXT: MonthContext = {
  ytdTaxableIncome: 0,
  ytdIpnWithheld: 0,
  baseDeductionApplied: true,
  isHireOrDismissalMonth: false,
};

/** One withheld amount, with the rule ids the UI turns into source links. */
export interface EmployeeLine {
  readonly id: "opv" | "vosms" | "ipn";
  readonly amount: Tenge;
  /** The amount the charge was calculated on (ИПН: this month's taxable income). */
  readonly base: Tenge;
  readonly ruleIds: readonly RuleId[];
}

export interface EmployeeMonthResult {
  readonly gross: Tenge;
  readonly opv: Tenge;
  readonly vosms: Tenge;
  /** The part of the base deduction actually used (cannot exceed the income left after ОПВ/ВОСМС). */
  readonly baseDeduction: Tenge;
  /** This month's taxable income: gross - ОПВ - ВОСМС - deduction, never below 0. */
  readonly taxableIncome: Tenge;
  readonly ipn: Tenge;
  readonly net: Tenge;
  /** Running total of taxable income including this month. */
  readonly cumulativeTaxableIncome: Tenge;
  /** The part of this month's taxable income that was taxed at the higher rate. */
  readonly highRateIncome: Tenge;
  readonly lines: readonly EmployeeLine[];
}

/** One employer charge (paid on top of gross), with rule ids for source links. */
export interface EmployerLine {
  readonly id: "opvr" | "so" | "oosms" | "socialTax";
  readonly amount: Tenge;
  /** The amount the charge was calculated on, after caps and floors. */
  readonly base: Tenge;
  readonly ruleIds: readonly RuleId[];
}

export interface EmployerMonthResult {
  readonly opvr: Tenge;
  readonly so: Tenge;
  readonly oosms: Tenge;
  readonly socialTax: Tenge;
  /** Gross + the four employer charges (ОПВ, ВОСМС and ИПН are already inside gross). */
  readonly totalCost: Tenge;
  readonly lines: readonly EmployerLine[];
}

/** Both sides of one month. */
export interface MonthResult {
  readonly gross: Tenge;
  readonly net: Tenge;
  readonly employerTotalCost: Tenge;
  readonly employee: EmployeeMonthResult;
  readonly employer: EmployerMonthResult;
}
