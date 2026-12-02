"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { amountInputClassName, describedBy, Field } from "@/components/Field";
import { SegmentedControl } from "@/components/SegmentedControl";
import { buildPayrollParams, getRuleSet } from "@/engine";
import { Link } from "@/i18n/navigation";
import { formatAmount } from "@/lib/formatAmount";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useGatedProfile } from "@/profile/ProfileGate";
import { calculateSalary, type SalaryDirection } from "./compute";
import { SALARY_RULES_YEAR } from "./constants";
import { SalaryResults } from "./SalaryResults";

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
    // Wide screens: inputs on the left, the pay slip beside them (and following the scroll), so
    // typing a number and seeing the answer never needs scrolling. Phones: one column.
    <div className="grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
      <form noValidate onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-6">
        <SegmentedControl<SalaryDirection>
          name="salaryDirection"
          legend={t("form.directionLegend")}
          value={direction}
          onChange={setDirection}
          options={[
            { value: "gross", label: t("form.direction.gross") },
            { value: "net", label: t("form.direction.net") },
          ]}
        />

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
            className={amountInputClassName}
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
          <label className="flex items-start gap-3 font-semibold">
            <input
              type="checkbox"
              className="accent-accent mt-0.5 h-5 w-5 shrink-0"
              checked={baseDeductionApplied}
              onChange={(event) => setBaseDeductionApplied(event.target.checked)}
              aria-describedby="salary-deduction-hint"
            />
            {t("form.deductionLabel")}
          </label>
          <p id="salary-deduction-hint" className="text-muted pl-8 text-sm">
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

      <section aria-label={t("results.region")} className="lg:sticky lg:top-6">
        {outcome.kind === "ok" ? (
          <SalaryResults
            outcome={outcome}
            ruleSet={ruleSet}
            params={params}
            baseDeductionApplied={baseDeductionApplied}
          />
        ) : (
          <p className="border-border-strong bg-surface rounded-2xl border-2 border-dashed p-6">
            {t("empty")}
          </p>
        )}
      </section>

      <p role="status" className="sr-only">
        {spoken}
      </p>
    </div>
  );
}
