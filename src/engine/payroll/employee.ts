import { applyRate, assertNonNegativeSafeInteger, type Tenge } from "../money";
import { opvBase, vosmsBase } from "./bases";
import type { PayrollParams } from "./params";
import {
  DEFAULT_MONTH_CONTEXT,
  type EmployeeLine,
  type EmployeeMonthResult,
  type MonthContext,
} from "./types";

/**
 * Employee side of one month: what is withheld from gross pay, and the net amount.
 *
 * Order of the calculation follows the law (Tax Code ст. 401 п. 3, ст. 439, ст. 441):
 *   1. ОПВ and ВОСМС are calculated on gross (each with its own cap).
 *   2. Taxable income = gross - ОПВ - ВОСМС - base deduction, never below 0. An unused part of
 *      the deduction is not carried to later months (KGD clarification, 16 July 2026).
 *   3. ИПН is calculated on the CUMULATIVE taxable income since 1 January at 10% up to the
 *      threshold and 15% above it, minus the ИПН already withheld in earlier months.
 *
 * Rounding: every line is rounded half up to whole tenge, and the two tiers of the cumulative
 * tax are rounded separately (assumption `rounding.wholeTenge`, flagged "needs_accountant").
 */

/** Tax on a running total of taxable income, using the two-tier scale. */
function cumulativeIpn(cumulativeTaxable: Tenge, params: PayrollParams): Tenge {
  const { thresholdAnnual, rateBaseBp, rateHighBp } = params.ipn;
  const atBaseRate = Math.min(cumulativeTaxable, thresholdAnnual);
  const atHighRate = Math.max(cumulativeTaxable - thresholdAnnual, 0);
  return applyRate(atBaseRate, rateBaseBp) + applyRate(atHighRate, rateHighBp);
}

export function calculateEmployeeMonth(
  gross: Tenge,
  params: PayrollParams,
  context: Partial<MonthContext> = {},
): EmployeeMonthResult {
  const { ytdTaxableIncome, ytdIpnWithheld, baseDeductionApplied } = {
    ...DEFAULT_MONTH_CONTEXT,
    ...context,
  };
  assertNonNegativeSafeInteger(gross, "gross");
  assertNonNegativeSafeInteger(ytdTaxableIncome, "ytdTaxableIncome");
  assertNonNegativeSafeInteger(ytdIpnWithheld, "ytdIpnWithheld");

  const opvBaseAmount = opvBase(gross, params);
  const vosmsBaseAmount = vosmsBase(gross, params);
  const opv = applyRate(opvBaseAmount, params.opv.rateBp);
  const vosms = applyRate(vosmsBaseAmount, params.vosms.rateBp);

  const afterContributions = Math.max(gross - opv - vosms, 0);
  const deductionAvailable = baseDeductionApplied ? params.ipn.baseDeductionMonthly : 0;
  const baseDeduction = Math.min(deductionAvailable, afterContributions);
  const taxableIncome = afterContributions - baseDeduction;

  const cumulativeTaxableIncome = ytdTaxableIncome + taxableIncome;
  const ipn = cumulativeIpn(cumulativeTaxableIncome, params) - ytdIpnWithheld;
  if (ipn < 0) {
    throw new RangeError(
      `ytdIpnWithheld (${ytdIpnWithheld}) exceeds the tax due on the cumulative income; the history is inconsistent`,
    );
  }

  // Part of this month's income above both the threshold and the earlier running total.
  const highRateIncome = Math.max(
    cumulativeTaxableIncome - Math.max(ytdTaxableIncome, params.ipn.thresholdAnnual),
    0,
  );

  const lines: readonly EmployeeLine[] = [
    { id: "opv", amount: opv, base: opvBaseAmount, ruleIds: ["opv.rate", "opv.cap"] },
    { id: "vosms", amount: vosms, base: vosmsBaseAmount, ruleIds: ["vosms.rate", "vosms.cap"] },
    {
      id: "ipn",
      amount: ipn,
      base: taxableIncome,
      ruleIds: [
        "ipn.rate.base",
        "ipn.rate.high",
        "ipn.threshold.annual",
        "ipn.deduction.base.monthly",
        "mrp.value",
      ],
    },
  ];

  return {
    gross,
    opv,
    vosms,
    baseDeduction,
    taxableIncome,
    ipn,
    net: gross - opv - vosms - ipn,
    cumulativeTaxableIncome,
    highRateIncome,
    lines,
  };
}
