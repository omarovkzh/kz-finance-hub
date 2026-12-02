import { useTranslations } from "next-intl";
import { getRule, getRuleSet } from "@/engine";
import { Link } from "@/i18n/navigation";
import { describeRuleValue } from "@/lib/ruleView";
import { SALARY_RULES_YEAR } from "./constants";

/**
 * Plain-text explanation under the calculator. It is rendered on the server and sits outside the
 * profile gate, so it is part of the page's HTML (useful to readers and to search engines) even
 * before anyone fills in a profile. Every number comes from the rules data via placeholders.
 */
export function HowCalculated() {
  const t = useTranslations("Modules.salary.howCalculated");
  const set = getRuleSet(SALARY_RULES_YEAR);
  if (set === undefined) return null;

  const show = (id: Parameters<typeof getRule>[1]) => describeRuleValue(getRule(set, id), set);
  const deduction = show("ipn.deduction.base.monthly");

  return (
    <section className="flex max-w-2xl flex-col gap-3">
      <h2 className="text-heading">{t("title", { year: set.year })}</h2>
      <p>
        {t("intro", {
          opvRate: show("opv.rate").number,
          vosmsRate: show("vosms.rate").number,
          ipnRate: show("ipn.rate.base").number,
          deduction: deduction.number,
          deductionTenge: deduction.tenge ?? "",
        })}
      </p>
      <p>{t("employer")}</p>
      <p>
        <Link href="/sources" className="link">
          {t("sources")}
        </Link>
      </p>
    </section>
  );
}
