import { z } from "zod";

/**
 * Schema for versioned rules data. Pure: no UI imports (ESLint-enforced for src/engine).
 *
 * Why zod here: the data files are written by hand and updated every year. The schema turns
 * "someone forgot the source link" or "typo in a date" into a failing test instead of a
 * wrong number on screen.
 */

export const UNITS = ["percent", "tenge", "mrp_multiple", "mzp_multiple"] as const;
export type Unit = (typeof UNITS)[number];

/**
 * verified          read from the primary legal text (or official publication)
 * needs_accountant  we believe it is right but an accountant must confirm; shown in the UI
 * unverified        not confirmed from an official source; shown in the UI
 */
export const CONFIDENCE = ["verified", "needs_accountant", "unverified"] as const;
export type Confidence = (typeof CONFIDENCE)[number];

/** Only official publishers may be cited. Blogs and news sites are not sources. */
export const OFFICIAL_HOSTS = ["adilet.zan.kz", "www.enpf.kz", "www.gov.kz"] as const;

/**
 * "2026-02-30" must fail. Date.toISOString() throws on an invalid date, so check validity first,
 * then compare the round trip (catches rollovers such as Feb 30 -> Mar 2).
 */
function isRealCalendarDate(s: string): boolean {
  const date = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === s;
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "date must look like YYYY-MM-DD")
  .refine(isRealCalendarDate, { message: "not a real calendar date" });

const dottedId = z
  .string()
  .regex(/^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+$/, "id must be dotted camelCase, e.g. opv.rate");

/**
 * The legal acts the rules cite. The UI shows a short, localized name per act (message keys
 * `Sources.acts.<id>`), so a Kazakh visitor sees "Салық кодексі", not a Russian title.
 */
export const ACT_IDS = ["taxCode", "socialCode", "osmsLaw", "budgetLaw"] as const;
export type ActId = (typeof ACT_IDS)[number];

export const SourceSchema = z.object({
  /** Which act this is (for short localized names in the UI). */
  act: z.enum(ACT_IDS),
  /** Full official name, e.g. "Налоговый кодекс РК от 18.07.2025 № 214-VIII". Sources page. */
  title: z.string().min(1),
  /** Article number only, e.g. "363" or "27-1"; the UI adds the localized word for "article". */
  articleNumber: z.string().regex(/^\d+(-\d+)?$/, "article number like 363 or 27-1"),
  /** Full reference as written in the act, e.g. "ст. 363 п. 1 пп. 1)". Sources page. */
  article: z.string().min(1),
  /** https link to the official text, ideally with an article anchor (#z363). */
  url: z.string().refine(
    (value) => {
      try {
        const url = new URL(value);
        return (
          url.protocol === "https:" && (OFFICIAL_HOSTS as readonly string[]).includes(url.host)
        );
      } catch {
        return false;
      }
    },
    { message: `source url must be https on an official host: ${OFFICIAL_HOSTS.join(", ")}` },
  ),
});
export type Source = z.infer<typeof SourceSchema>;

export const RuleSchema = z
  .object({
    id: dottedId,
    /** Percent values are written as percents (3.5 means 3.5%), at most 2 decimals. */
    value: z.number().finite().positive(),
    unit: z.enum(UNITS),
    source: SourceSchema,
    /** Date from which the value applies. */
    effective_from: isoDate,
    /**
     * "legal": the law states this date.
     * "rule_set_start": the law text does not state a start date for this exact value, so we use
     * the first day of the rule set's year. Requires an explanatory note.
     */
    effective_from_basis: z.enum(["legal", "rule_set_start"]),
    effective_to: isoDate.nullable(),
    /** The day someone last compared this value with the source text. */
    last_verified: isoDate,
    confidence: z.enum(CONFIDENCE),
    /** Developer note (English, not shown to users). Required when anything is uncertain. */
    note: z.string().min(1).optional(),
  })
  .superRefine((rule, ctx) => {
    const fail = (message: string, path: string) =>
      ctx.addIssue({ code: "custom", message, path: [path] });

    // Percents become integer basis points and multiples become tenge via integer hundredths
    // (see resolve.ts), so both may have at most 2 decimals.
    if (rule.unit === "percent" || rule.unit === "mrp_multiple" || rule.unit === "mzp_multiple") {
      const scaled = rule.value * 100;
      if (Math.abs(scaled - Math.round(scaled)) > 1e-9) {
        fail(`${rule.unit} values may have at most 2 decimals (exact integer math)`, "value");
      }
    }
    if (rule.unit === "percent" && rule.value > 100) {
      fail("percent value cannot exceed 100", "value");
    }
    if (rule.unit === "tenge" && !Number.isInteger(rule.value)) {
      fail("tenge values must be whole numbers", "value");
    }
    if (rule.effective_to !== null && rule.effective_to < rule.effective_from) {
      fail("effective_to is before effective_from", "effective_to");
    }
    if (rule.confidence !== "verified" && rule.note === undefined) {
      fail("rules that are not verified need a note explaining why", "note");
    }
    if (rule.effective_from_basis === "rule_set_start" && rule.note === undefined) {
      fail("rule_set_start needs a note saying the legal start date is not stated", "note");
    }
  });
export type Rule = z.infer<typeof RuleSchema>;

/**
 * A modelling assumption that is not a number: rounding, interpretation of ambiguous wording,
 * scope limits. Always flagged in the UI. UI text lives in messages under `assumptions.<id>`.
 */
export const AssumptionSchema = z.object({
  id: dottedId,
  confidence: z.enum(["needs_accountant", "unverified"]),
  note: z.string().min(1),
});
export type Assumption = z.infer<typeof AssumptionSchema>;

export const RuleSetSchema = z
  .object({
    id: z.string().regex(/^[a-z]{2}-\d{4}$/, "rule set id looks like kz-2026"),
    jurisdiction: z.literal("KZ"),
    year: z.number().int().min(2000).max(2100),
    rules: z.array(RuleSchema).min(1),
    assumptions: z.array(AssumptionSchema),
  })
  .superRefine((set, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: "custom", message, path });

    const yearStart = `${set.year}-01-01`;
    const yearEnd = `${set.year}-12-31`;
    const ids = set.rules.map((r) => r.id);

    set.rules.forEach((rule, i) => {
      if (ids.indexOf(rule.id) !== i) issue(`duplicate rule id ${rule.id}`, ["rules", i, "id"]);
      if (rule.effective_from > yearEnd) {
        issue(`${rule.id} starts after ${set.year}, so it is not in force in this rule set`, [
          "rules",
          i,
        ]);
      }
      if (rule.effective_to !== null && rule.effective_to < yearStart) {
        issue(`${rule.id} ended before ${set.year}`, ["rules", i]);
      }
      if (rule.effective_from_basis === "rule_set_start" && rule.effective_from !== yearStart) {
        issue(`${rule.id}: rule_set_start must equal ${yearStart}`, ["rules", i, "effective_from"]);
      }
      // Message keys are nested (rules.opv.rate), so a leaf cannot also be a parent.
      if (ids.some((other) => other.startsWith(`${rule.id}.`))) {
        issue(`${rule.id} is a prefix of another id`, ["rules", i, "id"]);
      }
    });

    set.assumptions.forEach((a, i) => {
      if (set.assumptions.findIndex((x) => x.id === a.id) !== i) {
        issue(`duplicate assumption id ${a.id}`, ["assumptions", i, "id"]);
      }
    });
  });
export type RuleSet = z.infer<typeof RuleSetSchema>;
