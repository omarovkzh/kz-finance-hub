import { describe, expect, it } from "vitest";
import { applyRate, clamp, mulDivRound, percentToBasisPoints } from "./money";

describe("mulDivRound (integer a * n / d, rounded half up)", () => {
  it.each<[string, number, number, number, number]>([
    // [description, amount, numerator, denominator, expected]
    ["exact result", 100_000, 350, 10_000, 3_500],
    ["zero amount", 0, 350, 10_000, 0],
    ["zero numerator", 500, 0, 10_000, 0],
    ["exactly half rounds up (2.5)", 5, 1, 2, 3],
    ["exactly half rounds up (0.5)", 1, 1, 2, 1],
    ["exactly half rounds up (3.5)", 7, 1, 2, 4],
    ["below half rounds down (0.333)", 1, 1, 3, 0],
    ["above half rounds up (0.667)", 2, 1, 3, 1],
    ["large amount", 100_000_000_000, 1_500, 10_000, 15_000_000_000],
    ["large exact", 1_000_000_000_000_000, 3, 2, 1_500_000_000_000_000],
  ])("%s: %d * %d / %d = %d", (_name, amount, numerator, denominator, expected) => {
    expect(mulDivRound(amount, numerator, denominator)).toBe(expected);
  });

  it("is exact where plain floating point would lose digits", () => {
    // 9 007 199 254 740 991 * 9 999 = 90 062 985 348 155 169 009 (far above 2^53).
    // Divided by 10 000: 9 006 298 534 815 516.9009, which rounds to ...517.
    expect(mulDivRound(Number.MAX_SAFE_INTEGER, 9_999, 10_000)).toBe(9_006_298_534_815_517);
  });

  it.each<[string, number, number, number]>([
    ["negative amount", -1, 1, 1],
    ["negative numerator", 1, -1, 1],
    ["fractional amount", 1.5, 1, 1],
    ["fractional numerator", 1, 1.5, 1],
    ["zero denominator", 1, 1, 0],
    ["negative denominator", 1, 1, -1],
    ["NaN amount", Number.NaN, 1, 1],
    ["infinite amount", Number.POSITIVE_INFINITY, 1, 1],
    ["unsafe integer amount", 2 ** 53, 1, 1],
    ["result beyond the safe range", Number.MAX_SAFE_INTEGER, 2, 1],
  ])("rejects %s", (_name, amount, numerator, denominator) => {
    expect(() => mulDivRound(amount, numerator, denominator)).toThrow(RangeError);
  });
});

describe("percentToBasisPoints", () => {
  it.each<[number, number]>([
    [10, 1_000],
    [3.5, 350],
    [1.8, 180],
    [0.01, 1],
    [12.34, 1_234],
    [100, 10_000],
    // Classic floating-point traps: 0.07 * 100 = 7.000000000000001, 1.15 * 100 = 114.99999999999999
    [0.07, 7],
    [1.15, 115],
  ])("%d%% = %d basis points", (percent, expected) => {
    expect(percentToBasisPoints(percent)).toBe(expected);
  });

  it.each<[string, number]>([
    ["three decimals", 3.505],
    ["negative", -1],
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
  ])("rejects %s", (_name, percent) => {
    expect(() => percentToBasisPoints(percent)).toThrow(RangeError);
  });
});

describe("applyRate (amount x basis points)", () => {
  it.each<[string, number, number, number]>([
    ["10% of 500 000", 500_000, 1_000, 50_000],
    ["3.5% of 85 000 (ОПВР on the minimum wage)", 85_000, 350, 2_975],
    ["5% of 595 000 (СО at the cap)", 595_000, 500, 29_750],
    ["10% of 4 250 000 (ОПВ at the cap)", 4_250_000, 1_000, 425_000],
    ["2% of 1 700 000 (ВОСМС at the cap)", 1_700_000, 200, 34_000],
    ["3.5% of 1 tenge is 0.035, rounds to 0", 1, 350, 0],
    ["3.5% of 15 tenge is 0.525, rounds to 1", 15, 350, 1],
  ])("%s", (_name, amount, basisPoints, expected) => {
    expect(applyRate(amount, basisPoints)).toBe(expected);
  });
});

describe("clamp", () => {
  it.each<[number, number, number, number]>([
    [5, 10, 20, 10],
    [15, 10, 20, 15],
    [25, 10, 20, 20],
    [10, 10, 20, 10],
    [20, 10, 20, 20],
  ])("clamp(%d, %d, %d) = %d", (value, min, max, expected) => {
    expect(clamp(value, min, max)).toBe(expected);
  });

  it("rejects min greater than max", () => {
    expect(() => clamp(1, 20, 10)).toThrow(RangeError);
  });
});
