/**
 * Money primitives for the engine. Pure: no UI imports.
 *
 * Conventions (documented in CLAUDE.md):
 * - Money is a whole number of tenge. No floating-point money, ever.
 * - Rates are integer basis points (1% = 100 bp, 3.5% = 350 bp).
 * - Every multiplication goes through `mulDivRound`, which uses BigInt internally, so
 *   `amount x rate` cannot overflow or lose digits however large the amount is.
 * - Rounding policy: half up, applied once per calculated line. This is an unverified assumption
 *   (`rounding.wholeTenge` in the rules data, flagged "needs_accountant").
 */

/** Whole tenge. A type alias (not a branded type) to keep the engine easy to read and test. */
export type Tenge = number;

/** 100% expressed in basis points. */
export const BASIS_POINTS_PER_WHOLE = 10_000;

const HUNDREDTHS_PER_WHOLE = 100;
const FLOAT_TOLERANCE = 1e-9;

export function assertNonNegativeSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative whole number, got ${value}`);
  }
}

/**
 * round_half_up(amount * numerator / denominator), computed exactly.
 * All arguments are non-negative whole numbers; the denominator is positive.
 *
 * Trick: floor((2n + d) / 2d) equals round-half-up(n / d) for non-negative integers, and BigInt
 * division is exact, so there is no float step to drift.
 */
export function mulDivRound(amount: number, numerator: number, denominator: number): number {
  assertNonNegativeSafeInteger(amount, "amount");
  assertNonNegativeSafeInteger(numerator, "numerator");
  assertNonNegativeSafeInteger(denominator, "denominator");
  if (denominator === 0) throw new RangeError("denominator must be positive");

  const product = BigInt(amount) * BigInt(numerator);
  const divisor = BigInt(denominator);
  const result = (2n * product + divisor) / (2n * divisor);

  if (result > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("result does not fit in a safe integer");
  }
  return Number(result);
}

/**
 * Converts a value with at most 2 decimals (3.5, 0.3, 1.4) to integer hundredths (350, 30, 140).
 * Fixes float traps such as 1.15 * 100 = 114.99999999999999 by rounding, then checks that the
 * rounding changed nothing material, so a value with 3 decimals is rejected instead of cut.
 */
export function toHundredths(value: number, label = "value"): number {
  const scaled = value * HUNDREDTHS_PER_WHOLE;
  const rounded = Math.round(scaled);
  if (!Number.isFinite(value) || value < 0 || Math.abs(scaled - rounded) > FLOAT_TOLERANCE) {
    throw new RangeError(
      `${label} must be a non-negative number with at most 2 decimals, got ${value}`,
    );
  }
  return rounded;
}

/** 3.5 (percent) -> 350 (basis points). Same arithmetic as `toHundredths`. */
export function percentToBasisPoints(percent: number): number {
  return toHundredths(percent, "percent");
}

/** amount x rate, where the rate is in basis points. */
export function applyRate(amount: Tenge, basisPoints: number): Tenge {
  return mulDivRound(amount, basisPoints, BASIS_POINTS_PER_WHOLE);
}

export function clamp(value: number, min: number, max: number): number {
  if (min > max) throw new RangeError(`clamp: min ${min} is greater than max ${max}`);
  return Math.min(Math.max(value, min), max);
}
