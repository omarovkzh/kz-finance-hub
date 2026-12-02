import { describe, expect, it } from "vitest";
import { MAX_AMOUNT, parseAmount } from "./parseAmount";

const NBSP = " ";
const NARROW_NBSP = " ";
const THIN = " ";

describe("parseAmount: accepted input", () => {
  it.each<[string, string, number, boolean]>([
    // [description, input, expected tenge, expected `rounded`]
    ["zero", "0", 0, false],
    ["several zeros", "00", 0, false],
    ["plain digits", "500000", 500000, false],
    ["leading zero", "0500", 500, false],
    ["space as thousands separator", "500 000", 500000, false],
    ["non-breaking space (what browsers and Excel paste)", `500${NBSP}000`, 500000, false],
    ["narrow no-break space (ru typography)", `500${NARROW_NBSP}000`, 500000, false],
    ["thin space", `500${THIN}000`, 500000, false],
    ["several groups", "1 234 567", 1234567, false],
    ["leading and trailing spaces", "  500000  ", 500000, false],
    ["surrounding tab and newline", "\t500000\n", 500000, false],
    ["decimal comma (ru/kk keyboards)", "500000,5", 500001, true],
    ["decimal dot", "500000.5", 500001, true],
    ["fraction below half rounds down", "500000,4", 500000, true],
    ["two decimals, below half", "500000,49", 500000, true],
    ["two decimals, exactly half rounds up", "500000,50", 500001, true],
    ["zero fraction is not a rounding", "500000,0", 500000, false],
    ["zero fractions are not a rounding", "500000,00", 500000, false],
    ["grouped with decimal", "500 000,75", 500001, true],
    ["zero with small fraction", "0,4", 0, true],
    ["zero with half", "0,5", 1, true],
    ["grouped number with three fraction digits is a decimal", "1 234,567", 1235, true],
    ["four-digit integer with three fraction digits is a decimal", "1000,123", 1000, true],
    ["exactly the maximum", String(MAX_AMOUNT), MAX_AMOUNT, false],
    ["rounds up to exactly the maximum", "99999999999,5", MAX_AMOUNT, true],
    ["just below the maximum with a fraction", "99999999999,4", 99999999999, true],
  ])("%s: %j", (_name, input, value, rounded) => {
    expect(parseAmount(input)).toEqual({ ok: true, value, rounded });
  });
});

describe("parseAmount: rejected input", () => {
  it.each<[string, string, string]>([
    // [description, input, expected reason]
    ["empty string", "", "empty"],
    ["only spaces", "   ", "empty"],
    ["only a no-break space", NBSP, "empty"],

    ["negative", "-1", "negative"],
    ["negative salary", "-500000", "negative"],
    ["unicode minus sign", "−500000", "negative"],
    ["en dash used as minus", "–5", "negative"],
    ["negative zero", "-0", "negative"],
    ["negative grouped", "-500 000", "negative"],
    ["negative decimal", "-0,5", "negative"],
    ["negative and too large is still negative", "-100000000001", "negative"],

    ["letters", "abc", "not_a_number"],
    ["digits then letters", "12abc", "not_a_number"],
    ["currency text", "5 000 тг", "not_a_number"],
    ["currency symbol", "500000₸", "not_a_number"],
    ["scientific notation", "1e5", "not_a_number"],
    ["scientific notation, capital E", "1E5", "not_a_number"],
    ["Infinity", "Infinity", "not_a_number"],
    ["NaN", "NaN", "not_a_number"],
    ["hex", "0x10", "not_a_number"],
    ["explicit plus sign", "+500", "not_a_number"],
    ["trailing comma", "500,", "not_a_number"],
    ["trailing dot", "500.", "not_a_number"],
    ["leading comma", ",5", "not_a_number"],
    ["leading dot", ".5", "not_a_number"],
    ["lone minus", "-", "not_a_number"],
    ["lone unicode minus", "−", "not_a_number"],
    ["wrong grouping: group of four", "50 0000", "not_a_number"],
    ["wrong grouping: group of two", "5 00 000", "not_a_number"],
    ["single digits separated by space", "1 2", "not_a_number"],
    ["Arabic-Indic digits", "٥٠٠", "not_a_number"],
    ["underscore separator", "5_000", "not_a_number"],
    ["tab inside the number", "500\t000", "not_a_number"],
    ["space inside the fraction", "500000, 5", "not_a_number"],

    ["thousands comma with decimal dot", "1,234.5", "ambiguous"],
    ["thousands dot with decimal comma", "1.234,5", "ambiguous"],
    ["dot repeated", "1.234.567", "ambiguous"],
    ["comma repeated", "1,234,567", "ambiguous"],
    ["one comma and three digits looks like a thousands separator", "500,000", "ambiguous"],
    ["one dot and three digits looks like a thousands separator", "500.000", "ambiguous"],
    ["three digits after zero", "0,125", "ambiguous"],

    ["just over the maximum", "100000000001", "too_large"],
    ["one trillion", "1000000000000", "too_large"],
    ["beyond safe integer range", "99999999999999999999999999", "too_large"],
    ["rounds up past the maximum", "100000000000,5", "too_large"],
    ["grouped trillion", "5 000 000 000 000", "too_large"],
  ])("%s: %j -> %s", (_name, input, reason) => {
    expect(parseAmount(input)).toEqual({ ok: false, reason });
  });
});

describe("parseAmount: invariants", () => {
  it("returns a safe integer for every accepted input", () => {
    for (const input of ["0", "1", "500 000", "99999999999,9", String(MAX_AMOUNT)]) {
      const result = parseAmount(input);
      expect(result.ok).toBe(true);
      if (result.ok) expect(Number.isSafeInteger(result.value)).toBe(true);
    }
  });

  it("keeps the maximum small enough for money math (basis points x amount stays below 2^53)", () => {
    // Step 6 multiplies amounts by rates in basis points (at most 10 000). The engine also uses
    // BigInt, but the input cap itself should not rely on that.
    const MAX_BASIS_POINTS = 10_000;
    expect(MAX_AMOUNT * MAX_BASIS_POINTS).toBeLessThan(Number.MAX_SAFE_INTEGER);
  });

  it("never throws, whatever the text", () => {
    const nasty = ["\u0000", "😀", "9".repeat(10_000), "1,".repeat(1000), " ".repeat(500)];
    for (const input of nasty) expect(() => parseAmount(input)).not.toThrow();
  });
});
