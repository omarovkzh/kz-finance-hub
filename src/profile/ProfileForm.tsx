"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";
import { describedBy, Field, inputClassName } from "@/components/Field";
import {
  DEFAULT_FORM_VALUES,
  profileToFormValues,
  validateForm,
  type FieldErrors,
  type FieldName,
  type FormValues,
} from "./formModel";
import { CITIES, EMPLOYMENT_TYPES, INCOME_BASES } from "./schema";
import {
  clearDataInBrowser,
  saveProfileInBrowser,
  useProfile,
  type ProfileState,
} from "./useProfile";

/** Which error field belongs to which form value (the checkbox has no validation). */
const ERROR_FIELD: Record<keyof FormValues, FieldName | null> = {
  employment: "employment",
  incomeText: "income",
  incomeBasis: "incomeBasis",
  city: "city",
  familySizeText: "familySize",
  rentText: "rent",
  loansText: "loans",
  baseDeductionApplied: null,
};

type StatusKey = "saved" | "savedRounded" | "cleared" | "saveFailed" | "clearFailed";

/** The form needs the stored profile before it can show initial values, so wait for it. */
export function ProfileForm() {
  const t = useTranslations("Profile");
  const state = useProfile();

  if (state.status === "loading") {
    return <p aria-busy="true">{t("loading")}</p>;
  }
  return <ProfileFormBody state={state} />;
}

function ProfileFormBody({ state }: { state: Exclude<ProfileState, { status: "loading" }> }) {
  const t = useTranslations("Profile");
  const formRef = useRef<HTMLFormElement>(null);

  // Initial values come from the saved profile once, when the form first appears.
  const [values, setValues] = useState<FormValues>(() =>
    profileToFormValues(state.status === "ready" ? state.profile : null),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<StatusKey | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setStatus(null);
    // The user is fixing this field, so its old error no longer applies.
    const field = ERROR_FIELD[key];
    if (field !== null) {
      setErrors((current) => {
        if (current[field] === undefined) return current;
        const rest = { ...current };
        delete rest[field];
        return rest;
      });
    }
  };

  const errorText = (field: keyof FieldErrors) => {
    const code = errors[field];
    return code === undefined ? undefined : t(`errors.${code}`);
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateForm(values, new Date());

    if (!result.ok) {
      setErrors(result.errors);
      setStatus(null);
      // Move focus to the first problem so keyboard and screen-reader users land on it.
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }

    setErrors({});
    const saved = saveProfileInBrowser(result.profile);
    if (!saved.ok) {
      setStatus("saveFailed");
      return;
    }
    // Show what was actually stored (for example a rounded amount).
    setValues(profileToFormValues(result.profile));
    setStatus(result.roundedFields.length > 0 ? "savedRounded" : "saved");
  }

  function onConfirmClear() {
    const cleared = clearDataInBrowser();
    setConfirmingClear(false);
    if (!cleared.ok) {
      setStatus("clearFailed");
      return;
    }
    setValues({ ...DEFAULT_FORM_VALUES });
    setErrors({});
    setStatus("cleared");
  }

  const noticeKey =
    state.status === "unavailable"
      ? "unavailable"
      : state.status === "unreadable"
        ? state.reason === "newer_version"
          ? "newerVersion"
          : "unreadable"
        : null;

  return (
    <div className="flex flex-col gap-6">
      {noticeKey !== null && (
        <p role="note" className="rounded border border-current/30 p-3">
          {t(`notices.${noticeKey}`)}
        </p>
      )}

      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <Field
          id="employment"
          label={t("fields.employment.label")}
          hint={values.employment !== "employee" ? t("fields.employment.notSupported") : undefined}
          error={errorText("employment")}
        >
          <select
            id="employment"
            className={inputClassName}
            value={values.employment}
            onChange={(e) => set("employment", e.target.value as FormValues["employment"])}
            aria-invalid={errors.employment !== undefined}
            aria-describedby={describedBy("employment", {
              hint: values.employment !== "employee",
              error: errors.employment !== undefined,
            })}
          >
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`fields.employment.options.${type}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="income"
          label={t("fields.income.label")}
          hint={t("fields.income.hint")}
          error={errorText("income")}
        >
          <input
            id="income"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={inputClassName}
            value={values.incomeText}
            onChange={(e) => set("incomeText", e.target.value)}
            aria-invalid={errors.income !== undefined}
            aria-describedby={describedBy("income", {
              hint: true,
              error: errors.income !== undefined,
            })}
          />
        </Field>

        <fieldset className="flex flex-col gap-2">
          <legend className="font-medium">{t("fields.basis.label")}</legend>
          {INCOME_BASES.map((basis) => (
            <label key={basis} className="flex items-center gap-2">
              <input
                type="radio"
                name="incomeBasis"
                value={basis}
                checked={values.incomeBasis === basis}
                onChange={() => set("incomeBasis", basis)}
              />
              {t(`fields.basis.options.${basis}`)}
            </label>
          ))}
        </fieldset>

        <Field id="city" label={t("fields.city.label")} error={errorText("city")}>
          <select
            id="city"
            className={inputClassName}
            value={values.city}
            onChange={(e) => set("city", e.target.value as FormValues["city"])}
            aria-invalid={errors.city !== undefined}
            aria-describedby={describedBy("city", { error: errors.city !== undefined })}
          >
            <option value="">{t("fields.city.none")}</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {t(`cities.${city}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="familySize"
          label={t("fields.familySize.label")}
          hint={t("fields.familySize.hint")}
          error={errorText("familySize")}
        >
          <input
            id="familySize"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={inputClassName}
            value={values.familySizeText}
            onChange={(e) => set("familySizeText", e.target.value)}
            aria-invalid={errors.familySize !== undefined}
            aria-describedby={describedBy("familySize", {
              hint: true,
              error: errors.familySize !== undefined,
            })}
          />
        </Field>

        <Field id="rent" label={t("fields.rent.label")} error={errorText("rent")}>
          <input
            id="rent"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={inputClassName}
            value={values.rentText}
            onChange={(e) => set("rentText", e.target.value)}
            aria-invalid={errors.rent !== undefined}
            aria-describedby={describedBy("rent", { error: errors.rent !== undefined })}
          />
        </Field>

        <Field id="loans" label={t("fields.loans.label")} error={errorText("loans")}>
          <input
            id="loans"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className={inputClassName}
            value={values.loansText}
            onChange={(e) => set("loansText", e.target.value)}
            aria-invalid={errors.loans !== undefined}
            aria-describedby={describedBy("loans", { error: errors.loans !== undefined })}
          />
        </Field>

        {values.employment === "employee" && (
          <div className="flex flex-col gap-1">
            <label className="flex items-start gap-2 font-medium">
              <input
                id="baseDeductionApplied"
                type="checkbox"
                className="mt-1"
                checked={values.baseDeductionApplied}
                onChange={(e) => set("baseDeductionApplied", e.target.checked)}
                aria-describedby="baseDeductionApplied-hint"
              />
              {t("fields.baseDeduction.label")}
            </label>
            <p id="baseDeductionApplied-hint" className="text-sm opacity-70">
              {t("fields.baseDeduction.hint")}
            </p>
          </div>
        )}

        <div>
          <button
            type="submit"
            className="bg-foreground text-background rounded px-5 py-2 font-medium"
          >
            {t("actions.save")}
          </button>
        </div>
      </form>

      {/* Always rendered so screen readers announce changes to it. */}
      <p role="status" aria-live="polite" className="min-h-6 font-medium">
        {status !== null && t(`status.${status}`)}
      </p>

      <p className="text-sm opacity-80">{t("privacyNote")}</p>

      <section
        aria-labelledby="clear-heading"
        className="flex flex-col gap-3 border-t border-current/15 pt-4"
      >
        <h2 id="clear-heading" className="sr-only">
          {t("actions.clear")}
        </h2>
        {confirmingClear ? (
          <div role="group" aria-label={t("actions.clear")} className="flex flex-col gap-3">
            <p>{t("actions.clearConfirm")}</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onConfirmClear}
                className="rounded border border-red-600 px-4 py-2 font-medium text-red-600 dark:border-red-400 dark:text-red-400"
              >
                {t("actions.clearYes")}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="rounded border border-current/30 px-4 py-2"
              >
                {t("actions.clearCancel")}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="rounded border border-current/30 px-4 py-2"
            >
              {t("actions.clear")}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
