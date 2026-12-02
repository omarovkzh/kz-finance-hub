import { describe, expect, it } from "vitest";
import { formatRate } from "./formatRate";

describe("formatRate (basis points -> percent text, decimal comma)", () => {
  it.each<[number, string]>([
    [1_000, "10"],
    [1_500, "15"],
    [200, "2"],
    [350, "3,5"],
    [125, "1,25"],
    [5, "0,05"],
    [10_000, "100"],
    [0, "0"],
  ])("%d bp -> %s", (basisPoints, expected) => {
    expect(formatRate(basisPoints)).toBe(expected);
  });

  it.each<[string, number]>([
    ["negative", -1],
    ["fractional", 1.5],
    ["NaN", Number.NaN],
  ])("rejects %s", (_name, basisPoints) => {
    expect(() => formatRate(basisPoints)).toThrow(RangeError);
  });
});
