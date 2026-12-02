"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { describedBy, Field, inputClassName } from "@/components/Field";
import { buildPayrollParams, getRuleSet } from "@/engine";
import { Link } from "@/i18n/navigation";
import { formatAmount } from "@/lib/formatAmount";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useGatedProfile } from "@/profile/ProfileGate";
import { calculateSalary, type SalaryDirection } from "./compute";
import { SALARY_RULES_YEAR } from "./constants";
import { SalaryResults } from "./SalaryResults";

const DIRECTIONS: readonly SalaryDirection[] = ["gross", "net"];

/**
 * The salary calculator. It starts from the shared profile (income, whether that income is gross
 * or net, base deduction) and lets the user explore: changes here are local and never written
 * back or put in the address bar. All decisions live in compute.ts; this file only renders.
 */
export function SalaryCalculator() {
  const t = useTranslations("Modules.salary");
  const tProfile = useTranslations("Profile");
  const profile = useGatedProfile();

  const [direction, setDirection] = useState<SalaryDirection>(profile.income.basis);
  const [amountText, setAmountText] = useState(String(profile.income.amount));
  const [baseDeductionApplied, setBaseDeductionApplied] = useState(
    profile.assumptions.baseDeductionApplied,
  );

  const ruleSet = getRuleSet(SALARY_RULES_YEAR);
  if (ruleSet === undefined) {
    // Cannot happen: the registry test checks that verified rules exist for the declared year.
    throw new Error(`No rules for ${SALARY_RULES_YEAR}`);
  }
  const params = useMemo(() => buildPayrollParams(ruleSet), [ruleSet]);

  const outcome = useMemo(
    () => calculateSalary({ direction, amountText, baseDeductionApplied }, params),
    [direction, amountText, baseDeductionApplied, params],
  );

  // Screen-reader announcement, updated once the user pauses typing (not on every keystroke).
  const spoken = useDebouncedValue(
    outcome.kind === "ok"
      ? t(outcome.direction === "gross" ? "summary.gross" : "summary.net", {
          net: formatAmount(outcome.month.net),
          gross: formatAmount(outcome.month.gross),
        })
      : "",
    700,
  );

  const error = outcome.kind === "invalid" ? tProfile(`errors.${outcome.reason}`) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <form noValidate onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-1">
          <legend className="font-medium">{t("form.directionLegend")}</legend>
          {DIRECTIONS.map((option) => (
            <label key={option} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="salaryDirection"
                value={option}
                className="accent-accent h-5 w-5"
                checked={direction === option}
                onChange={() => setDirection(option)}
              />
              {t(`form.direction.${option}`)}
            </label>
          ))}
        </fieldset>

        <Field
          id="salary-amount"
          label={t("form.amountLabel")}
          hint={t("form.amountHint")}
          error={error}
        >
          <input
            id="salary-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={inputClassName}
            value={amountText}
            onChange={(event) => setAmountText(event.target.value)}
            aria-invalid={error !== undefined}
            aria-describedby={describedBy("salary-amount", {
              hint: true,
              error: error !== undefined,
            })}
          />
        </Field>

        {outcome.kind === "ok" && outcome.rounded && (
          <p className="text-muted text-sm">
            {t("hints.rounded", { amount: formatAmount(outcome.enteredAmount) })}
          </p>
        )}

        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 font-medium">
            <input
              type="checkbox"
              className="accent-accent mt-0.5 h-5 w-5 shrink-0"
              checked={baseDeductionApplied}
              onChange={(event) => setBaseDeductionApplied(event.target.checked)}
              aria-describedby="salary-deduction-hint"
            />
            {t("form.deductionLabel")}
          </label>
          <p id="salary-deduction-hint" className="text-muted text-sm">
            {t("form.deductionHint")}
          </p>
        </div>

        <p className="text-muted text-sm">
          {t("form.fromProfile")}{" "}
          <Link href="/profile" className="link">
            {t("form.profileLink")}
          </Link>
        </p>
      </form>

      <section aria-label={t("results.region")}>
        {outcome.kind === "ok" ? (
          <SalaryResults
            outcome={outcome}
            ruleSet={ruleSet}
            params={params}
            baseDeductionApplied={baseDeductionApplied}
          />
        ) : (
          <p className="border-border bg-surface rounded-lg border p-6">{t("empty")}</p>
        )}
      </section>

      <p role="status" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
