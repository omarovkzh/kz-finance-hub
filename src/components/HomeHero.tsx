"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { buttonClassName } from "@/components/Button";
import { amountInputClassName, describedBy, Field } from "@/components/Field";
import { ResultCard, type ResultRow } from "@/components/ResultCard";
import {
  buildPayrollParams,
  calculateMonth,
  getRule,
  getRuleSet,
  latestVerification,
  parseAmount,
} from "@/engine";
import { Link } from "@/i18n/navigation";
import { formatIsoDate } from "@/lib/formatDate";

const HOME_RULES_YEAR = 2026;
const EXAMPLE_GROSS = 400_000;

/**
 * The home page hero: the question, one input, and a live pay slip that answers it. Uses the
 * same tested engine as the calculator. Nothing is stored or sent; the typed amount stays here.
 */
export function HomeHero() {
  const t = useTranslations("Home");
  const tProfile = useTranslations("Profile");
  const tSources = useTranslations("Sources");

  const ruleSet = getRuleSet(HOME_RULES_YEAR);
  if (ruleSet === undefined) throw new Error(`No rules for ${HOME_RULES_YEAR}`);
  const params = useMemo(() => buildPayrollParams(ruleSet), [ruleSet]);

  const [text, setText] = useState("400 000");
  // While the text is not a valid amount, the slip keeps showing the last valid one.
  const [gross, setGross] = useState(EXAMPLE_GROSS);
  const parsed = parseAmount(text);
  const error =
    !parsed.ok && parsed.reason !== "empty" ? tProfile(`errors.${parsed.reason}`) : undefined;

  const month = useMemo(() => calculateMonth(gross, params), [gross, params]);
  const { employee } = month;

  const source = (ruleId: "opv.rate" | "vosms.rate" | "ipn.rate.base") => {
    const { url, articleNumber } = getRule(ruleSet, ruleId).source;
    return [{ href: url, label: tSources("articleShort", { article: articleNumber }) }];
  };

  const rows: ResultRow[] = [
    { id: "gross", label: t("slip.rows.gross"), amount: month.gross },
    {
      id: "opv",
      label: t("slip.rows.opv"),
      amount: employee.opv,
      prefix: "−",
      swatch: "pension",
      sources: source("opv.rate"),
    },
    {
      id: "vosms",
      label: t("slip.rows.vosms"),
      amount: employee.vosms,
      prefix: "−",
      swatch: "health",
      sources: source("vosms.rate"),
    },
    {
      id: "ipn",
      label: t("slip.rows.ipn"),
      amount: employee.ipn,
      prefix: "−",
      swatch: "tax",
      sources: source("ipn.rate.base"),
    },
  ];

  return (
    <div className="grid items-center gap-x-14 gap-y-12 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="flex flex-col gap-6">
        <h1 className="text-hero">{t("hero.title")}</h1>
        <p className="text-lead max-w-xl">{t("hero.lead")}</p>

        <form
          noValidate
          onSubmit={(event) => event.preventDefault()}
          className="flex max-w-md flex-col gap-5"
        >
          <Field
            id="home-amount"
            label={t("hero.amountLabel")}
            hint={t("hero.amountHint")}
            error={error}
          >
            <input
              id="home-amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className={amountInputClassName}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                const next = parseAmount(event.target.value);
                if (next.ok) setGross(next.value);
              }}
              aria-invalid={error !== undefined}
              aria-describedby={describedBy("home-amount", {
                hint: true,
                error: error !== undefined,
              })}
            />
          </Field>
          <Link href="/tools/salary" className={buttonClassName("primary", "self-start")}>
            {t("hero.cta")}
          </Link>
          <p className="text-muted text-sm">{t("hero.note")}</p>
        </form>
      </div>

      <div className="py-4 lg:rotate-[1.2deg]">
        <ResultCard
          heading={t("slip.heading")}
          stamp={t("slip.stamp")}
          primaryLabel={t("slip.net")}
          primaryAmount={month.net}
          currency="₸"
          breakdownTitle={t("slip.breakdownTitle")}
          columns={{ line: t("slip.columns.line"), amount: t("slip.columns.amount") }}
          externalLinkHint={t("slip.externalLinkHint")}
          rows={rows}
          bar={{
            caption: t("slip.barLabel"),
            segments: [
              { id: "net", amount: month.net },
              { id: "pension", amount: employee.opv },
              { id: "health", amount: employee.vosms },
              { id: "tax", amount: employee.ipn },
            ],
          }}
          footnote={t("slip.legal", {
            year: ruleSet.year,
            date: formatIsoDate(latestVerification(ruleSet)),
          })}
        />
      </div>
    </div>
  );
}
