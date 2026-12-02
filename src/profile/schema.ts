import { z } from "zod";
import { MAX_AMOUNT } from "@/engine";

/**
 * The financial profile: what the user enters once and every tool reuses.
 *
 * It lives only in the browser (localStorage). Nothing here is ever sent anywhere, so the shape
 * is kept small on purpose: only fields some tool actually needs. Adding a field means a schema
 * version bump and a migration in storage.ts, so old saved profiles keep working.
 */

export const PROFILE_SCHEMA_VERSION = 1;

export const EMPLOYMENT_TYPES = ["employee", "sole_proprietor", "freelancer"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const INCOME_BASES = ["gross", "net"] as const;
export type IncomeBasis = (typeof INCOME_BASES)[number];

/** City ids. Display names live in the message files (`Cities.<id>`). */
export const CITIES = [
  "almaty",
  "astana",
  "shymkent",
  "aktobe",
  "karaganda",
  "atyrau",
  "pavlodar",
  "semey",
  "oskemen",
  "taraz",
  "kostanay",
  "kyzylorda",
  "uralsk",
  "petropavlovsk",
  "aktau",
  "turkistan",
  "other",
] as const;
export type City = (typeof CITIES)[number];

export const FAMILY_SIZE_MIN = 1;
export const FAMILY_SIZE_MAX = 20;

/** Whole tenge per month, within the app-wide input limit. */
const monthlyAmount = z.number().int().min(0).max(MAX_AMOUNT);

export const FinancialProfileSchema = z.object({
  schemaVersion: z.literal(PROFILE_SCHEMA_VERSION),
  employment: z.enum(EMPLOYMENT_TYPES),
  income: z.object({
    /** Monthly income in tenge. */
    amount: monthlyAmount,
    /** Is `amount` before taxes (gross) or what the person receives (net)? */
    basis: z.enum(INCOME_BASES),
  }),
  city: z.enum(CITIES).optional(),
  /** People in the household, including the user. */
  familySize: z.number().int().min(FAMILY_SIZE_MIN).max(FAMILY_SIZE_MAX),
  monthlyRent: monthlyAmount.optional(),
  monthlyLoanPayments: monthlyAmount.optional(),
  assumptions: z.object({
    /** The employee filed the application for the 30 МРП base deduction (Tax Code ст. 437). */
    baseDeductionApplied: z.boolean(),
  }),
  /** When the profile was last saved (ISO 8601, UTC). */
  updatedAt: z.iso.datetime(),
});

export type FinancialProfile = z.infer<typeof FinancialProfileSchema>;
