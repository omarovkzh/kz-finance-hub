import { assertNonNegativeSafeInteger, type Tenge } from "../money";
import { MAX_AMOUNT } from "../parse/parseAmount";
import { calculateEmployeeMonth } from "./employee";
import { calculateMonth } from "./month";
import type { PayrollParams } from "./params";
import type { MonthContext, MonthResult } from "./types";

/**
 * Net -> gross: "I want to take home X. What gross salary do I need?"
 *
 * Why a search and not a formula: caps, floors, the deduction and the two ИПН tiers make net(gross)
 * piecewise, and every line is rounded, so a closed-form inverse would need one formula per
 * segment. Searching the forward calculation reuses the single source of truth, so the inverse
 * can never disagree with the forward calculation.
 *
 * What the search relies on (both proved in the tests):
 *   - Raising gross by 1 changes net by at most +1 and at most -1. So net never skips a value,
 *     and every target up to the largest reachable net is attained exactly.
 *   - Rounding makes net flat or slightly dipping in places, so net is not strictly increasing
 *     and several gross values can give the same net. We return the smallest.
 *
 * Algorithm: bisection finds a first crossing where net reaches the target. Because of the dips,
 * an even smaller gross can give the same net, but only within a few tenge, so we scan a short
 * window below the crossing. Over k tenge of gross, net grows by at least 0.73 k - 3: the worst
 * marginal rate is the 15% tier (1 - 10% - 2% - 15% = 0.73) and each of the three rounded lines
 * (ОПВ, ВОСМС, ИПН) can be off by up to 1 between two points. So a gross more than 6 tenge below
 * the crossing cannot reach the target; 16 is a comfortable margin (the tests also compare against
 * an exhaustive oracle, so a wrong window would fail there).
 */
const SCAN_WINDOW = 16;

/** The midpoint is low + (high - low) / HALVES. (Not `>> 1`: amounts exceed 32 bits.) */
const HALVES = 2;

export type NetToGrossResult =
  | { readonly ok: true; readonly gross: Tenge; readonly result: MonthResult }
  | { readonly ok: false; readonly reason: "net_too_large" };

export function calculateFromNet(
  targetNet: Tenge,
  params: PayrollParams,
  context: Partial<MonthContext> = {},
): NetToGrossResult {
  assertNonNegativeSafeInteger(targetNet, "targetNet");

  const netAt = (gross: Tenge): Tenge => calculateEmployeeMonth(gross, params, context).net;

  // The largest allowed gross is the upper limit of the search.
  if (netAt(MAX_AMOUNT) < targetNet) return { ok: false, reason: "net_too_large" };

  // Invariant: netAt(low) < target <= netAt(high), except when gross 0 already reaches it.
  let crossing = 0;
  if (netAt(0) < targetNet) {
    let low = 0;
    let high = MAX_AMOUNT;
    while (high - low > 1) {
      const middle = low + Math.floor((high - low) / HALVES);
      if (netAt(middle) >= targetNet) high = middle;
      else low = middle;
    }
    crossing = high;
  }

  // Net changes by at most 1 per tenge, so at the crossing net equals the target exactly.
  // Look a little below it for an even smaller gross with the same net (rounding plateau/dip).
  let gross = crossing;
  for (let candidate = Math.max(crossing - SCAN_WINDOW, 0); candidate < crossing; candidate++) {
    if (netAt(candidate) === targetNet) {
      gross = candidate;
      break;
    }
  }

  return { ok: true, gross, result: calculateMonth(gross, params, context) };
}
