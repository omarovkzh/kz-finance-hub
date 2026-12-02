import { describe, expect, it } from "vitest";
import { MAX_AMOUNT } from "@/engine";
import {
  DEFAULT_FORM_VALUES,
  profileToFormValues,
  validateForm,
  type FormValues,
} from "./formModel";
import type { FinancialProfile } from "./schema";

const NOW = new Date("2026-12-02T12:00:00.000Z");

const filled: FormValues = {
  employment: "employee",
  incomeText: "500 000",
  incomeBasis: "gross",
  city: "almaty",
  familySizeText: "3",
  rentText: "150 000",
  loansText: "",
  baseDeductionApplied: true,
};

describe("validateForm: valid input", () => {
  it("builds a profile from typed text", () => {
    expect(validateForm(filled, NOW)).toEqual({
      ok: true,
      roundedFields: [],
      profile: {
        schemaVersion: 1,
        employment: "employee",
        income: { amount: 500_000, basis: "gross" },
        city: "almaty",
        familySize: 3,
        monthlyRent: 150_000,
        assumptions: { baseDeductionApplied: true },
        updatedAt: "2026-12-02T12:00:00.000Z",
      },
    });
  });

  it("leaves out empty optional fields instead of storing zeros", () => {
    const result = validateForm({ ...filled, city: "", rentText: "  ", loansText: "" }, NOW);
    if (!result.ok) throw new Error("expected valid");
    expect(result.profile).not.toHaveProperty("city");
    expect(result.profile).not.toHaveProperty("monthlyRent");
    expect(result.profile).not.toHaveProperty("monthlyLoanPayments");
  });

  it("accepts zero income", () => {
    const result = validateForm({ ...filled, incomeText: "0" }, NOW);
    expect(result.ok && result.profile.income.amount).toBe(0);
  });

  it("accepts the largest allowed amount", () => {
    const result = validateForm({ ...filled, incomeText: String(MAX_AMOUNT) }, NOW);
    expect(result.ok).toBe(true);
  });

  it("tolerates spaces around the family size", () => {
    const result = validateForm({ ...filled, familySizeText: " 3 " }, NOW);
    expect(result.ok && result.profile.familySize).toBe(3);
  });

  it("rounds fractional amounts and says which fields were rounded", () => {
    const result = validateForm({ ...filled, incomeText: "500000,5", loansText: "999,5" }, NOW);
    if (!result.ok) throw new Error("expected valid");
    expect(result.profile.income.amount).toBe(500_001);
    expect(result.profile.monthlyLoanPayments).toBe(1_000);
    expect(result.roundedFields).toEqual(["income", "loans"]);
  });

  it("stamps the time it was given, so tests and callers control the clock", () => {
    const result = validateForm(filled, new Date("2030-01-01T00:00:00.000Z"));
    expect(result.ok && result.profile.updatedAt).toBe("2030-01-01T00:00:00.000Z");
  });
});

describe("validateForm: invalid input", () => {
  const errorsFor = (patch: Partial<FormValues>) => {
    const result = validateForm({ ...filled, ...patch }, NOW);
    return result.ok ? null : result.errors;
  };

  it.each<[string, string, string]>([
    ["empty", "", "empty"],
    ["spaces only", "   ", "empty"],
    ["letters", "abc", "not_a_number"],
    ["negative", "-5", "negative"],
    ["ambiguous separators", "1,234.5", "ambiguous"],
    ["thousands comma", "500,000", "ambiguous"],
    ["too large", String(MAX_AMOUNT + 1), "too_large"],
  ])("income %s -> %s", (_name, incomeText, code) => {
    expect(errorsFor({ incomeText })).toEqual({ income: code });
  });

  it.each<[string, "rentText" | "loansText", string, "rent" | "loans"]>([
    ["rent letters", "rentText", "x", "rent"],
    ["loans negative", "loansText", "-1", "loans"],
  ])("%s", (_name, field, text, errorKey) => {
    const errors = errorsFor({ [field]: text });
    expect(errors?.[errorKey]).toBeDefined();
    expect(Object.keys(errors ?? {})).toEqual([errorKey]);
  });

  it.each(["", "0", "21", "2.5", "abc", "-1", "1e1", "100"])("family size %j", (familySizeText) => {
    expect(errorsFor({ familySizeText })).toEqual({ familySize: "family_size" });
  });

  it("rejects values that are not in the lists (tampered form)", () => {
    expect(errorsFor({ employment: "wizard" as never })).toEqual({ employment: "invalid_choice" });
    expect(errorsFor({ incomeBasis: "maybe" as never })).toEqual({ incomeBasis: "invalid_choice" });
    expect(errorsFor({ city: "gotham" as never })).toEqual({ city: "invalid_choice" });
  });

  it("reports every problem at once, not just the first", () => {
    expect(errorsFor({ incomeText: "", familySizeText: "0", rentText: "q" })).toEqual({
      income: "empty",
      familySize: "family_size",
      rent: "not_a_number",
    });
  });
});

describe("profileToFormValues", () => {
  it("starts a new user with sensible defaults", () => {
    expect(profileToFormValues(null)).toEqual(DEFAULT_FORM_VALUES);
    expect(DEFAULT_FORM_VALUES).toMatchObject({
      employment: "employee",
      incomeBasis: "gross",
      familySizeText: "1",
      baseDeductionApplied: true,
      incomeText: "",
    });
  });

  it("fills the form from a stored profile, leaving unset optional fields empty", () => {
    const profile: FinancialProfile = {
      schemaVersion: 1,
      employment: "freelancer",
      income: { amount: 320_000, basis: "net" },
      familySize: 4,
      assumptions: { baseDeductionApplied: false },
      updatedAt: "2026-12-02T12:00:00.000Z",
    };
    expect(profileToFormValues(profile)).toEqual({
      employment: "freelancer",
      incomeText: "320000",
      incomeBasis: "net",
      city: "",
      familySizeText: "4",
      rentText: "",
      loansText: "",
      baseDeductionApplied: false,
    });
  });

  it("round-trips: stored profile -> form -> validate gives the same profile", () => {
    const profile: FinancialProfile = {
      schemaVersion: 1,
      employment: "employee",
      income: { amount: 500_000, basis: "gross" },
      city: "shymkent",
      familySize: 3,
      monthlyRent: 150_000,
      monthlyLoanPayments: 40_000,
      assumptions: { baseDeductionApplied: true },
      updatedAt: NOW.toISOString(),
    };
    const result = validateForm(profileToFormValues(profile), NOW);
    expect(result).toEqual({ ok: true, profile, roundedFields: [] });
  });
});
