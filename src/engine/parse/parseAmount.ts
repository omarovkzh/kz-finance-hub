/**
 * The ONE function that turns user-typed text into an amount of tenge. Nothing else in the app
 * may parse money (rule in CLAUDE.md). Pure: no UI, no locale APIs.
 *
 * Design choices (each one is covered by tests):
 * - Works on strings and BigInt only, never on floats, so "0,1 + 0,2"-style errors cannot happen.
 * - Strict on grouping: "500 000" is fine, "50 0000" or "1 2" are rejected, because silently
 *   reading them as 500000 or 12 would put a wrong number on a financial screen.
 * - Honest about ambiguity: "1,234.5" and "500,000" could mean different things to different
 *   people, so we refuse and ask for digits only, instead of guessing.
 * - A fractional amount is rounded half-up to whole tenge and flagged (`rounded: true`) so the
 *   UI can tell the user what happened.
 */

/**
 * Largest accepted amount: 100 billion tenge per month. This is a sanity limit for the input
 * field, NOT a tax rule. It keeps `amount x basis points` far below 2^53 even before the engine
 * switches to BigInt for multiplication (tested).
 */
export const MAX_AMOUNT = 100_000_000_000;

export type ParseAmountFailure = "empty" | "not_a_number" | "negative" | "too_large" | "ambiguous";

export type ParseAmountResult =
  { ok: true; value: number; rounded: boolean } | { ok: false; reason: ParseAmountFailure };

// Characters people paste as thousands separators: space, no-break, narrow no-break, thin, figure.
const SPACE = "[ \\u00A0\\u202F\\u2009\\u2007]";
const ONLY_ALLOWED = new RegExp(`^(?:\\d|[.,]|${SPACE})+$`);
// Integer part: plain digits, or groups of exactly three after a first group of one to three.
const NUMBER = new RegExp(`^(\\d+|\\d{1,3}(?:${SPACE}\\d{3})+)(?:([.,])(\\d+))?$`);
const MINUS_SIGNS = /^[-−–]/; // hyphen-minus, unicode minus, en dash

const THOUSANDS_GROUP_LENGTH = 3;

function fail(reason: ParseAmountFailure): ParseAmountResult {
  return { ok: false, reason };
}

function count(text: string, character: string): number {
  return text.split(character).length - 1;
}

export function parseAmount(text: string): ParseAmountResult {
  let input = text.trim();
  if (input === "") return fail("empty");

  const isNegative = MINUS_SIGNS.test(input);
  if (isNegative) input = input.slice(1);

  if (input === "" || !ONLY_ALLOWED.test(input)) return fail("not_a_number");

  // More than one kind of separator, or the same one twice, cannot be read reliably.
  const dots = count(input, ".");
  const commas = count(input, ",");
  if ((dots > 0 && commas > 0) || dots > 1 || commas > 1) return fail("ambiguous");

  const match = NUMBER.exec(input);
  if (match === null) return fail("not_a_number");

  const integerText = match[1] ?? "";
  const fraction = match[3] ?? "";

  // "500,000" / "1.234": one separator followed by exactly three digits after a short plain
  // integer looks like a thousands separator, not a decimal. Do not guess.
  const hasGrouping = new RegExp(SPACE).test(integerText);
  if (
    match[2] !== undefined &&
    fraction.length === THOUSANDS_GROUP_LENGTH &&
    !hasGrouping &&
    integerText.length <= THOUSANDS_GROUP_LENGTH
  ) {
    return fail("ambiguous");
  }

  if (isNegative) return fail("negative");

  // Exact arithmetic on text: no floating point anywhere.
  const digits = integerText.replace(new RegExp(SPACE, "g"), "");
  const roundsUp = fraction.charAt(0) >= "5"; // "" >= "5" is false, so no fraction = no rounding
  const value = BigInt(digits) + (roundsUp ? 1n : 0n);
  if (value > BigInt(MAX_AMOUNT)) return fail("too_large");

  return { ok: true, value: Number(value), rounded: /[1-9]/.test(fraction) };
}
