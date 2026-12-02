import { describe, expect, it } from "vitest";
import { buildPayrollParams, getRuleSet, MAX_AMOUNT, type RuleSet } from "@/engine";
import {
  breakdownSegments,
  calculateSalary,
  collectSources,
  highIncomeStatus,
  latestVerification,
  lineConfidence,
  type SalaryInput,
} from "./compute";

const ruleSet = getRuleSet(2026) as RuleSet;
const params = buildPayrollParams(ruleSet);

const input = (patch: Partial<SalaryInput>): SalaryInput => ({
  direction: "gross",
  amountText: "300 000",
  baseDeductionApplied: true,
  ...patch,
});

describe("calculateSalary: gross -> net", () => {
  it("turns a typed gross into the month result (values worked out by hand in the engine tests)", () => {
    const outcome = calculateSalary(input({}), params);
    expect(outcome).toMatchObject({ kind: "ok", direction: "gross", enteredAmount: 300_000 });
    if (outcome.kind !== "ok") throw new Error("expected ok");
    expect(outcome.month.net).toBe(250_575);
    expect(outcome.month.employerTotalCost).toBe(348_840);
    expect(outcome.rounded).toBe(false);
  });

  it("accepts a plain number and reports no rounding", () => {
    const outcome = calculateSalary(input({ amountText: "200000" }), params);
    expect(outcome.kind === "ok" && outcome.month.net).toBe(171_375);
  });

  it("rounds a fraction and says so", () => {
    const outcome = calculateSalary(input({ amountText: "300000,5" }), params);
    expect(outcome).toMatchObject({ kind: "ok", enteredAmount: 300_001, rounded: true });
  });

  it("without the base deduction the tax is higher", () => {
    const outcome = calculateSalary(
      input({ amountText: "200000", baseDeductionApplied: false }),
      params,
    );
    expect(outcome.kind === "ok" && outcome.month.net).toBe(158_400);
  });

  it("zero is a valid amount: nothing is withheld or charged", () => {
    const outcome = calculateSalary(input({ amountText: "0" }), params);
    expect(outcome.kind === "ok" && outcome.month.net).toBe(0);
    expect(outcome.kind === "ok" && outcome.month.employerTotalCost).toBe(0);
  });
});

describe("calculateSalary: net -> gross", () => {
  it("finds the gross that gives the typed net", () => {
    const outcome = calculateSalary(input({ direction: "net", amountText: "250 575" }), params);
    expect(outcome).toMatchObject({ kind: "ok", direction: "net", enteredAmount: 250_575 });
    if (outcome.kind !== "ok") throw new Error("expected ok");
    expect(outcome.month.gross).toBe(300_000);
    expect(outcome.month.net).toBe(250_575);
  });

  it("respects the base-deduction setting in this direction too", () => {
    const outcome = calculateSalary(
      input({ direction: "net", amountText: "158400", baseDeductionApplied: false }),
      params,
    );
    expect(outcome.kind === "ok" && outcome.month.gross).toBe(200_000);
  });
});

describe("calculateSalary: input problems", () => {
  it.each(["", "   ", " "])("treats %j as nothing typed yet", (amountText) => {
    expect(calculateSalary(input({ amountText }), params)).toEqual({ kind: "empty" });
  });

  it.each<[string, string, string]>([
    ["letters", "abc", "not_a_number"],
    ["negative", "-5", "negative"],
    ["ambiguous separators", "1,234.5", "ambiguous"],
    ["thousands comma", "500,000", "ambiguous"],
    ["over the input limit", String(MAX_AMOUNT + 1), "too_large"],
  ])("reports %s", (_name, amountText, reason) => {
    expect(calculateSalary(input({ amountText }), params)).toEqual({ kind: "invalid", reason });
    expect(calculateSalary(input({ amountText, direction: "net" }), params)).toEqual({
      kind: "invalid",
      reason,
    });
  });

  it("reports a net that no allowed gross can produce as too large", () => {
    expect(
      calculateSalary(input({ direction: "net", amountText: String(MAX_AMOUNT) }), params),
    ).toEqual({ kind: "invalid", reason: "too_large" });
  });
});

describe("highIncomeStatus (the 15% tier note)", () => {
  // 8 500 МРП = 36 762 500 a year; a twelfth is 3 063 541.67 per month.
  it.each<[string, number, number, string]>([
    ["ordinary income", 134_250, 0, "none"],
    ["zero", 0, 0, "none"],
    ["a month just under a twelfth of the threshold", 3_063_541, 0, "none"],
    ["a month just over a twelfth of the threshold", 3_063_542, 0, "may_apply"],
    ["a very high month", 4_411_250, 0, "may_apply"],
    ["income already taxed at 15% this month", 100, 4_411_250, "applies"],
  ])("%s", (_name, taxableIncome, highRateIncome, expected) => {
    expect(highIncomeStatus(taxableIncome, highRateIncome, params)).toBe(expected);
  });
});

describe("collectSources: one link per article, however many rules cite it", () => {
  const refs = (ids: Parameters<typeof collectSources>[0]) =>
    collectSources(ids, ruleSet).map((s) => `${s.act}:${s.articleNumber}`);

  it("collapses rules from the same article (ОПВ rate and cap are both ст. 249)", () => {
    expect(refs(["opv.rate", "opv.cap"])).toEqual(["socialCode:249"]);
  });

  it("keeps the order of first appearance and drops repeats (ИПН)", () => {
    expect(
      refs([
        "ipn.rate.base",
        "ipn.rate.high",
        "ipn.threshold.annual",
        "ipn.deduction.base.monthly",
        "mrp.value",
      ]),
    ).toEqual(["taxCode:363", "taxCode:403", "budgetLaw:7"]);
  });

  it("returns several links when rules sit in different articles (social tax)", () => {
    expect(refs(["socialTax.rate", "socialTax.minBase"])).toEqual(["taxCode:557", "taxCode:556"]);
  });

  it("carries the official url of the article", () => {
    const [first] = collectSources(["vosms.rate"], ruleSet);
    expect(first?.url).toBe("https://adilet.zan.kz/rus/docs/Z1500000405#z28");
  });
});

describe("lineConfidence (when to show 'ask an accountant')", () => {
  it.each<[string, Parameters<typeof lineConfidence>[0], string | null]>([
    ["ОПВ depends on the unverified start-date assumption", "opv", "needs_accountant"],
    ["social tax depends on the base-wording assumption", "socialTax", "needs_accountant"],
    ["ИПН has nothing flagged", "ipn", null],
    ["ВОСМС has nothing flagged", "vosms", null],
    ["ОПВР has nothing flagged", "opvr", null],
    ["СО has nothing flagged", "so", null],
    ["ООСМС has nothing flagged", "oosms", null],
  ])("%s", (_name, lineId, expected) => {
    const ids = collectIds(lineId);
    expect(lineConfidence(lineId, ids, ruleSet)).toBe(expected);
  });

  it("flags a line whose rule is not verified, and the worse level wins", () => {
    const weakened: RuleSet = {
      ...ruleSet,
      rules: ruleSet.rules.map((r) =>
        r.id === "so.rate"
          ? { ...r, confidence: "unverified" as const, note: "Not checked." }
          : r.id === "opv.rate"
            ? { ...r, confidence: "unverified" as const, note: "Not checked." }
            : r,
      ),
    };
    expect(lineConfidence("so", collectIds("so"), weakened)).toBe("unverified");
    // ОПВ already carries a needs_accountant assumption; the unverified rule is worse.
    expect(lineConfidence("opv", collectIds("opv"), weakened)).toBe("unverified");
  });
});

/** The rule ids each line cites, as the engine reports them. */
function collectIds(lineId: Parameters<typeof lineConfidence>[0]) {
  const month = calculateSalary(input({}), params);
  if (month.kind !== "ok") throw new Error("expected ok");
  const line = [...month.month.employee.lines, ...month.month.employer.lines].find(
    (l) => l.id === lineId,
  );
  if (line === undefined) throw new Error(`no line ${lineId}`);
  return line.ruleIds;
}

describe("latestVerification", () => {
  it("is the most recent last_verified date in the rule set", () => {
    expect(latestVerification(ruleSet)).toBe("2026-12-02");
  });

  it("picks the latest when dates differ", () => {
    const mixed: RuleSet = {
      ...ruleSet,
      rules: ruleSet.rules.map((r, i) => (i === 0 ? { ...r, last_verified: "2027-01-15" } : r)),
    };
    expect(latestVerification(mixed)).toBe("2027-01-15");
  });
});

describe("breakdownSegments (the 'where did my salary go' bar)", () => {
  const month = (gross: number) => {
    const outcome = calculateSalary(input({ amountText: String(gross) }), params);
    if (outcome.kind !== "ok") throw new Error("expected ok");
    return outcome.month;
  };

  it("splits a 300 000 salary into take-home, pension, health insurance and income tax", () => {
    // Hand-derived in the engine tests: ОПВ 30 000, ВОСМС 6 000, ИПН 13 425, net 250 575.
    expect(breakdownSegments(month(300_000))).toEqual([
      { id: "net", amount: 250_575 },
      { id: "pension", amount: 30_000 },
      { id: "health", amount: 6_000 },
      { id: "tax", amount: 13_425 },
    ]);
  });

  it("always adds up to the gross salary, so the bar is complete", () => {
    for (const gross of [0, 1, 85_000, 147_443, 300_000, 4_250_000, 5_000_000]) {
      const total = breakdownSegments(month(gross)).reduce((sum, s) => sum + s.amount, 0);
      expect(total, `gross ${gross}`).toBe(gross);
    }
  });

  it("keeps a fixed order (take-home first) so the colours always mean the same thing", () => {
    expect(breakdownSegments(month(300_000)).map((s) => s.id)).toEqual([
      "net",
      "pension",
      "health",
      "tax",
    ]);
  });

  it("shows a salary with no income tax (the deduction covers it) with a zero tax segment", () => {
    const segments = breakdownSegments(month(100_000));
    expect(segments.find((s) => s.id === "tax")?.amount).toBe(0);
  });
});
