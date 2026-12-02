import { describe, expect, it } from "vitest";
import { kz2026 } from "../rules/data/kz-2026";
import { calculateEmployeeMonth } from "./employee";
import { buildPayrollParams } from "./params";
import type { MonthContext } from "./types";

// 2026: МЗП 85 000, МРП 4 325, base deduction 30 МРП = 129 750 per month,
// ОПВ 10% (cap 4 250 000), ВОСМС 2% (cap 1 700 000), ИПН 10% up to 8 500 МРП = 36 762 500 a year,
// then 15%. Order of deductions (Tax Code ст. 401 п. 3, ст. 439): ОПВ and ВОСМС first, then the
// base deduction. Every expected number below was worked out by hand from those rules.
//
// NOT here on purpose: the "gross 500 000" worked example. It stays a todo until an independent
// source (KGD calculator / accountant) confirms it. See the last test in this file.
const p = buildPayrollParams(kz2026);

interface Expected {
  opv: number;
  vosms: number;
  baseDeduction: number; // the part of the deduction actually used
  taxableIncome: number;
  ipn: number;
  net: number;
}

describe("calculateEmployeeMonth: single month (defaults: no earlier months, deduction applied)", () => {
  it.each<[string, number, Expected]>([
    ["no employment", 0, { opv: 0, vosms: 0, baseDeduction: 0, taxableIncome: 0, ipn: 0, net: 0 }],
    [
      "low salary: deductions exceed income, so no tax (deduction used = 100 000 - 12 000)",
      100_000,
      { opv: 10_000, vosms: 2_000, baseDeduction: 88_000, taxableIncome: 0, ipn: 0, net: 88_000 },
    ],
    [
      "boundary: income after contributions equals the deduction exactly",
      147_443, // ОПВ 14 744.3 -> 14 744, ВОСМС 2 948.86 -> 2 949; 147 443 - 17 693 = 129 750
      {
        opv: 14_744,
        vosms: 2_949,
        baseDeduction: 129_750,
        taxableIncome: 0,
        ipn: 0,
        net: 129_750,
      },
    ],
    [
      "boundary +1 tenge: taxable 1, tax 0.1 rounds to 0",
      147_444,
      {
        opv: 14_744,
        vosms: 2_949,
        baseDeduction: 129_750,
        taxableIncome: 1,
        ipn: 0,
        net: 129_751,
      },
    ],
    [
      "taxable 6, tax 0.6 rounds up to 1",
      147_450,
      {
        opv: 14_745,
        vosms: 2_949,
        baseDeduction: 129_750,
        taxableIncome: 6,
        ipn: 1,
        net: 129_755,
      },
    ],
    [
      "salary 200 000",
      200_000,
      {
        opv: 20_000,
        vosms: 4_000,
        baseDeduction: 129_750,
        taxableIncome: 46_250,
        ipn: 4_625,
        net: 171_375,
      },
    ],
    [
      "salary 300 000",
      300_000,
      {
        opv: 30_000,
        vosms: 6_000,
        baseDeduction: 129_750,
        taxableIncome: 134_250,
        ipn: 13_425,
        net: 250_575,
      },
    ],
    [
      "salary 5 000 000: ОПВ capped at 50 МЗП, ВОСМС capped at 20 МЗП",
      5_000_000,
      {
        opv: 425_000,
        vosms: 34_000,
        baseDeduction: 129_750,
        taxableIncome: 4_411_250,
        ipn: 441_125,
        net: 4_099_875,
      },
    ],
  ])("%s", (_name, gross, expected) => {
    expect(calculateEmployeeMonth(gross, p)).toMatchObject({ gross, ...expected });
  });

  it("without the base deduction (employee did not file the application): salary 200 000", () => {
    const result = calculateEmployeeMonth(200_000, p, { baseDeductionApplied: false });
    expect(result).toMatchObject({
      opv: 20_000,
      vosms: 4_000,
      baseDeduction: 0,
      taxableIncome: 176_000,
      ipn: 17_600,
      net: 158_400,
    });
  });
});

describe("calculateEmployeeMonth: cumulative withholding (Tax Code ст. 441)", () => {
  // Salary 5 000 000 gives taxable income 4 411 250 in the month (see the table above).
  // Threshold: 8 500 МРП = 36 762 500. 10% of the threshold = 3 676 250.
  const gross = 5_000_000;
  const taxableThisMonth = 4_411_250;

  it("income crossing the threshold is split between 10% and 15%", () => {
    // Before: 36 000 000 taxed, ИПН withheld 3 600 000. After: 40 411 250.
    // Tax on the cumulative: 3 676 250 + 15% x 3 648 750 (= 547 312.5, rounds to 547 313) = 4 223 563.
    // This month: 4 223 563 - 3 600 000 = 623 563.
    const ctx: Partial<MonthContext> = { ytdTaxableIncome: 36_000_000, ytdIpnWithheld: 3_600_000 };
    expect(calculateEmployeeMonth(gross, p, ctx)).toMatchObject({
      taxableIncome: taxableThisMonth,
      cumulativeTaxableIncome: 40_411_250,
      highRateIncome: 3_648_750,
      ipn: 623_563,
      net: 3_917_437, // 5 000 000 - 425 000 - 34 000 - 623 563
    });
  });

  it("income entirely above the threshold is taxed at 15%", () => {
    // Before: 40 000 000 taxed, withheld 3 676 250 + 15% x 3 237 500 = 4 161 875.
    // After: 44 411 250. Tax: 3 676 250 + 15% x 7 648 750 (= 1 147 312.5 -> 1 147 313) = 4 823 563.
    // This month: 4 823 563 - 4 161 875 = 661 688.
    const ctx: Partial<MonthContext> = { ytdTaxableIncome: 40_000_000, ytdIpnWithheld: 4_161_875 };
    expect(calculateEmployeeMonth(gross, p, ctx)).toMatchObject({
      cumulativeTaxableIncome: 44_411_250,
      highRateIncome: 4_411_250,
      ipn: 661_688,
      net: 3_879_312, // 5 000 000 - 425 000 - 34 000 - 661 688
    });
  });

  it("income that lands exactly on the threshold is still all at 10%", () => {
    // 36 762 500 - 4 411 250 = 32 351 250 taxed before; withheld 10% = 3 235 125.
    const ctx: Partial<MonthContext> = { ytdTaxableIncome: 32_351_250, ytdIpnWithheld: 3_235_125 };
    expect(calculateEmployeeMonth(gross, p, ctx)).toMatchObject({
      cumulativeTaxableIncome: 36_762_500,
      highRateIncome: 0,
      ipn: 441_125,
    });
  });

  it("a month of zero taxable income adds no tax even after the threshold", () => {
    const ctx: Partial<MonthContext> = { ytdTaxableIncome: 40_000_000, ytdIpnWithheld: 4_161_875 };
    expect(calculateEmployeeMonth(100_000, p, ctx)).toMatchObject({
      taxableIncome: 0,
      highRateIncome: 0,
      ipn: 0,
      net: 88_000,
    });
  });

  it("defaults to a fresh year when no context is given", () => {
    expect(calculateEmployeeMonth(300_000, p)).toEqual(
      calculateEmployeeMonth(300_000, p, {
        ytdTaxableIncome: 0,
        ytdIpnWithheld: 0,
        baseDeductionApplied: true,
      }),
    );
  });
});

describe("calculateEmployeeMonth: breakdown lines (for the UI and source links)", () => {
  const result = calculateEmployeeMonth(200_000, p);

  it("lists ОПВ, ВОСМС and ИПН in display order with amounts and bases", () => {
    expect(result.lines.map((l) => [l.id, l.amount, l.base])).toEqual([
      ["opv", 20_000, 200_000],
      ["vosms", 4_000, 200_000],
      ["ipn", 4_625, 46_250],
    ]);
  });

  it("points every line at the rules it used, so the UI can link each to its source", () => {
    const rules = Object.fromEntries(result.lines.map((l) => [l.id, l.ruleIds]));
    expect(rules["opv"]).toEqual(["opv.rate", "opv.cap"]);
    expect(rules["vosms"]).toEqual(["vosms.rate", "vosms.cap"]);
    expect(rules["ipn"]).toEqual(
      expect.arrayContaining(["ipn.rate.base", "ipn.deduction.base.monthly"]),
    );
  });
});

describe("calculateEmployeeMonth: invalid input", () => {
  it.each<[string, number]>([
    ["negative gross", -1],
    ["fractional gross", 100.5],
    ["NaN gross", Number.NaN],
  ])("rejects %s", (_name, gross) => {
    expect(() => calculateEmployeeMonth(gross, p)).toThrow(RangeError);
  });

  it("rejects negative or fractional year-to-date values", () => {
    expect(() => calculateEmployeeMonth(1, p, { ytdTaxableIncome: -1 })).toThrow(RangeError);
    expect(() => calculateEmployeeMonth(1, p, { ytdIpnWithheld: 0.5 })).toThrow(RangeError);
  });

  it("rejects year-to-date tax that exceeds the tax due (inconsistent history)", () => {
    expect(() => calculateEmployeeMonth(200_000, p, { ytdIpnWithheld: 1_000_000 })).toThrow(
      /ytdIpnWithheld/,
    );
  });
});

describe("calculateEmployeeMonth: invariants over many salaries", () => {
  /** Every whole tenge in a window [from, to]. */
  function* range(from: number, to: number) {
    for (let g = from; g <= to; g++) yield g;
  }

  // Windows: everything up to 300 000, plus the neighbourhood of each cap (ВОСМС 1 700 000,
  // ОПВ 4 250 000).
  const windows: Array<[number, number]> = [
    [0, 300_000],
    [1_690_000, 1_710_000],
    [4_240_000, 4_260_000],
  ];

  it("always balances: gross = ОПВ + ВОСМС + ИПН + net, and nothing is negative", () => {
    // Plain comparisons in the loop, a single assertion at the end (expect() in a loop of
    // hundreds of thousands of iterations is slow enough to hit the timeout on slow CI machines).
    const violations: string[] = [];
    for (const [from, to] of windows) {
      for (const gross of range(from, to)) {
        const r = calculateEmployeeMonth(gross, p);
        if (r.opv + r.vosms + r.ipn + r.net !== gross)
          violations.push(`gross ${gross}: unbalanced`);
        if (Math.min(r.opv, r.vosms, r.ipn, r.net, r.taxableIncome) < 0) {
          violations.push(`gross ${gross}: negative amount`);
        }
      }
    }
    expect(violations.slice(0, 5)).toEqual([]);
  });

  it("net pay can fall by at most 1 tenge when gross rises by 1 (rounding artefact)", () => {
    // Each line is rounded to whole tenge, so at some salaries ОПВ and ВОСМС both round up at
    // once: 100 024 -> 100 025 gives net 88 022 -> 88 021. Hand analysis shows the drop is never
    // more than 1. Step 9 (net -> gross) must not assume net is strictly increasing.
    let worstDrop = 0;
    for (const [from, to] of windows) {
      let previous = calculateEmployeeMonth(from, p).net;
      for (const gross of range(from + 1, to)) {
        const net = calculateEmployeeMonth(gross, p).net;
        worstDrop = Math.max(worstDrop, previous - net);
        previous = net;
      }
    }
    expect(worstDrop).toBe(1);
  });

  it("documents the concrete example: gross 100 024 -> 100 025 lowers net by 1", () => {
    expect(calculateEmployeeMonth(100_024, p).net).toBe(88_022);
    expect(calculateEmployeeMonth(100_025, p).net).toBe(88_021);
  });
});

describe("worked example (independent confirmation pending)", () => {
  it.todo(
    "gross 500 000 in 2026: confirm ИПН 31 025 / net 408 975 with the KGD calculator or an accountant",
  );
});
