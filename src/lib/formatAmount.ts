const NO_BREAK_SPACE = " ";
const GROUP_SIZE = 3;

/**
 * Formats a whole amount of tenge for display: digits in groups of three separated by a no-break
 * space ("500 000"), the convention in both Russian and Kazakh.
 *
 * Why not Intl.NumberFormat: its output depends on the runtime's locale data. Node prints Kazakh
 * numbers as "500 000" while some browsers print "500,000". For money that would look
 * inconsistent between server and browser and could cause hydration mismatches. This function is
 * deterministic, and its output is accepted back by `parseAmount`.
 */
export function formatAmount(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`formatAmount expects a non-negative whole number, got ${value}`);
  }
  const digits = String(value);
  const groups: string[] = [];
  for (let end = digits.length; end > 0; end -= GROUP_SIZE) {
    groups.unshift(digits.slice(Math.max(end - GROUP_SIZE, 0), end));
  }
  return groups.join(NO_BREAK_SPACE);
}
