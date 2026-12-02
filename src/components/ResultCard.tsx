import type { ReactNode } from "react";
import { formatAmount } from "@/lib/formatAmount";
import { Badge, type BadgeTone } from "./Badge";

/**
 * The result of a calculation, drawn as a pay slip: every line item on a dotted rule with the
 * legal article it comes from, the answer on a gold band, and (optionally) a bar showing in
 * proportion where each tenge went. Purely presentational: it knows nothing about taxes, and every
 * string arrives as a prop, so any tool can use it.
 *
 * The source links sit under each line's label, not in a third column, so the slip never needs
 * horizontal scrolling on a phone.
 */

/** The parts of a salary, used for the bar and for the colour dot on matching rows. */
export type Swatch = "net" | "pension" | "health" | "tax";

const SWATCH_CLASS: Record<Swatch, string> = {
  net: "bg-bar-net",
  pension: "bg-bar-pension",
  health: "bg-bar-health",
  tax: "bg-bar-tax",
};

export interface ResultRow {
  id: string;
  label: string;
  /** Whole tenge. */
  amount: number;
  /** Shown before the amount, e.g. "−" for a deduction. */
  prefix?: "+" | "−";
  /** Fine print under the label, e.g. "calculated on 450 000". */
  note?: string;
  /** Links to the official texts (open in a new tab). One line can rest on several articles. */
  sources?: readonly { href: string; label: string }[];
  /** A flag such as "confirm with an accountant". */
  badge?: { label: string; tone?: BadgeTone };
  /** Ties the row to a bar segment by colour. */
  swatch?: Swatch;
}

export interface ResultCardProps {
  /** Title of the slip, e.g. "Pay slip". */
  heading: string;
  /** A small rotated stamp in the corner, e.g. "example". */
  stamp?: string;
  /** Label of the gold band, e.g. "You receive". */
  primaryLabel: string;
  /** The answer on the gold band, whole tenge. */
  primaryAmount: number;
  /** Currency sign shown after amounts, e.g. "₸". */
  currency: string;
  /** Screen-reader-only title of the breakdown table. */
  breakdownTitle: string;
  /** Screen-reader-only column headers. */
  columns: { line: string; amount: string };
  /** Screen-reader-only hint appended to external links, e.g. "opens in a new tab". */
  externalLinkHint: string;
  rows: readonly ResultRow[];
  /** Optional line above the band, e.g. the take-home pay when the band shows the gross. */
  total?: { label: string; amount: number };
  /** Optional proportion bar. Decorative: the rows already state every amount in text. */
  bar?: { caption: string; segments: readonly { id: Swatch; amount: number }[] };
  /** Optional fine print at the bottom of the slip. */
  footnote?: ReactNode;
  className?: string;
}

const NO_BREAK_SPACE = " ";

export function ResultCard({
  heading,
  stamp,
  primaryLabel,
  primaryAmount,
  currency,
  breakdownTitle,
  columns,
  externalLinkHint,
  rows,
  total,
  bar,
  footnote,
  className = "",
}: ResultCardProps) {
  const money = (amount: number) => `${formatAmount(amount)}${NO_BREAK_SPACE}${currency}`;
  const barTotal = bar?.segments.reduce((sum, segment) => sum + segment.amount, 0) ?? 0;

  return (
    <article className={`pay-slip ${className}`.trim()}>
      <div className="flex items-start justify-between gap-4 px-5 pt-7 pb-2 sm:px-7">
        <h3 className="text-heading">{heading}</h3>
        {stamp !== undefined && (
          <span className="border-muted text-muted shrink-0 rotate-6 rounded-md border-2 px-2 py-0.5 text-sm">
            {stamp}
          </span>
        )}
      </div>

      <table className="w-full border-collapse">
        <caption className="sr-only">{breakdownTitle}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{columns.line}</th>
            <th scope="col">{columns.amount}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-border border-t-2 border-dotted align-top">
              <th scope="row" className="py-3.5 pr-3 pl-5 text-left font-normal sm:pl-7">
                <span className="flex items-baseline gap-2 font-medium">
                  {row.swatch !== undefined && (
                    <span
                      aria-hidden="true"
                      className={`h-3 w-3 shrink-0 translate-y-px rounded-sm ${SWATCH_CLASS[row.swatch]}`}
                    />
                  )}
                  {row.label}
                </span>
                {(row.note !== undefined ||
                  (row.sources?.length ?? 0) > 0 ||
                  row.badge !== undefined) && (
                  <span
                    className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${
                      row.swatch !== undefined ? "pl-5" : ""
                    }`}
                  >
                    {row.note !== undefined && <span className="text-muted">{row.note}</span>}
                    {row.sources?.map((source) => (
                      <a
                        key={source.href}
                        href={source.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link"
                      >
                        {source.label}
                        <span aria-hidden="true"> ↗</span>
                        <span className="sr-only"> ({externalLinkHint})</span>
                      </a>
                    ))}
                    {row.badge !== undefined && (
                      <Badge tone={row.badge.tone ?? "neutral"}>{row.badge.label}</Badge>
                    )}
                  </span>
                )}
              </th>
              <td className="py-3.5 pr-5 pl-3 text-right font-semibold whitespace-nowrap tabular-nums sm:pr-7">
                {row.prefix}
                {money(row.amount)}
              </td>
            </tr>
          ))}
        </tbody>
        {total !== undefined && (
          <tfoot>
            <tr className="border-border-strong border-t-2">
              <th scope="row" className="py-3.5 pr-3 pl-5 text-left font-semibold sm:pl-7">
                {total.label}
              </th>
              <td className="py-3.5 pr-5 pl-3 text-right font-semibold whitespace-nowrap tabular-nums sm:pr-7">
                {money(total.amount)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      <div className="bg-highlight text-highlight-foreground mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4 sm:px-7">
        <p className="font-semibold">{primaryLabel}</p>
        <p className="text-display">{money(primaryAmount)}</p>
      </div>

      {bar !== undefined && barTotal > 0 && (
        <div className="px-5 pt-5 sm:px-7">
          <p className="text-muted mb-2 text-sm">{bar.caption}</p>
          <div aria-hidden="true" className="flex h-7 gap-1">
            {bar.segments
              .filter((segment) => segment.amount > 0)
              .map((segment) => (
                <span
                  key={segment.id}
                  className={`min-w-1.5 rounded-md ${SWATCH_CLASS[segment.id]}`}
                  style={{ flex: `${segment.amount} 1 0` }}
                />
              ))}
          </div>
        </div>
      )}

      {footnote !== undefined && (
        <div className="text-muted px-5 pt-4 text-sm sm:px-7">{footnote}</div>
      )}
      <div className="h-6" />
    </article>
  );
}
