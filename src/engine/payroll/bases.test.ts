import { describe, expect, it } from "vitest";
import { kz2026 } from "../rules/data/kz-2026";
import { oosmsBase, opvBase, opvrBase, socialTaxBase, soBase, vosmsBase } from "./bases";
import { buildPayrollParams } from "./params";

// 2026: МЗП 85 000, МРП 4 325. Every expected value below is derived by hand from the articles:
//   ОПВ base: gross, capped at 50 МЗП = 4 250 000 (Social Code ст. 249; no minimum for employees)
//   ВОСМС base: gross, capped at 20 МЗП = 1 700 000 (Law 405-V ст. 28 п. 5-2)
//   ООСМС base: gross, capped at 40 МЗП = 3 400 000 (Law 405-V ст. 27 п. 2-2)
//   ОПВР base: gross, at least 1 МЗП = 85 000, at most 50 МЗП = 4 250 000 (ст. 251 п. 2)
//   СО base: (gross - ОПВ), at least 85 000, at most 7 МЗП = 595 000 (ст. 245 п. 1)
//   Social tax base: gross - ОПВ - ВОСМС; if positive but below 14 МРП = 60 550, then 60 550
//   (Tax Code ст. 556 п. 2-3). A gross of 0 means no employment: every base is 0.
const p = buildPayrollParams(kz2026);

describe("opvBase", () => {
  it.each<[number, number]>([
    [0, 0],
    [1, 1],
    [100_000, 100_000],
    [4_250_000, 4_250_000],
    [4_250_001, 4_250_000],
    [9_000_000, 4_250_000],
  ])("gross %d -> %d", (gross, expected) => {
    expect(opvBase(gross, p)).toBe(expected);
  });
});

describe("vosmsBase", () => {
  it.each<[number, number]>([
    [0, 0],
    [100_000, 100_000],
    [1_700_000, 1_700_000],
    [1_700_001, 1_700_000],
  ])("gross %d -> %d", (gross, expected) => {
    expect(vosmsBase(gross, p)).toBe(expected);
  });
});

describe("oosmsBase", () => {
  it.each<[number, number]>([
    [0, 0],
    [100_000, 100_000],
    [3_400_000, 3_400_000],
    [3_400_001, 3_400_000],
  ])("gross %d -> %d", (gross, expected) => {
    expect(oosmsBase(gross, p)).toBe(expected);
  });
});

describe("opvrBase (floor at 1 МЗП, cap at 50 МЗП)", () => {
  it.each<[number, number]>([
    [0, 0], // no employment, no charge
    [1, 85_000],
    [84_999, 85_000],
    [85_000, 85_000],
    [100_000, 100_000],
    [4_250_000, 4_250_000],
    [4_250_001, 4_250_000],
    [9_000_000, 4_250_000],
  ])("gross %d -> %d", (gross, expected) => {
    expect(opvrBase(gross, p)).toBe(expected);
  });
});

describe("soBase (gross - ОПВ, floor at 1 МЗП, cap at 7 МЗП)", () => {
  it.each<[string, number, number, number]>([
    ["ordinary", 100_000, 10_000, 90_000],
    ["below the floor is lifted to 1 МЗП", 80_000, 8_000, 85_000],
    ["exactly at the floor", 150_000, 65_000, 85_000],
    ["just above the floor", 94_445, 9_444, 85_001],
    ["above the cap is cut to 7 МЗП", 700_000, 70_000, 595_000],
    ["exactly at the cap", 660_000, 65_000, 595_000],
    ["no employment", 0, 0, 0],
  ])("%s: gross %d, ОПВ %d -> %d", (_name, gross, opv, expected) => {
    expect(soBase(gross, opv, p)).toBe(expected);
  });
});

describe("socialTaxBase (gross - ОПВ - ВОСМС, floor at 14 МРП)", () => {
  it.each<[string, number, number, number, number]>([
    ["ordinary", 100_000, 10_000, 2_000, 88_000],
    ["below the 14 МРП floor is lifted to 60 550", 60_000, 6_000, 1_200, 60_550],
    ["exactly at the floor", 60_550, 0, 0, 60_550],
    ["one below the floor", 60_549, 0, 0, 60_550],
    ["one above the floor", 60_551, 0, 0, 60_551],
    ["no employment", 0, 0, 0, 0],
  ])("%s: gross %d, ОПВ %d, ВОСМС %d -> %d", (_name, gross, opv, vosms, expected) => {
    expect(socialTaxBase(gross, opv, vosms, p)).toBe(expected);
  });

  it("skips the floor in the month of hiring or dismissal (Tax Code ст. 556 п. 3)", () => {
    expect(socialTaxBase(60_000, 6_000, 1_200, p, { minimumBaseApplies: false })).toBe(52_800);
  });
});

describe("input validation", () => {
  it.each<[string, number]>([
    ["negative", -1],
    ["fractional", 100.5],
    ["NaN", Number.NaN],
    ["infinite", Number.POSITIVE_INFINITY],
  ])("every base rejects a %s gross", (_name, gross) => {
    expect(() => opvBase(gross, p)).toThrow(RangeError);
    expect(() => vosmsBase(gross, p)).toThrow(RangeError);
    expect(() => oosmsBase(gross, p)).toThrow(RangeError);
    expect(() => opvrBase(gross, p)).toThrow(RangeError);
    expect(() => soBase(gross, 0, p)).toThrow(RangeError);
    expect(() => socialTaxBase(gross, 0, 0, p)).toThrow(RangeError);
  });
});
