import type { Rule, RuleSet, Source } from "../schema";

/**
 * Kazakhstan payroll rules for 2026 (employee salary calculator).
 *
 * HOW TO UPDATE: copy this file to kz-2027.ts, change values from the new legal texts, update
 * `last_verified`, register it in ../index.ts. Never put these numbers in calculation code.
 *
 * All values below were read from the primary texts on adilet.zan.kz on 2026-12-02.
 * Percent values are percents (3.5 = 3.5%). Caps and thresholds stay as the law writes them
 * (multiples of МЗП or МРП) and are resolved to tenge by the engine from the same year's values.
 */

const VERIFIED_ON = "2026-12-02";

const TAX_CODE = "Налоговый кодекс РК от 18.07.2025 № 214-VIII";
const SOCIAL_CODE = "Социальный кодекс РК от 20.04.2023 № 224-VII";
const OSMS_LAW =
  "Закон РК от 16.11.2015 № 405-V «Об обязательном социальном медицинском страховании»";
const BUDGET_LAW =
  "Закон РК от 08.12.2025 № 239-VIII «О республиканском бюджете на 2026–2028 годы»";

// The anchor on adilet.zan.kz is the article number (#z363), so one number feeds both the
// deep link and `articleNumber`; a test checks they agree.
const taxCode = (article: string, anchor: number): Source => ({
  act: "taxCode",
  title: TAX_CODE,
  articleNumber: String(anchor),
  article,
  url: `https://adilet.zan.kz/rus/docs/K2500000214#z${anchor}`,
});
const socialCode = (article: string, anchor: number): Source => ({
  act: "socialCode",
  title: SOCIAL_CODE,
  articleNumber: String(anchor),
  article,
  url: `https://adilet.zan.kz/rus/docs/K2300000224#z${anchor}`,
});
const osmsLaw = (article: string, anchor: number): Source => ({
  act: "osmsLaw",
  title: OSMS_LAW,
  articleNumber: String(anchor),
  article,
  url: `https://adilet.zan.kz/rus/docs/Z1500000405#z${anchor}`,
});
const budgetLaw = (article: string, anchor: number): Source => ({
  act: "budgetLaw",
  title: BUDGET_LAW,
  articleNumber: String(anchor),
  article,
  url: `https://adilet.zan.kz/rus/docs/Z2500000239#z${anchor}`,
});

const NO_START_DATE =
  "The article states this value but no start date for it; applied from the start of the rule set's year. Accountant to confirm the legal start date.";

/** Fields shared by every rule here. */
const base = { effective_to: null, last_verified: VERIFIED_ON, confidence: "verified" } as const;
const legalFrom = (date: string) =>
  ({ ...base, effective_from: date, effective_from_basis: "legal" }) as const;
const ruleSetStart = {
  ...base,
  effective_from: "2026-01-01",
  effective_from_basis: "rule_set_start",
  note: NO_START_DATE,
} as const;

const rules: Rule[] = [
  // --- Reference values (budget law) ---------------------------------------------------------
  {
    id: "mrp.value",
    value: 4325,
    unit: "tenge",
    source: budgetLaw("ст. 7 пп. 4)", 7),
    ...legalFrom("2026-01-01"),
  },
  {
    id: "mzp.value",
    value: 85000,
    unit: "tenge",
    source: budgetLaw("ст. 7 пп. 1)", 7),
    ...legalFrom("2026-01-01"),
  },

  // --- ИПН (individual income tax), Tax Code -------------------------------------------------
  {
    id: "ipn.rate.base",
    value: 10,
    unit: "percent",
    source: taxCode("ст. 363 пп. 1), строка 1", 363),
    ...legalFrom("2026-01-01"),
  },
  {
    id: "ipn.rate.high",
    value: 15,
    unit: "percent",
    source: taxCode("ст. 363 пп. 1), строка 2", 363),
    ...legalFrom("2026-01-01"),
  },
  {
    id: "ipn.threshold.annual",
    value: 8500,
    unit: "mrp_multiple",
    source: taxCode("ст. 363 пп. 1); ст. 441", 363),
    ...legalFrom("2026-01-01"),
    note: "Annual taxable income; МРП of 1 January applies. Employers withhold cumulatively from 1 January (Art. 441).",
  },
  {
    id: "ipn.deduction.base.monthly",
    value: 30,
    unit: "mrp_multiple",
    source: taxCode("ст. 403", 403),
    ...legalFrom("2026-01-01"),
    note: "Applied per calendar month, only on the employee's written application and at one employer (Art. 437).",
  },
  {
    id: "ipn.deduction.base.annualCap",
    value: 360,
    unit: "mrp_multiple",
    source: taxCode("ст. 403", 403),
    ...legalFrom("2026-01-01"),
  },

  // --- Social tax (employer), Tax Code -------------------------------------------------------
  {
    id: "socialTax.rate",
    value: 6,
    unit: "percent",
    source: taxCode("ст. 557 п. 1", 557),
    ...legalFrom("2026-01-01"),
    note: "No longer reduced by social contributions (СО). Base: employer expense minus ОПВ and ВОСМС (Art. 556 п. 2).",
  },
  {
    id: "socialTax.minBase",
    value: 14,
    unit: "mrp_multiple",
    source: taxCode("ст. 556 п. 3", 556),
    ...legalFrom("2026-01-01"),
    note: "Monthly minimum base when the base is positive but below this; not applied in the month of hiring or dismissal.",
  },

  // --- ОПВ (employee pension), Social Code ---------------------------------------------------
  {
    id: "opv.rate",
    value: 10,
    unit: "percent",
    source: socialCode("ст. 249 п. 1 пп. 1)", 249),
    ...ruleSetStart,
  },
  {
    id: "opv.cap",
    value: 50,
    unit: "mzp_multiple",
    source: socialCode("ст. 249 п. 1 пп. 1)", 249),
    ...ruleSetStart,
    note: `Monthly income base is capped at this many МЗП; no minimum for employees. ${NO_START_DATE}`,
  },

  // --- ОПВР (employer pension), Social Code --------------------------------------------------
  {
    id: "opvr.rate",
    value: 3.5,
    unit: "percent",
    source: socialCode("ст. 251 п. 1", 251),
    ...legalFrom("2026-01-01"),
    note: "Schedule in the law: 2.5% (2025), 3.5% (2026), 4.5% (2027), 5% (2028).",
  },
  {
    id: "opvr.min",
    value: 1,
    unit: "mzp_multiple",
    source: socialCode("ст. 251 п. 2", 251),
    ...ruleSetStart,
    note: `Monthly income base is at least this many МЗП. ${NO_START_DATE}`,
  },
  {
    id: "opvr.cap",
    value: 50,
    unit: "mzp_multiple",
    source: socialCode("ст. 251 п. 2", 251),
    ...ruleSetStart,
  },

  // --- СО (social contributions, employer), Social Code --------------------------------------
  {
    id: "so.rate",
    value: 5,
    unit: "percent",
    source: socialCode("ст. 244 п. 1", 244),
    ...legalFrom("2025-01-01"),
    note: "Base: income subject to ИПН at source minus ОПВ (Art. 245 п. 1). Paid by the employer.",
  },
  {
    id: "so.min",
    value: 1,
    unit: "mzp_multiple",
    source: socialCode("ст. 245 п. 1", 245),
    ...ruleSetStart,
    note: `If the monthly base is below this, contributions are paid on this amount. ${NO_START_DATE}`,
  },
  {
    id: "so.cap",
    value: 7,
    unit: "mzp_multiple",
    source: socialCode("ст. 245 п. 1", 245),
    ...ruleSetStart,
  },

  // --- Health insurance, Law 405-V -----------------------------------------------------------
  {
    id: "vosms.rate",
    value: 2,
    unit: "percent",
    source: osmsLaw("ст. 28 п. 1", 28),
    ...legalFrom("2021-01-01"),
    note: "Base: income subject to ИПН at source (gross); ОПВ is NOT subtracted (ст. 29 п. 1).",
  },
  {
    id: "vosms.cap",
    value: 20,
    unit: "mzp_multiple",
    source: osmsLaw("ст. 28 п. 5-2", 28),
    ...ruleSetStart,
  },
  {
    id: "oosms.rate",
    value: 3,
    unit: "percent",
    source: osmsLaw("ст. 27 п. 1", 27),
    ...legalFrom("2022-01-01"),
  },
  {
    id: "oosms.cap",
    value: 40,
    unit: "mzp_multiple",
    source: osmsLaw("ст. 27 п. 2-2", 27),
    ...ruleSetStart,
  },
];

export const kz2026: RuleSet = {
  id: "kz-2026",
  jurisdiction: "KZ",
  year: 2026,
  rules,
  assumptions: [
    {
      id: "rounding.wholeTenge",
      confidence: "needs_accountant",
      note: "Each line item is rounded half-up to whole tenge. The official rounding rule was not verified.",
    },
    {
      id: "socialTax.exclusionEmployeeContributionsOnly",
      confidence: "needs_accountant",
      note: "Art. 556 п. 2 subtracts «обязательные пенсионные взносы» without saying whose. We subtract the employee's ОПВ only, not the employer's ОПВР.",
    },
    {
      id: "opv.legalStartDate",
      confidence: "needs_accountant",
      note: "Art. 249 gives the 10% rate and 50 МЗП cap but no start date; the date the law took effect was not verified.",
    },
    {
      id: "scope.standardEmployee",
      confidence: "unverified",
      note: "Models a resident citizen employee, not a pensioner or person with a disability, with the base deduction applied at the main job. Exemptions (for example ОПВР for people born before 1975) are not modelled.",
    },
    {
      id: "gross.zeroMeansNoCharges",
      confidence: "unverified",
      note: "A gross of 0 is treated as no employment, so no minimum-base charges apply.",
    },
  ],
};
