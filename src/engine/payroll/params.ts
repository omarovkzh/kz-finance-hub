import type { Tenge } from "../money";
import { resolveRateBasisPoints, resolveTenge } from "../rules/resolve";
import type { RuleSet } from "../rules/schema";

/**
 * Everything the payroll calculation needs, resolved once from a rule set into plain numbers
 * (tenge and basis points). Calculation code reads this object and contains no rates of its own.
 *
 * МРП here is the value that applies on 1 January of the year; the law uses that date for the
 * ИПН threshold and the base deduction, and the first day of the month for the social-tax
 * minimum base. Within one year's rule set these are the same number.
 */
export interface PayrollParams {
  readonly ruleSetId: string;
  readonly year: number;
  readonly mrp: Tenge;
  readonly mzp: Tenge;
  readonly ipn: {
    readonly rateBaseBp: number;
    readonly rateHighBp: number;
    /** Annual taxable income up to which the base rate applies. */
    readonly thresholdAnnual: Tenge;
    readonly baseDeductionMonthly: Tenge;
    readonly baseDeductionAnnualCap: Tenge;
  };
  readonly opv: { readonly rateBp: number; readonly cap: Tenge };
  readonly vosms: { readonly rateBp: number; readonly cap: Tenge };
  readonly opvr: { readonly rateBp: number; readonly min: Tenge; readonly cap: Tenge };
  readonly so: { readonly rateBp: number; readonly min: Tenge; readonly cap: Tenge };
  readonly oosms: { readonly rateBp: number; readonly cap: Tenge };
  readonly socialTax: { readonly rateBp: number; readonly minBase: Tenge };
}

export function buildPayrollParams(set: RuleSet): PayrollParams {
  return {
    ruleSetId: set.id,
    year: set.year,
    mrp: resolveTenge(set, "mrp.value"),
    mzp: resolveTenge(set, "mzp.value"),
    ipn: {
      rateBaseBp: resolveRateBasisPoints(set, "ipn.rate.base"),
      rateHighBp: resolveRateBasisPoints(set, "ipn.rate.high"),
      thresholdAnnual: resolveTenge(set, "ipn.threshold.annual"),
      baseDeductionMonthly: resolveTenge(set, "ipn.deduction.base.monthly"),
      baseDeductionAnnualCap: resolveTenge(set, "ipn.deduction.base.annualCap"),
    },
    opv: { rateBp: resolveRateBasisPoints(set, "opv.rate"), cap: resolveTenge(set, "opv.cap") },
    vosms: {
      rateBp: resolveRateBasisPoints(set, "vosms.rate"),
      cap: resolveTenge(set, "vosms.cap"),
    },
    opvr: {
      rateBp: resolveRateBasisPoints(set, "opvr.rate"),
      min: resolveTenge(set, "opvr.min"),
      cap: resolveTenge(set, "opvr.cap"),
    },
    so: {
      rateBp: resolveRateBasisPoints(set, "so.rate"),
      min: resolveTenge(set, "so.min"),
      cap: resolveTenge(set, "so.cap"),
    },
    oosms: {
      rateBp: resolveRateBasisPoints(set, "oosms.rate"),
      cap: resolveTenge(set, "oosms.cap"),
    },
    socialTax: {
      rateBp: resolveRateBasisPoints(set, "socialTax.rate"),
      minBase: resolveTenge(set, "socialTax.minBase"),
    },
  };
}
