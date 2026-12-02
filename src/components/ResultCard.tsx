import { formatAmount } from "@/lib/formatAmount";
import { Badge, type BadgeTone } from "./Badge";

/**
 * The result of a calculation: one big figure on top, then every line of the breakdown, each
 * with the legal article it comes from. Purely presentational: it knows nothing about taxes, and
 * every string arrives as a prop, so any tool can use it.
 *
 * Layout choice: the source link sits under each line's label, not in a third column. Three
 * columns get cramped at 360px; this way the card never needs horizontal scrolling.
 */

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
}

export interface ResultCardProps {
  /** Small label above the big figure, e.g. "You receive". */
  primaryLabel: string;
  /** The big figure, whole tenge. */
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
  /** Optional closing line, e.g. the employer's total cost. */
  total?: { label: string; amount: number };
}

const NO_BREAK_SPACE = " ";

export function ResultCard({
  primaryLabel,
  primaryAmount,
  currency,
  breakdownTitle,
  columns,
  externalLinkHint,
  rows,
  total,
}: ResultCardProps) {
  const money = (amount: number) => `${formatAmount(amount)}${NO_BREAK_SPACE}${currency}`;

  return (
    <article className="border-border bg-surface overflow-hidden rounded-lg border">
      <div className="bg-accent-soft p-5 sm:p-6">
        <p className="font-medium">{primaryLabel}</p>
        <p className="text-display text-accent">{money(primaryAmount)}</p>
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
            <tr key={row.id} className="border-border border-t align-top">
              <th scope="row" className="py-3 pr-3 pl-5 text-left font-normal sm:pl-6">
                <span className="font-medium">{row.label}</span>
                {(row.note !== undefined ||
                  (row.sources?.length ?? 0) > 0 ||
                  row.badge !== undefined) && (
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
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
              <td className="py-3 pr-5 pl-3 text-right font-medium whitespace-nowrap tabular-nums sm:pr-6">
                {row.prefix}
                {money(row.amount)}
              </td>
            </tr>
          ))}
        </tbody>
        {total !== undefined && (
          <tfoot>
            <tr className="border-border-strong border-t">
              <th scope="row" className="py-3 pr-3 pl-5 text-left font-semibold sm:pl-6">
                {total.label}
              </th>
              <td className="py-3 pr-5 pl-3 text-right font-semibold whitespace-nowrap tabular-nums sm:pr-6">
                {money(total.amount)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </article>
  );
}
