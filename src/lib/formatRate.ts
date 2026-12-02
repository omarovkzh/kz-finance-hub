const BASIS_POINTS_PER_PERCENT = 100;
const FRACTION_DIGITS = 2;

/**
 * Basis points -> the percent number shown to people, with a decimal comma as in Russian and
 * Kazakh: 1000 -> "10", 350 -> "3,5", 125 -> "1,25". Deterministic (no Intl), like formatAmount.
 */
export function formatRate(basisPoints: number): string {
  if (!Number.isSafeInteger(basisPoints) || basisPoints < 0) {
    throw new RangeError(`formatRate expects non-negative whole basis points, got ${basisPoints}`);
  }
  const whole = Math.floor(basisPoints / BASIS_POINTS_PER_PERCENT);
  const fraction = basisPoints % BASIS_POINTS_PER_PERCENT;
  if (fraction === 0) return String(whole);
  const digits = String(fraction).padStart(FRACTION_DIGITS, "0").replace(/0$/, "");
  return `${whole},${digits}`;
}
