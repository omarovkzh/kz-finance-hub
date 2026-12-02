import { describe, expect, it } from "vitest";
import { MAX_AMOUNT, parseAmount } from "@/engine";
import { formatAmount } from "./formatAmount";

const NBSP = " ";

describe("formatAmount", () => {
  it.each<[number, string]>([
    [0, "0"],
    [7, "7"],
    [999, "999"],
    [1_000, `1${NBSP}000`],
    [12_345, `12${NBSP}345`],
    [500_000, `500${NBSP}000`],
    [1_234_567, `1${NBSP}234${NBSP}567`],
    [36_762_500, `36${NBSP}762${NBSP}500`],
    [MAX_AMOUNT, `100${NBSP}000${NBSP}000${NBSP}000`],
  ])("%d -> %j", (value, expected) => {
    expect(formatAmount(value)).toBe(expected);
  });

  it("groups with a no-break space, so a number never wraps in the middle", () => {
    expect(formatAmount(1_234_567)).not.toContain(" ");
  });

  it("is the same everywhere: it does not depend on Intl or the browser's locale data", () => {
    // Node prints Kazakh numbers as "500 000" but some browsers print "500,000". We avoid Intl.
    expect(formatAmount(500_000)).toBe(`500${NBSP}000`);
  });

  it("round-trips with parseAmount: what we print, users can type back", () => {
    for (const value of [0, 1, 999, 1_000, 500_000, 1_234_567, MAX_AMOUNT]) {
      expect(parseAmount(formatAmount(value))).toEqual({ ok: true, value, rounded: false });
    }
  });

  it.each<[string, number]>([
    ["negative", -1],
    ["fractional", 1.5],
    ["NaN", Number.NaN],
    ["infinite", Number.POSITIVE_INFINITY],
  ])("rejects %s", (_name, value) => {
    expect(() => formatAmount(value)).toThrow(RangeError);
  });
});
