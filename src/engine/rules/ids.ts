/**
 * Every rule the payroll engine may read. A rule set must contain exactly these ids
 * (checked in tests), so a typo in calculation code is a compile error, not a silent NaN.
 *
 * Naming: `<topic>.<what>`, camelCase parts. UI labels live in message files under
 * `rules.<id>`, so no id may be a dotted prefix of another id (checked in the schema).
 */
export const RULE_IDS = [
  // Reference values from the annual budget law
  "mrp.value",
  "mzp.value",
  // Individual income tax (ИПН), employee at source
  "ipn.rate.base",
  "ipn.rate.high",
  "ipn.threshold.annual",
  "ipn.deduction.base.monthly",
  "ipn.deduction.base.annualCap",
  // Social tax (employer)
  "socialTax.rate",
  "socialTax.minBase",
  // Mandatory pension contributions (employee), ОПВ
  "opv.rate",
  "opv.cap",
  // Employer pension contributions, ОПВР
  "opvr.rate",
  "opvr.min",
  "opvr.cap",
  // Social contributions (employer), СО
  "so.rate",
  "so.min",
  "so.cap",
  // Health insurance: employee ВОСМС and employer ООСМС
  "vosms.rate",
  "vosms.cap",
  "oosms.rate",
  "oosms.cap",
] as const;

export type RuleId = (typeof RULE_IDS)[number];
