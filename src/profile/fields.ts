import type { EmploymentType, FinancialProfile } from "./schema";

/**
 * Profile fields a tool can ask for. A module lists the ones it needs in `requiredProfileFields`;
 * the tool page shows "fill in your profile" instead of the tool when any is missing.
 *
 * Only fields that can actually be absent matter in practice (city, rent, loan payments are
 * optional in the profile), but listing a field that is always present is harmless and makes the
 * module's needs explicit.
 */
export const PROFILE_FIELD_PATHS = [
  "employment",
  "income.amount",
  "income.basis",
  "city",
  "familySize",
  "monthlyRent",
  "monthlyLoanPayments",
  "assumptions.baseDeductionApplied",
] as const;

export type ProfileFieldPath = (typeof PROFILE_FIELD_PATHS)[number];

/** How to read each path. Explicit (not string indexing) so a schema change breaks the build. */
const readers: Record<ProfileFieldPath, (profile: FinancialProfile) => unknown> = {
  employment: (p) => p.employment,
  "income.amount": (p) => p.income.amount,
  "income.basis": (p) => p.income.basis,
  city: (p) => p.city,
  familySize: (p) => p.familySize,
  monthlyRent: (p) => p.monthlyRent,
  monthlyLoanPayments: (p) => p.monthlyLoanPayments,
  "assumptions.baseDeductionApplied": (p) => p.assumptions.baseDeductionApplied,
};

/** Present means "has a value". Zero and false count: they are answers, not gaps. */
export function hasField(profile: FinancialProfile, path: ProfileFieldPath): boolean {
  return readers[path](profile) !== undefined;
}

/** The required fields that are absent, in the order they were asked for. */
export function missingFields(
  profile: FinancialProfile,
  required: readonly ProfileFieldPath[],
): ProfileFieldPath[] {
  return required.filter((path) => !hasField(profile, path));
}

export function isEmploymentSupported(
  profile: FinancialProfile,
  supported: readonly EmploymentType[],
): boolean {
  return supported.includes(profile.employment);
}
