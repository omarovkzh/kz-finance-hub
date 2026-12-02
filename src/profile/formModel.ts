import { parseAmount, type ParseAmountFailure } from "@/engine";
import {
  CITIES,
  EMPLOYMENT_TYPES,
  FAMILY_SIZE_MAX,
  FAMILY_SIZE_MIN,
  FinancialProfileSchema,
  INCOME_BASES,
  PROFILE_SCHEMA_VERSION,
  type City,
  type EmploymentType,
  type FinancialProfile,
  type IncomeBasis,
} from "./schema";

/**
 * The profile form as plain data: text exactly as typed in, and a function that turns it into a
 * validated profile or a list of errors. No React here, so all of it is unit-tested.
 */

export interface FormValues {
  employment: EmploymentType;
  incomeText: string;
  incomeBasis: IncomeBasis;
  /** Empty string = not chosen. */
  city: City | "";
  familySizeText: string;
  rentText: string;
  loansText: string;
  baseDeductionApplied: boolean;
}

export const DEFAULT_FORM_VALUES: FormValues = {
  employment: "employee",
  incomeText: "",
  incomeBasis: "gross",
  city: "",
  familySizeText: "1",
  rentText: "",
  loansText: "",
  baseDeductionApplied: true,
};

export type FieldName =
  "employment" | "income" | "incomeBasis" | "city" | "familySize" | "rent" | "loans";

/** Error codes map to message keys `Profile.errors.<code>`. */
export type FieldErrorCode = ParseAmountFailure | "family_size" | "invalid_choice";

export type FieldErrors = Partial<Record<FieldName, FieldErrorCode>>;

/** Amount fields that can be rounded (a fraction was typed). */
export type RoundableField = "income" | "rent" | "loans";

export type ValidationResult =
  | { ok: true; profile: FinancialProfile; roundedFields: RoundableField[] }
  | { ok: false; errors: FieldErrors };

const WHOLE_NUMBER = /^\d{1,2}$/;

function isOneOf<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

/** Stored profile -> form text. */
export function profileToFormValues(profile: FinancialProfile | null): FormValues {
  if (profile === null) return { ...DEFAULT_FORM_VALUES };
  return {
    employment: profile.employment,
    incomeText: String(profile.income.amount),
    incomeBasis: profile.income.basis,
    city: profile.city ?? "",
    familySizeText: String(profile.familySize),
    rentText: profile.monthlyRent === undefined ? "" : String(profile.monthlyRent),
    loansText: profile.monthlyLoanPayments === undefined ? "" : String(profile.monthlyLoanPayments),
    baseDeductionApplied: profile.assumptions.baseDeductionApplied,
  };
}

/**
 * Form text -> validated profile, or every error at once (so the user fixes them in one go).
 * `now` is passed in so callers and tests control the timestamp.
 */
export function validateForm(values: FormValues, now: Date): ValidationResult {
  const errors: FieldErrors = {};
  const roundedFields: RoundableField[] = [];

  if (!isOneOf(EMPLOYMENT_TYPES, values.employment)) errors.employment = "invalid_choice";
  if (!isOneOf(INCOME_BASES, values.incomeBasis)) errors.incomeBasis = "invalid_choice";
  if (values.city !== "" && !isOneOf(CITIES, values.city)) errors.city = "invalid_choice";

  const income = parseAmount(values.incomeText);
  if (!income.ok) errors.income = income.reason;
  else if (income.rounded) roundedFields.push("income");

  const familyText = values.familySizeText.trim();
  const familySize = WHOLE_NUMBER.test(familyText) ? Number(familyText) : Number.NaN;
  if (!(familySize >= FAMILY_SIZE_MIN && familySize <= FAMILY_SIZE_MAX)) {
    errors.familySize = "family_size";
  }

  const optional = (text: string, field: "rent" | "loans"): number | undefined => {
    if (text.trim() === "") return undefined;
    const parsed = parseAmount(text);
    if (!parsed.ok) {
      errors[field] = parsed.reason;
      return undefined;
    }
    if (parsed.rounded) roundedFields.push(field);
    return parsed.value;
  };
  const monthlyRent = optional(values.rentText, "rent");
  const monthlyLoanPayments = optional(values.loansText, "loans");

  if (Object.keys(errors).length > 0 || !income.ok) return { ok: false, errors };

  const profile = FinancialProfileSchema.parse({
    schemaVersion: PROFILE_SCHEMA_VERSION,
    employment: values.employment,
    income: { amount: income.value, basis: values.incomeBasis },
    ...(values.city !== "" && { city: values.city }),
    familySize,
    ...(monthlyRent !== undefined && { monthlyRent }),
    ...(monthlyLoanPayments !== undefined && { monthlyLoanPayments }),
    assumptions: { baseDeductionApplied: values.baseDeductionApplied },
    updatedAt: now.toISOString(),
  });
  return { ok: true, profile, roundedFields };
}
