import { describe, expect, it } from "vitest";
import { kz2026 } from "../rules/data/kz-2026";
import { calculateEmployeeMonth } from "./employee";
import { calculateEmployerMonth } from "./employer";
import { calculateMonth } from "./month";
import { buildPayrollParams } from "./params";

// 2026: МЗП 85 000, МРП 4 325. Employer charges (all on top of gross):
//   ОПВР   3.5% of gross, base at least 85 000, at most 4 250 000      (Social Code ст. 251)
//   СО     5% of (gross - ОПВ), base at least 85 000, at most 595 000  (ст. 244, 245)
//   ООСМС  3% of gross, base at most 3 400 000                         (Law 405-V ст. 27)
//   Social tax 6% of (gross - ОПВ - ВОСМС), base at least 60 550 (14 МРП) when positive
//                                                                      (Tax Code ст. 556, 557)
// Total employer cost = gross + the four charges (ОПВ, ВОСМС and ИПН are inside gross).
// Every expected number was worked out by hand. The gross-500 000 example is NOT used here: it
// stays a todo until an independent source confirms it (see the end of this file).
const p = buildPayrollParams(kz2026);

interface Expected {
  opvr: number;
  so: number;
  oosms: number;
  socialTax: number;
  totalCost: number;
}

describe("calculateEmployerMonth", () => {
  it.each<[string, number, Expected]>([
    [
      "no employment: nothing is charged, not even the minimum bases",
      0,
      { opvr: 0, so: 0, oosms: 0, socialTax: 0, totalCost: 0 },
    ],
    [
      // ОПВ 10 000, ВОСМС 2 000. ОПВР 3.5% x 100 000. СО 5% x 90 000. ООСМС 3% x 100 000.
      // Social tax 6% x 88 000.
      "salary 100 000",
      100_000,
      { opvr: 3_500, so: 4_500, oosms: 3_000, socialTax: 5_280, totalCost: 116_280 },
    ],
    [
      // ОПВ 30 000, ВОСМС 6 000. СО base 270 000, social tax base 264 000.
      "salary 300 000",
      300_000,
      { opvr: 10_500, so: 13_500, oosms: 9_000, socialTax: 15_840, totalCost: 348_840 },
    ],
    [
      // ОПВ 8 500, ВОСМС 1 700. СО base 76 500 is below the floor, so 85 000 x 5%.
      // Social tax base 74 800 is above 60 550.
      "minimum wage 85 000: СО floor applies",
      85_000,
      { opvr: 2_975, so: 4_250, oosms: 2_550, socialTax: 4_488, totalCost: 99_263 },
    ],
    [
      // ОПВ 5 000, ВОСМС 1 000. ОПВР and СО lifted to 85 000 bases. Social tax base 44 000 is
      // below 60 550, so 60 550 x 6% = 3 633.
      "salary 50 000 below the minimum wage: all floors apply",
      50_000,
      { opvr: 2_975, so: 4_250, oosms: 1_500, socialTax: 3_633, totalCost: 62_358 },
    ],
    [
      // СО base 630 000 is cut to 595 000 (7 МЗП). Social tax base 616 000.
      "salary 700 000: СО cap applies",
      700_000,
      { opvr: 24_500, so: 29_750, oosms: 21_000, socialTax: 36_960, totalCost: 812_210 },
    ],
    [
      // ОПВР base cut to 4 250 000, СО to 595 000, ООСМС to 3 400 000.
      // Social tax is NOT capped: 6% x (5 000 000 - 425 000 - 34 000 = 4 541 000).
      "salary 5 000 000: ОПВР, СО and ООСМС caps apply, social tax has no cap",
      5_000_000,
      { opvr: 148_750, so: 29_750, oosms: 102_000, socialTax: 272_460, totalCost: 5_552_960 },
    ],
    [
      // Every line rounds half up on its own: 3 500.035 -> 3 500, 4 500.05 -> 4 500,
      // 3 000.03 -> 3 000, 5 280.06 -> 5 280.
      "salary 100 001: lines round independently",
      100_001,
      { opvr: 3_500, so: 4_500, oosms: 3_000, socialTax: 5_280, totalCost: 116_281 },
    ],
  ])("%s", (_name, gross, expected) => {
    const employee = calculateEmployeeMonth(gross, p);
    expect(calculateEmployerMonth(gross, p, employee)).toMatchObject(expected);
  });

  it("skips the 14 МРП social-tax floor in the month of hiring or dismissal (ст. 556 п. 3)", () => {
    // Salary 50 000: social tax on 44 000 is 2 640 instead of 3 633. Other charges unchanged.
    const employee = calculateEmployeeMonth(50_000, p);
    expect(
      calculateEmployerMonth(50_000, p, employee, { isHireOrDismissalMonth: true }),
    ).toMatchObject({ opvr: 2_975, so: 4_250, oosms: 1_500, socialTax: 2_640, totalCost: 61_365 });
  });

  it("lists the four charges in display order with bases and rule ids for source links", () => {
    const employee = calculateEmployeeMonth(100_000, p);
    const { lines } = calculateEmployerMonth(100_000, p, employee);
    expect(lines.map((l) => [l.id, l.amount, l.base])).toEqual([
      ["opvr", 3_500, 100_000],
      ["so", 4_500, 90_000],
      ["oosms", 3_000, 100_000],
      ["socialTax", 5_280, 88_000],
    ]);
    const rules = Object.fromEntries(lines.map((l) => [l.id, l.ruleIds]));
    expect(rules["opvr"]).toEqual(["opvr.rate", "opvr.min", "opvr.cap"]);
    expect(rules["so"]).toEqual(["so.rate", "so.min", "so.cap"]);
    expect(rules["oosms"]).toEqual(["oosms.rate", "oosms.cap"]);
    expect(rules["socialTax"]).toEqual(["socialTax.rate", "socialTax.minBase"]);
  });

  it.each<[string, number]>([
    ["negative gross", -1],
    ["fractional gross", 100.5],
    ["NaN gross", Number.NaN],
  ])("rejects %s", (_name, gross) => {
    expect(() => calculateEmployerMonth(gross, p, { opv: 0, vosms: 0 })).toThrow(RangeError);
  });
});

describe("calculateMonth: employee and employer sides together", () => {
  it("salary 300 000: net 250 575, employer cost 348 840", () => {
    const result = calculateMonth(300_000, p);
    expect(result.net).toBe(250_575);
    expect(result.employerTotalCost).toBe(348_840);
    expect(result.employee.ipn).toBe(13_425);
    expect(result.employer.socialTax).toBe(15_840);
  });

  it("passes the context through (no base deduction -> more ИПН, same employer charges)", () => {
    const withDeduction = calculateMonth(200_000, p);
    const without = calculateMonth(200_000, p, { baseDeductionApplied: false });
    expect(without.net).toBe(158_400);
    expect(without.employer).toEqual(withDeduction.employer);
  });

  it("passes the hire/dismissal flag through to the social-tax floor", () => {
    const result = calculateMonth(50_000, p, { isHireOrDismissalMonth: true });
    expect(result.employer.socialTax).toBe(2_640);
  });
});

describe("calculateMonth: invariants over many salaries", () => {
  function* range(from: number, to: number) {
    for (let g = from; g <= to; g++) yield g;
  }
  // Every tenge up to 300 000, plus the neighbourhood of each cap:
  // СО (gross about 661 000), ООСМС (3 400 000), ОПВР and ОПВ (4 250 000).
  const windows: Array<[number, number]> = [
    [0, 300_000],
    [655_000, 670_000],
    [3_390_000, 3_410_000],
    [4_240_000, 4_260_000],
  ];

  it("cash-flow identity: employer cost = net + every charge paid to the state", () => {
    // Plain comparisons inside the loop, one assertion at the end: calling expect() hundreds of
    // thousands of times is slow enough to hit the test timeout on a slower CI machine.
    const violations: string[] = [];
    for (const [from, to] of windows) {
      for (const gross of range(from, to)) {
        const { employee: e, employer: r, net, employerTotalCost } = calculateMonth(gross, p);
        const charges = e.opv + e.vosms + e.ipn + r.opvr + r.so + r.oosms + r.socialTax;
        if (employerTotalCost !== net + charges)
          violations.push(`gross ${gross}: cost != net + charges`);
        if (employerTotalCost !== gross + r.opvr + r.so + r.oosms + r.socialTax) {
          violations.push(`gross ${gross}: cost != gross + employer charges`);
        }
      }
    }
    expect(violations.slice(0, 5)).toEqual([]);
  });

  it("every charge stays within bounds worked out by hand from the floors and caps", () => {
    // Floors: ОПВР 85 000 x 3.5% = 2 975, СО 85 000 x 5% = 4 250, social tax 60 550 x 6% = 3 633.
    // Caps: ОПВР 4 250 000 x 3.5% = 148 750, СО 595 000 x 5% = 29 750, ООСМС 3 400 000 x 3% = 102 000.
    const violations: string[] = [];
    for (const [from, to] of windows) {
      for (const gross of range(from, to)) {
        const r = calculateMonth(gross, p).employer;
        if (gross > 0 && (r.opvr < 2_975 || r.so < 4_250 || r.socialTax < 3_633)) {
          violations.push(`gross ${gross}: below a floor (${r.opvr}, ${r.so}, ${r.socialTax})`);
        }
        if (r.opvr > 148_750 || r.so > 29_750 || r.oosms > 102_000) {
          violations.push(`gross ${gross}: above a cap (${r.opvr}, ${r.so}, ${r.oosms})`);
        }
      }
    }
    expect(violations.slice(0, 5)).toEqual([]);
  });

  it("employer cost is never below gross", () => {
    for (const gross of range(0, 5_000)) {
      expect(calculateMonth(gross, p).employerTotalCost).toBeGreaterThanOrEqual(gross);
    }
  });
});

describe("worked example (independent confirmation pending)", () => {
  it.todo(
    "gross 500 000 in 2026: confirm ОПВР 17 500, СО 22 500, ООСМС 15 000, social tax 26 400, total 581 400 with an accountant",
  );
});
