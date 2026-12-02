import { assertNonNegativeSafeInteger, clamp, type Tenge } from "../money";
import type { PayrollParams } from "./params";

/**
 * The amount each charge is calculated on, for ONE month of a standard employee.
 *
 * Why one function per charge: the law uses a different base for each, so a single "taxable
 * salary" number would give wrong results:
 *   ОПВ, ВОСМС, ООСМС, ОПВР  gross income
 *   СО                       gross - ОПВ                        (Social Code ст. 245)
 *   Social tax               gross - ОПВ - ВОСМС                (Tax Code ст. 556)
 * Each has its own cap, and some have a floor.
 *
 * A gross of 0 means "no employment", so every base is 0 (assumption `gross.zeroMeansNoCharges`).
 * No rates here: rates are applied by the callers using `PayrollParams`.
 */

function checkedGross(gross: Tenge): Tenge {
  assertNonNegativeSafeInteger(gross, "gross");
  return gross;
}

/** ОПВ (employee pension): gross, capped. No minimum for employees. */
export function opvBase(gross: Tenge, params: PayrollParams): Tenge {
  return Math.min(checkedGross(gross), params.opv.cap);
}

/** ВОСМС (employee health insurance): gross, capped. Note: ОПВ is NOT subtracted. */
export function vosmsBase(gross: Tenge, params: PayrollParams): Tenge {
  return Math.min(checkedGross(gross), params.vosms.cap);
}

/** ООСМС (employer health insurance): gross, capped. */
export function oosmsBase(gross: Tenge, params: PayrollParams): Tenge {
  return Math.min(checkedGross(gross), params.oosms.cap);
}

/** ОПВР (employer pension): gross, at least the minimum wage, at most the cap. */
export function opvrBase(gross: Tenge, params: PayrollParams): Tenge {
  if (checkedGross(gross) === 0) return 0;
  return clamp(gross, params.opvr.min, params.opvr.cap);
}

/**
 * СО (social contributions, employer): (gross - ОПВ), at least the minimum wage, at most 7 МЗП.
 * `opv` is the ОПВ amount actually calculated for the month (already capped).
 */
export function soBase(gross: Tenge, opv: Tenge, params: PayrollParams): Tenge {
  const object = checkedGross(gross) - opv;
  if (object <= 0) return 0;
  return clamp(object, params.so.min, params.so.cap);
}

export interface SocialTaxBaseOptions {
  /**
   * The 14 МРП minimum base does not apply in the month a worker is hired or dismissed
   * (Tax Code ст. 556 п. 3). Default: true.
   */
  readonly minimumBaseApplies?: boolean;
}

/**
 * Social tax (employer): (gross - ОПВ - ВОСМС), lifted to the 14 МРП minimum when positive.
 * Assumption `socialTax.exclusionEmployeeContributionsOnly`: only the employee's ОПВ is
 * subtracted, not the employer's ОПВР (flagged "needs_accountant").
 */
export function socialTaxBase(
  gross: Tenge,
  opv: Tenge,
  vosms: Tenge,
  params: PayrollParams,
  options: SocialTaxBaseOptions = {},
): Tenge {
  const { minimumBaseApplies = true } = options;
  const object = checkedGross(gross) - opv - vosms;
  if (object <= 0) return 0;
  return minimumBaseApplies ? Math.max(object, params.socialTax.minBase) : object;
}
