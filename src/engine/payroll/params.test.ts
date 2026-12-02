import { describe, expect, it } from "vitest";
import { kz2026 } from "../rules/data/kz-2026";
import { buildPayrollParams } from "./params";

describe("buildPayrollParams(kz-2026)", () => {
  it("resolves every rule to the tenge / basis-point value worked out by hand from the law", () => {
    expect(buildPayrollParams(kz2026)).toEqual({
      ruleSetId: "kz-2026",
      year: 2026,
      mrp: 4_325,
      mzp: 85_000,
      ipn: {
        rateBaseBp: 1_000,
        rateHighBp: 1_500,
        thresholdAnnual: 36_762_500,
        baseDeductionMonthly: 129_750,
        baseDeductionAnnualCap: 1_557_000,
      },
      opv: { rateBp: 1_000, cap: 4_250_000 },
      vosms: { rateBp: 200, cap: 1_700_000 },
      opvr: { rateBp: 350, min: 85_000, cap: 4_250_000 },
      so: { rateBp: 500, min: 85_000, cap: 595_000 },
      oosms: { rateBp: 300, cap: 3_400_000 },
      socialTax: { rateBp: 600, minBase: 60_550 },
    });
  });
});
