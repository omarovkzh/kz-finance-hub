import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { MAX_AMOUNT } from "../parse/parseAmount";
import { kz2026 } from "../rules/data/kz-2026";
import { calculateEmployeeMonth } from "./employee";
import { calculateFromNet } from "./netToGross";
import { buildPayrollParams } from "./params";
import type { MonthContext } from "./types";

// Net -> gross is the inverse of the employee-side calculation. Facts it relies on (proved by
// hand in the comments below and pinned by tests in this file):
//   * Raising gross by 1 tenge lowers net by at most 1 (ОПВ and ВОСМС can both round up at once).
//   * Raising gross by 1 tenge raises net by at most 1 (ОПВ and ВОСМС never decrease, and ИПН
//     cannot grow faster than the taxable base). So net never skips a value: EVERY target up to
//     the largest reachable net is hit exactly, and there is no "closest match" case.
//   * Rounding makes net flat or dipping in places, so several gross values can give the same
//     net (147 444 and 147 445 both give 129 751). We return the SMALLEST gross.
const p = buildPayrollParams(kz2026);
const netAt = (gross: number, context: Partial<MonthContext> = {}) =>
  calculateEmployeeMonth(gross, p, context).net;

describe("calculateFromNet: hand-derived values (inverse of the step 7 table)", () => {
  it.each<[string, number, number]>([
    ["zero", 0, 0],
    ["low salary, no tax (100 000 -> 88 000)", 88_000, 100_000],
    [
      "exact boundary where taxable income reaches 0 (147 443 -> 129 750; 147 442 gives 129 749)",
      129_750,
      147_443,
    ],
    ["plateau: 147 444 and 147 445 both give 129 751, the smaller is returned", 129_751, 147_444],
    ["salary 200 000", 171_375, 200_000],
    ["salary 300 000", 250_575, 300_000],
    ["capped salary 5 000 000 (4 999 999 gives 4 099 874)", 4_099_875, 5_000_000],
  ])("%s", (_name, net, expectedGross) => {
    const result = calculateFromNet(net, p);
    expect(result).toMatchObject({ ok: true, gross: expectedGross });
  });

  it("without the base deduction: net 158 400 needs gross 200 000", () => {
    const result = calculateFromNet(158_400, p, { baseDeductionApplied: false });
    expect(result).toMatchObject({ ok: true, gross: 200_000 });
  });

  it("with earlier months of the year (15% tier crossing): net 3 917 437 needs gross 4 999 999", () => {
    // Hand check, context ytd taxable 36 000 000 / ИПН 3 600 000:
    //   gross 4 999 999 -> taxable 4 411 249 -> cumulative 40 411 249 -> tax 3 676 250 + 547 312
    //   (15% x 3 648 749 = 547 312.35) = 4 223 562 -> this month 623 562 -> net 3 917 437.
    //   gross 4 999 998 -> net 3 917 436. Gross 5 000 000 gives 3 917 437 too (plateau).
    const result = calculateFromNet(3_917_437, p, {
      ytdTaxableIncome: 36_000_000,
      ytdIpnWithheld: 3_600_000,
    });
    expect(result).toMatchObject({ ok: true, gross: 4_999_999 });
  });

  it("returns the full month result for the gross it found", () => {
    const result = calculateFromNet(250_575, p);
    if (!result.ok) throw new Error("expected a result");
    expect(result.result.gross).toBe(300_000);
    expect(result.result.net).toBe(250_575);
    expect(result.result.employerTotalCost).toBe(348_840);
  });
});

describe("calculateFromNet: limits and invalid input", () => {
  it("reports a target that no allowed gross can reach", () => {
    expect(calculateFromNet(MAX_AMOUNT, p)).toEqual({ ok: false, reason: "net_too_large" });
  });

  it("handles the largest reachable net", () => {
    const largest = netAt(MAX_AMOUNT);
    const result = calculateFromNet(largest, p);
    if (!result.ok) throw new Error("expected a result");
    expect(netAt(result.gross)).toBe(largest);
    expect(result.gross).toBeLessThanOrEqual(MAX_AMOUNT);
  });

  it.each<[string, number]>([
    ["negative", -1],
    ["fractional", 100.5],
    ["NaN", Number.NaN],
    ["infinite", Number.POSITIVE_INFINITY],
  ])("rejects a %s target", (_name, net) => {
    expect(() => calculateFromNet(net, p)).toThrow(RangeError);
  });
});

describe("net as a function of gross: step size", () => {
  const windows: Array<[number, number]> = [
    [0, 300_000],
    [1_690_000, 1_710_000],
    [4_240_000, 4_260_000],
  ];

  it("raising gross by 1 changes net by at most +1 and at least -1, so no net value is skipped", () => {
    let biggestRise = 0;
    let biggestDrop = 0;
    for (const [from, to] of windows) {
      let previous = netAt(from);
      for (let gross = from + 1; gross <= to; gross++) {
        const net = netAt(gross);
        biggestRise = Math.max(biggestRise, net - previous);
        biggestDrop = Math.max(biggestDrop, previous - net);
        previous = net;
      }
    }
    expect(biggestRise).toBe(1);
    expect(biggestDrop).toBe(1);
  });

  it("also holds across the 10% -> 15% threshold with earlier months supplied", () => {
    const context = { ytdTaxableIncome: 36_000_000, ytdIpnWithheld: 3_600_000 };
    let biggestRise = 0;
    let biggestDrop = 0;
    let previous = netAt(4_990_000, context);
    for (let gross = 4_990_001; gross <= 5_010_000; gross++) {
      const net = netAt(gross, context);
      biggestRise = Math.max(biggestRise, net - previous);
      biggestDrop = Math.max(biggestDrop, previous - net);
      previous = net;
    }
    expect(biggestRise).toBeLessThanOrEqual(1);
    expect(biggestDrop).toBeLessThanOrEqual(1);
  });
});

describe("calculateFromNet: agrees with an exhaustive oracle", () => {
  /**
   * Independent oracle: walk every gross in [from, to] once and remember the smallest gross for
   * each net. Then check calculateFromNet for targets taken from the middle of the window (a
   * margin of 200 on each side guarantees the smallest gross is inside the window).
   */
  function checkWindow(
    from: number,
    to: number,
    step: number,
    context: Partial<MonthContext> = {},
  ) {
    const margin = 200;
    const smallestGross = new Map<number, number>();
    for (let gross = from; gross <= to; gross++) {
      const net = netAt(gross, context);
      if (!smallestGross.has(net)) smallestGross.set(net, gross);
    }
    const violations: string[] = [];
    let checked = 0;
    for (const [net, expected] of smallestGross) {
      if (expected < from + margin || expected > to - margin) continue;
      if (checked++ % step !== 0) continue;
      const result = calculateFromNet(net, p, context);
      if (!result.ok || result.gross !== expected) {
        violations.push(`net ${net}: expected gross ${expected}, got ${JSON.stringify(result)}`);
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(violations.slice(0, 5)).toEqual([]);
  }

  it("small salaries (up to 150 000: floors, deduction boundary)", () => {
    checkWindow(0, 150_000, 6);
  });

  it("mid salaries (sampled up to 600 000)", () => {
    checkWindow(150_000, 600_000, 41);
  });

  it("around the ВОСМС cap (1 700 000)", () => {
    checkWindow(1_650_000, 1_750_000, 9);
  });

  it("around the ОПВ cap (4 250 000)", () => {
    checkWindow(4_200_000, 4_300_000, 9);
  });

  it("without the base deduction", () => {
    checkWindow(0, 200_000, 11, { baseDeductionApplied: false });
  });

  it("around the 15% threshold with earlier months supplied", () => {
    checkWindow(4_900_000, 5_100_000, 9, {
      ytdTaxableIncome: 36_000_000,
      ytdIpnWithheld: 3_600_000,
    });
  });
});

describe("calculateFromNet: round trip (property based)", () => {
  it("net(gross) -> gross' never exceeds gross and reproduces the same net", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2_000_000_000 }), (gross) => {
        const net = netAt(gross);
        const found = calculateFromNet(net, p);
        if (!found.ok) return false;
        return found.gross <= gross && netAt(found.gross) === net && found.result.net === net;
      }),
      { numRuns: 500 },
    );
  });

  it("the gross found is the smallest: the 64 values below it give a different net", () => {
    fc.assert(
      fc.property(fc.integer({ min: 100, max: 100_000_000 }), (gross) => {
        const net = netAt(gross);
        const found = calculateFromNet(net, p);
        if (!found.ok) return false;
        for (let g = Math.max(0, found.gross - 64); g < found.gross; g++) {
          if (netAt(g) === net) return false;
        }
        return true;
      }),
      { numRuns: 300 },
    );
  });

  it("works for targets above the 15% threshold with earlier months", () => {
    const context = { ytdTaxableIncome: 40_000_000, ytdIpnWithheld: 4_161_875 };
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000_000 }), (gross) => {
        const net = netAt(gross, context);
        const found = calculateFromNet(net, p, context);
        return found.ok && found.gross <= gross && netAt(found.gross, context) === net;
      }),
      { numRuns: 300 },
    );
  });
});
