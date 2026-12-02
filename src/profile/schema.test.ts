import { describe, expect, it } from "vitest";
import { MAX_AMOUNT } from "@/engine";
import { CITIES, EMPLOYMENT_TYPES, FinancialProfileSchema, type FinancialProfile } from "./schema";

const valid: FinancialProfile = {
  schemaVersion: 1,
  employment: "employee",
  income: { amount: 500_000, basis: "gross" },
  city: "almaty",
  familySize: 3,
  monthlyRent: 150_000,
  monthlyLoanPayments: 40_000,
  assumptions: { baseDeductionApplied: true },
  updatedAt: "2026-12-02T12:00:00.000Z",
};

const accepts = (value: unknown) => FinancialProfileSchema.safeParse(value).success;

describe("FinancialProfileSchema", () => {
  it("accepts a complete profile", () => {
    expect(FinancialProfileSchema.safeParse(valid).error?.issues ?? []).toEqual([]);
  });

  it("accepts a profile without the optional fields", () => {
    // Really absent keys (as after JSON.parse), not keys set to undefined.
    const minimal: Partial<FinancialProfile> = { ...valid };
    delete minimal.city;
    delete minimal.monthlyRent;
    delete minimal.monthlyLoanPayments;
    expect(Object.keys(minimal)).not.toContain("city");
    expect(accepts(minimal)).toBe(true);
  });

  it.each(EMPLOYMENT_TYPES)("accepts employment type %s", (employment) => {
    expect(accepts({ ...valid, employment })).toBe(true);
  });

  it.each(CITIES)("accepts city %s", (city) => {
    expect(accepts({ ...valid, city })).toBe(true);
  });

  it("accepts zero income and the maximum amount", () => {
    expect(accepts({ ...valid, income: { amount: 0, basis: "net" } })).toBe(true);
    expect(accepts({ ...valid, income: { amount: MAX_AMOUNT, basis: "gross" } })).toBe(true);
  });

  it.each<[string, unknown]>([
    ["a different schema version", { ...valid, schemaVersion: 2 }],
    ["a missing schema version", { ...valid, schemaVersion: undefined }],
    ["an unknown employment type", { ...valid, employment: "student" }],
    ["an unknown city", { ...valid, city: "gotham" }],
    ["an unknown income basis", { ...valid, income: { amount: 1, basis: "approx" } }],
    ["negative income", { ...valid, income: { amount: -1, basis: "gross" } }],
    ["fractional income", { ...valid, income: { amount: 100.5, basis: "gross" } }],
    ["income above the maximum", { ...valid, income: { amount: MAX_AMOUNT + 1, basis: "gross" } }],
    ["income as a string", { ...valid, income: { amount: "500000", basis: "gross" } }],
    ["family size 0", { ...valid, familySize: 0 }],
    ["family size 21", { ...valid, familySize: 21 }],
    ["fractional family size", { ...valid, familySize: 2.5 }],
    ["negative rent", { ...valid, monthlyRent: -5 }],
    ["fractional loan payments", { ...valid, monthlyLoanPayments: 10.5 }],
    ["a missing deduction assumption", { ...valid, assumptions: {} }],
    ["a malformed timestamp", { ...valid, updatedAt: "yesterday" }],
    ["null", null],
    ["a string", "profile"],
    ["an array", []],
  ])("rejects %s", (_name, value) => {
    expect(accepts(value)).toBe(false);
  });

  it("drops unknown fields instead of storing them", () => {
    const parsed = FinancialProfileSchema.parse({ ...valid, passportNumber: "N1234567" });
    expect(parsed).not.toHaveProperty("passportNumber");
  });
});
