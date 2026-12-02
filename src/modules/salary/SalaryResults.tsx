"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/Badge";
import { ResultCard, type ResultRow, type Swatch } from "@/components/ResultCard";
import type { PayrollParams, RuleSet } from "@/engine";
import { formatAmount } from "@/lib/formatAmount";
import { formatIsoDate } from "@/lib/formatDate";
import { formatRate } from "@/lib/formatRate";
import {
  breakdownSegments,
  collectSources,
  highIncomeStatus,
  latestVerification,
  lineConfidence,
  type LineId,
  type SalaryOutcome,
} from "./compute";

type Ok = Extract<SalaryOutcome, { kind: "ok" }>;

/** Which bar colour each deduction line shares (so the dot on the row matches the bar). */
const SWATCH_BY_LINE: Partial<Record<LineId, Swatch>> = {
  opv: "pension",
  vosms: "health",
  ipn: "tax",
};

/** The tool's result: the pay slip, the employer's cost (secondary), warnings and assumptions. */
export function SalaryResults({
  outcome,
  ruleSet,
  params,
  baseDeductionApplied,
}: {
  outcome: Ok;
  ruleSet: RuleSet;
  params: PayrollParams;
  baseDeductionApplied: boolean;
}) {
  const t = useTranslations("Modules.salary");
  const tSources = useTranslations("Sources");
  const tAssumptions = useTranslations("Assumptions");

  const { month } = outcome;
  const { employee, employer } = month;

  /** Source links and the "ask an accountant" badge for one line. */
  const evidence = (lineId: LineId, ruleIds: Parameters<typeof collectSources>[0]) => {
    const confidence = lineConfidence(lineId, ruleIds, ruleSet);
    return {
      sources: collectSources(ruleIds, ruleSet).map((ref) => ({
        href: ref.url,
        label: tSources("articleLabel", {
          act: tSources(`acts.${ref.act}`),
          article: ref.articleNumber,
        }),
      })),
      ...(confidence !== null && {
        badge: {
          label: t(confidence === "unverified" ? "badges.unverified" : "badges.needsAccountant"),
          tone: "warning" as const,
        },
      }),
    };
  };

  const rate = (basisPoints: number) => formatRate(basisPoints);
  const rateOfBase = (basisPoints: number, base: number) =>
    t("results.notes.rateOfBase", { rate: rate(basisPoints), base: formatAmount(base) });

  // --- The pay slip: what the employee gets ----------------------------------------------------
  const employeeNotes: Record<"opv" | "vosms" | "ipn", string> = {
    opv: rateOfBase(params.opv.rateBp, employee.lines[0]?.base ?? 0),
    vosms: rateOfBase(params.vosms.rateBp, employee.lines[1]?.base ?? 0),
    ipn: [
      t(baseDeductionApplied ? "results.notes.ipn" : "results.notes.ipnNoDeduction", {
        rate: rate(params.ipn.rateBaseBp),
        base: formatAmount(employee.taxableIncome),
      }),
      employee.highRateIncome > 0
        ? t("results.notes.ipnHigh", {
            amount: formatAmount(employee.highRateIncome),
            rate: rate(params.ipn.rateHighBp),
          })
        : null,
    ]
      .filter((part) => part !== null)
      .join("; "),
  };

  const employeeRows: ResultRow[] = [
    ...(outcome.direction === "gross"
      ? [{ id: "gross", label: t("results.rows.gross"), amount: month.gross }]
      : []),
    ...employee.lines.map((line) => ({
      id: line.id,
      label: t(`results.rows.${line.id}`),
      amount: line.amount,
      prefix: "−" as const,
      note: employeeNotes[line.id],
      ...(SWATCH_BY_LINE[line.id] !== undefined && { swatch: SWATCH_BY_LINE[line.id] as Swatch }),
      ...evidence(line.id, line.ruleIds),
    })),
  ];

  // --- Second slip: what the employer pays -----------------------------------------------------
  const employerRows: ResultRow[] = [
    { id: "gross", label: t("employer.rows.gross"), amount: month.gross },
    ...employer.lines.map((line) => ({
      id: line.id,
      label: t(`employer.rows.${line.id}`),
      amount: line.amount,
      prefix: "+" as const,
      note: rateOfBase(
        line.id === "opvr"
          ? params.opvr.rateBp
          : line.id === "so"
            ? params.so.rateBp
            : line.id === "oosms"
              ? params.oosms.rateBp
              : params.socialTax.rateBp,
        line.base,
      ),
      ...evidence(line.id, line.ruleIds),
    })),
  ];

  // --- Warnings and transparency ---------------------------------------------------------------
  const income = highIncomeStatus(employee.taxableIncome, employee.highRateIncome, params);
  const incomeValues = {
    threshold: formatAmount(params.ipn.thresholdAnnual),
    rate: rate(params.ipn.rateHighBp),
  };

  const shared = {
    currency: "₸",
    breakdownTitle: t("results.breakdownTitle"),
    columns: { line: t("results.columns.line"), amount: t("results.columns.amount") },
    externalLinkHint: t("results.externalLinkHint"),
  };

  const detailsClass = "border-border bg-surface rounded-2xl border-2";

  return (
    <div className="flex flex-col gap-6">
      <ResultCard
        {...shared}
        heading={t("results.slipTitle")}
        primaryLabel={t(
          outcome.direction === "gross" ? "results.netPrimary" : "results.grossPrimary",
        )}
        primaryAmount={outcome.direction === "gross" ? month.net : month.gross}
        rows={employeeRows}
        bar={{ caption: t("results.barLabel"), segments: breakdownSegments(month) }}
        {...(outcome.direction === "net" && {
          total: { label: t("results.rows.netGoal"), amount: month.net },
        })}
        footnote={t("rules.info", {
          year: ruleSet.year,
          date: formatIsoDate(latestVerification(ruleSet)),
        })}
      />

      {income !== "none" && (
        <p role="note" className="bg-warning-bg text-warning-foreground rounded-xl p-4">
          {t(income === "applies" ? "highIncome.applies" : "highIncome.mayApply", incomeValues)}
        </p>
      )}

      <details className={detailsClass}>
        <summary className="cursor-pointer p-4 font-semibold">{t("employer.summary")}</summary>
        <div className="flex flex-col gap-4 p-4 pt-0">
          <p className="text-muted">{t("employer.lead")}</p>
          <ResultCard
            {...shared}
            heading={t("employer.slipTitle")}
            primaryLabel={t("employer.primary")}
            primaryAmount={month.employerTotalCost}
            rows={employerRows}
          />
        </div>
      </details>

      <details className={detailsClass}>
        <summary className="cursor-pointer p-4 font-semibold">{t("assumptions.title")}</summary>
        <div className="flex flex-col gap-3 p-4 pt-0">
          <p className="text-muted">{t("assumptions.lead")}</p>
          <ul className="flex flex-col gap-3">
            {ruleSet.assumptions.map((assumption) => (
              <li key={assumption.id} className="flex flex-col items-start gap-1">
                <span>{tAssumptions(assumption.id as Parameters<typeof tAssumptions>[0])}</span>
                <Badge tone="warning">
                  {t(
                    assumption.confidence === "unverified"
                      ? "badges.unverified"
                      : "badges.needsAccountant",
                  )}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}
