import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "warning";

const tones: Record<BadgeTone, string> = {
  neutral: "border border-border-strong bg-surface text-foreground",
  // Used for "ask an accountant" flags: a notice, never an error.
  warning: "bg-warning-bg text-warning-foreground",
};

/** A short label such as "confirm with an accountant". Text always says what it means. */
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
