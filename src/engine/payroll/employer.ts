import { applyRate, assertNonNegativeSafeInteger, type Tenge } from "../money";
import { oosmsBase, opvrBase, socialTaxBase, soBase } from "./bases";
import type { PayrollParams } from "./params";
import type { EmployeeMonthResult, EmployerLine, EmployerMonthResult } from "./types";

/**
 * Employer side of one month: the charges the employer pays ON TOP of gross pay.
 *
 *   ОПВР        pension, on gross                          (floor 1 МЗП, cap 50 МЗП)
 *   СО          social contributions, on gross - ОПВ        (floor 1 МЗП, cap 7 МЗП)
 *   ООСМС       health insurance, on gross                  (cap 40 МЗП)
 *   Social tax  on gross - ОПВ - ВОСМС                      (floor 14 МРП, no cap)
 *
 * The employee's ОПВ and ВОСМС come in as an argument because two bases depend on them. Each
 * line is rounded half up to whole tenge on its own (assumption `rounding.wholeTenge`).
 * Assumption `socialTax.exclusionEmployeeContributionsOnly`: only the employee's ОПВ is
 * subtracted for the social-tax base, not the employer's ОПВР. Both are flagged
 * "needs_accountant" in the rules data.
 */
export function calculateEmployerMonth(
  gross: Tenge,
  params: PayrollParams,
  employee: Pick<EmployeeMonthResult, "opv" | "vosms">,
  options: { readonly isHireOrDismissalMonth?: boolean } = {},
): EmployerMonthResult {
  assertNonNegativeSafeInteger(gross, "gross");
  const { isHireOrDismissalMonth = false } = options;

  const opvrBaseAmount = opvrBase(gross, params);
  const soBaseAmount = soBase(gross, employee.opv, params);
  const oosmsBaseAmount = oosmsBase(gross, params);
  const socialTaxBaseAmount = socialTaxBase(gross, employee.opv, employee.vosms, params, {
    minimumBaseApplies: !isHireOrDismissalMonth,
  });

  const opvr = applyRate(opvrBaseAmount, params.opvr.rateBp);
  const so = applyRate(soBaseAmount, params.so.rateBp);
  const oosms = applyRate(oosmsBaseAmount, params.oosms.rateBp);
  const socialTax = applyRate(socialTaxBaseAmount, params.socialTax.rateBp);

  const lines: readonly EmployerLine[] = [
    {
      id: "opvr",
      amount: opvr,
      base: opvrBaseAmount,
      ruleIds: ["opvr.rate", "opvr.min", "opvr.cap"],
    },
    { id: "so", amount: so, base: soBaseAmount, ruleIds: ["so.rate", "so.min", "so.cap"] },
    { id: "oosms", amount: oosms, base: oosmsBaseAmount, ruleIds: ["oosms.rate", "oosms.cap"] },
    {
      id: "socialTax",
      amount: socialTax,
      base: socialTaxBaseAmount,
      ruleIds: ["socialTax.rate", "socialTax.minBase"],
    },
  ];

  return { opvr, so, oosms, socialTax, totalCost: gross + opvr + so + oosms + socialTax, lines };
}
