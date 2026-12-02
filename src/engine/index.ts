/**
 * Public API of the calculation engine. UI and modules import from "@/engine" only, never from
 * its internal files. Pure TypeScript: no React, Next.js, profile or i18n imports here.
 */
export {
  MAX_AMOUNT,
  parseAmount,
  type ParseAmountFailure,
  type ParseAmountResult,
} from "./parse/parseAmount";
export { type Tenge } from "./money";
export {
  getRule,
  getRuleSet,
  latestVerification,
  listRuleSets,
  RULE_IDS,
  type ActId,
  type Assumption,
  type Confidence,
  type Rule,
  type RuleId,
  type RuleSet,
  type Source,
  type Unit,
} from "./rules";
export { buildPayrollParams, type PayrollParams } from "./payroll/params";
export {
  oosmsBase,
  opvBase,
  opvrBase,
  socialTaxBase,
  soBase,
  vosmsBase,
  type SocialTaxBaseOptions,
} from "./payroll/bases";
export { calculateEmployeeMonth } from "./payroll/employee";
export { calculateEmployerMonth } from "./payroll/employer";
export { calculateMonth } from "./payroll/month";
export { calculateFromNet, type NetToGrossResult } from "./payroll/netToGross";
export {
  DEFAULT_MONTH_CONTEXT,
  type EmployeeLine,
  type EmployeeMonthResult,
  type EmployerLine,
  type EmployerMonthResult,
  type MonthContext,
  type MonthResult,
} from "./payroll/types";
export { resolveRateBasisPoints, resolveRuleTenge, resolveTenge } from "./rules/resolve";
