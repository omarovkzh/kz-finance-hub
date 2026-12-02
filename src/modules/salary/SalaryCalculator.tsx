"use client";

import { useTranslations } from "next-intl";
import { formatAmount } from "@/lib/formatAmount";
import { useGatedProfile } from "@/profile/ProfileGate";

/**
 * Placeholder for step 12: proves that the module system hands the tool a ready profile.
 * Step 14 replaces it with the real calculator.
 */
export function SalaryCalculator() {
  const t = useTranslations("Modules.salary");
  const profile = useGatedProfile();

  return (
    <p className="text-lg">{t("placeholder", { amount: formatAmount(profile.income.amount) })}</p>
  );
}
