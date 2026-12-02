import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/Badge";
import { Container } from "@/components/Container";
import { FeedbackLink } from "@/components/FeedbackLink";
import {
  getRule,
  latestVerification,
  listRuleSets,
  type Confidence,
  type Rule,
  type RuleId,
  type RuleSet,
} from "@/engine";
import { resolveLocale } from "@/i18n/locale";
import { pageAlternates } from "@/lib/seo";
import { formatIsoDate } from "@/lib/formatDate";
import { describeRuleValue, groupRules } from "@/lib/ruleView";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/sources">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Sources.page" });
  return {
    title: t("title"),
    description: t("lead"),
    alternates: pageAlternates(locale, "/sources"),
  };
}

/** "Проверено по закону" is the quiet default; anything else is a notice. */
const toneOf = (confidence: Confidence) => (confidence === "verified" ? "neutral" : "warning");

export default async function SourcesPage({ params }: PageProps<"/[locale]/sources">) {
  await resolveLocale(params);
  const t = await getTranslations("Sources.page");
  const tRules = await getTranslations("Rules");
  const tGroups = await getTranslations("Sources.page.groups");
  const tActs = await getTranslations("Sources");
  const tAssumptions = await getTranslations("Assumptions");

  const ruleSets = listRuleSets();
  const current = ruleSets[ruleSets.length - 1];

  /** One rule's value as words, e.g. "30 МРП = 129 750 ₸". */
  const valueText = (rule: Rule, set: RuleSet): string => {
    const view = describeRuleValue(rule, set);
    return view.kind === "percent" || view.kind === "tenge"
      ? t(`value.${view.kind}`, { number: view.number })
      : t(`value.${view.kind}`, { number: view.number, tenge: view.tenge ?? "" });
  };

  /** Number parts for the method text, taken from the data so nothing is typed in twice. */
  const part = (set: RuleSet, id: RuleId) => describeRuleValue(getRule(set, id), set);

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex max-w-3xl flex-col gap-10">
        <header className="flex flex-col gap-3">
          <h1 className="text-title">{t("title")}</h1>
          <p className="text-lead">{t("lead")}</p>
        </header>

        <section aria-labelledby="legend-title" className="flex flex-col gap-3">
          <h2 id="legend-title" className="text-heading">
            {t("legendTitle")}
          </h2>
          <ul className="flex flex-col gap-2">
            {(["verified", "needs_accountant", "unverified"] as const).map((confidence) => (
              <li key={confidence} className="flex flex-wrap items-center gap-2">
                <Badge tone={toneOf(confidence)}>{t(`confidence.${confidence}`)}</Badge>
                <span>{t(`legend.${confidence}`)}</span>
              </li>
            ))}
          </ul>
        </section>

        {ruleSets.map((set) => (
          <section key={set.id} aria-labelledby={`rules-${set.id}`} className="flex flex-col gap-6">
            <header className="flex flex-col gap-1">
              <h2 id={`rules-${set.id}`} className="text-display">
                {t("rulesHeading", { year: set.year })}
              </h2>
              <p className="text-muted">
                {t("rulesInfo", { date: formatIsoDate(latestVerification(set)) })}
              </p>
            </header>

            {groupRules(set).map((group) => (
              <div key={group.key} className="flex flex-col gap-3">
                <h3 className="text-heading">{tGroups(group.key)}</h3>
                <ul className="flex flex-col gap-3">
                  {group.rules.map((rule) => (
                    <li
                      key={rule.id}
                      className="border-border bg-surface flex flex-col gap-2 rounded-lg border p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <span className="font-semibold">
                          {tRules(rule.id as Parameters<typeof tRules>[0])}
                        </span>
                        <span className="font-display tabular-nums">{valueText(rule, set)}</span>
                      </div>
                      <p>
                        {t("sourceLabel")}:{" "}
                        <a
                          href={rule.source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link"
                        >
                          {tActs("articleLabel", {
                            act: tActs(`acts.${rule.source.act}`),
                            article: rule.source.articleNumber,
                          })}
                          <span className="sr-only"> ({t("externalLinkHint")})</span>
                        </a>
                      </p>
                      <p className="text-muted text-sm">
                        {rule.source.title}, {rule.source.article}
                      </p>
                      <p className="text-muted text-sm">
                        {rule.effective_from_basis === "legal"
                          ? t("effective.legal", { date: formatIsoDate(rule.effective_from) })
                          : t("effective.ruleSetStart", { year: set.year })}
                        {". "}
                        {t("effective.verifiedOn", { date: formatIsoDate(rule.last_verified) })}
                      </p>
                      <div>
                        <Badge tone={toneOf(rule.confidence)}>
                          {t(`confidence.${rule.confidence}`)}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="flex flex-col gap-3">
              <h3 className="text-heading">{t("assumptionsTitle")}</h3>
              <p>{t("assumptionsLead")}</p>
              <ul className="flex flex-col gap-3">
                {set.assumptions.map((assumption) => (
                  <li
                    key={assumption.id}
                    className="border-border bg-surface flex flex-col gap-2 rounded-lg border p-4"
                  >
                    <span>{tAssumptions(assumption.id as Parameters<typeof tAssumptions>[0])}</span>
                    <div>
                      <Badge tone="warning">{t(`confidence.${assumption.confidence}`)}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        {current !== undefined && (
          <section aria-labelledby="method-title" className="flex flex-col gap-4">
            <h2 id="method-title" className="text-display">
              {t("method.title")}
            </h2>
            <p>{t("method.lead", { year: current.year })}</p>

            <h3 className="text-heading">{t("method.employeeTitle")}</h3>
            {/* A real sequence: each step uses the result of the one before. */}
            <ol className="flex list-decimal flex-col gap-2 pl-6">
              <li>{t("method.steps.gross")}</li>
              <li>
                {t("method.steps.opv", {
                  rate: part(current, "opv.rate").number,
                  cap: part(current, "opv.cap").number,
                  capTenge: part(current, "opv.cap").tenge ?? "",
                })}
              </li>
              <li>
                {t("method.steps.vosms", {
                  rate: part(current, "vosms.rate").number,
                  cap: part(current, "vosms.cap").number,
                  capTenge: part(current, "vosms.cap").tenge ?? "",
                })}
              </li>
              <li>
                {t("method.steps.deduction", {
                  amount: part(current, "ipn.deduction.base.monthly").number,
                  amountTenge: part(current, "ipn.deduction.base.monthly").tenge ?? "",
                })}
              </li>
              <li>
                {t("method.steps.ipn", {
                  rate: part(current, "ipn.rate.base").number,
                  highRate: part(current, "ipn.rate.high").number,
                  threshold: part(current, "ipn.threshold.annual").number,
                  thresholdTenge: part(current, "ipn.threshold.annual").tenge ?? "",
                })}
              </li>
              <li>{t("method.steps.net")}</li>
            </ol>

            <h3 className="text-heading">{t("method.employerTitle")}</h3>
            <p>
              {t("method.employer", {
                socialTaxRate: part(current, "socialTax.rate").number,
                opvrRate: part(current, "opvr.rate").number,
                soRate: part(current, "so.rate").number,
                oosmsRate: part(current, "oosms.rate").number,
              })}
            </p>

            <h3 className="text-heading">{t("method.reverseTitle")}</h3>
            <p>{t("method.reverse")}</p>

            <h3 className="text-heading">{t("method.roundingTitle")}</h3>
            <p>{t("method.rounding")}</p>
          </section>
        )}

        <p>
          <FeedbackLink />
        </p>
      </div>
    </Container>
  );
}
