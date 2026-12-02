"use client";

import { useFormatter, useTranslations } from "next-intl";
import { createContext, useContext, type ReactNode } from "react";
import { buttonClassName } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Link } from "@/i18n/navigation";
import { isEmploymentSupported, missingFields, type ProfileFieldPath } from "./fields";
import type { EmploymentType, FinancialProfile } from "./schema";
import { useProfile } from "./useProfile";

/**
 * Stands in front of every tool. It renders the tool only when the saved profile has what the
 * tool declared it needs; otherwise it explains what is missing and links to the profile form.
 *
 * Inside the gate a tool calls `useGatedProfile()` and gets a profile that is guaranteed to be
 * ready, so tools never repeat the "loading / empty / invalid" handling.
 */

const GatedProfileContext = createContext<FinancialProfile | null>(null);

export function useGatedProfile(): FinancialProfile {
  const profile = useContext(GatedProfileContext);
  if (profile === null) {
    throw new Error("useGatedProfile() must be used inside <ProfileGate>");
  }
  return profile;
}

/** Message key under `Tool.fieldNames` for each profile field path. */
const FIELD_NAME_KEYS = {
  employment: "employment",
  "income.amount": "incomeAmount",
  "income.basis": "incomeBasis",
  city: "city",
  familySize: "familySize",
  monthlyRent: "monthlyRent",
  monthlyLoanPayments: "monthlyLoanPayments",
  "assumptions.baseDeductionApplied": "baseDeduction",
} as const satisfies Record<ProfileFieldPath, string>;

function GateMessage({ children }: { children: ReactNode }) {
  const t = useTranslations("Tool.gate");
  return (
    <div className="max-w-xl">
      <EmptyState
        action={
          <Link href="/profile" className={buttonClassName("primary")}>
            {t("goToProfile")}
          </Link>
        }
      >
        {children}
      </EmptyState>
    </div>
  );
}

export function ProfileGate({
  requiredFields,
  supportedEmployment,
  children,
}: {
  requiredFields: readonly ProfileFieldPath[];
  supportedEmployment: readonly EmploymentType[];
  children: ReactNode;
}) {
  const t = useTranslations("Tool");
  const tProfile = useTranslations("Profile");
  const format = useFormatter();
  const state = useProfile();

  if (state.status === "loading") {
    return <p aria-busy="true">{tProfile("loading")}</p>;
  }

  if (state.status !== "ready") {
    return <GateMessage>{t("gate.noProfile")}</GateMessage>;
  }

  const { profile } = state;

  const missing = missingFields(profile, requiredFields);
  if (missing.length > 0) {
    const fields = format.list(missing.map((path) => t(`fieldNames.${FIELD_NAME_KEYS[path]}`)));
    return <GateMessage>{t("gate.missingFields", { fields })}</GateMessage>;
  }

  if (!isEmploymentSupported(profile, supportedEmployment)) {
    const label = (type: EmploymentType) => tProfile(`fields.employment.options.${type}`);
    return (
      <GateMessage>
        {t("gate.unsupportedEmployment", {
          supported: format.list(supportedEmployment.map(label)),
          current: label(profile.employment),
        })}
      </GateMessage>
    );
  }

  return <GatedProfileContext.Provider value={profile}>{children}</GatedProfileContext.Provider>;
}
