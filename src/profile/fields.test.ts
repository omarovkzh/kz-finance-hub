import { describe, expect, it } from "vitest";
import {
  hasField,
  isEmploymentSupported,
  missingFields,
  PROFILE_FIELD_PATHS,
  type ProfileFieldPath,
} from "./fields";
import type { FinancialProfile } from "./schema";

const full: FinancialProfile = {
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

const withoutOptionals: FinancialProfile = {
  schemaVersion: 1,
  employment: "employee",
  income: { amount: 500_000, basis: "gross" },
  familySize: 1,
  assumptions: { baseDeductionApplied: false },
  updatedAt: "2026-12-02T12:00:00.000Z",
};

describe("hasField", () => {
  it("finds every field of a complete profile", () => {
    for (const path of PROFILE_FIELD_PATHS) expect(hasField(full, path), path).toBe(true);
  });

  it.each<ProfileFieldPath>(["city", "monthlyRent", "monthlyLoanPayments"])(
    "reports the optional field %s as missing when it was left empty",
    (path) => {
      expect(hasField(withoutOptionals, path)).toBe(false);
    },
  );

  it("counts zero as present: zero rent or zero income is an answer, not a gap", () => {
    const zeros: FinancialProfile = {
      ...withoutOptionals,
      income: { amount: 0, basis: "net" },
      monthlyRent: 0,
      monthlyLoanPayments: 0,
    };
    expect(hasField(zeros, "income.amount")).toBe(true);
    expect(hasField(zeros, "monthlyRent")).toBe(true);
    expect(hasField(zeros, "monthlyLoanPayments")).toBe(true);
  });

  it("counts a false assumption as present", () => {
    expect(hasField(withoutOptionals, "assumptions.baseDeductionApplied")).toBe(true);
  });
});

describe("missingFields", () => {
  it("returns nothing when everything required is there", () => {
    expect(missingFields(full, ["income.amount", "income.basis", "city"])).toEqual([]);
  });

  it("lists exactly the required fields that are absent, in the order asked", () => {
    expect(
      missingFields(withoutOptionals, ["monthlyRent", "income.amount", "city", "familySize"]),
    ).toEqual(["monthlyRent", "city"]);
  });

  it("returns nothing for no requirements", () => {
    expect(missingFields(withoutOptionals, [])).toEqual([]);
  });
});

describe("isEmploymentSupported", () => {
  it("accepts a type from the list and rejects others", () => {
    expect(isEmploymentSupported(full, ["employee"])).toBe(true);
    expect(isEmploymentSupported(full, ["freelancer", "sole_proprietor"])).toBe(false);
    expect(isEmploymentSupported({ ...full, employment: "freelancer" }, ["freelancer"])).toBe(true);
  });

  it("rejects everything when the list is empty", () => {
    expect(isEmploymentSupported(full, [])).toBe(false);
  });
});
