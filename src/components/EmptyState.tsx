import type { ReactNode } from "react";

/**
 * What to show when there is nothing to show yet ("fill in your profile", "no result yet"):
 * say what is missing and offer the next step, instead of leaving a blank area.
 */
export function EmptyState({
  title,
  children,
  action,
}: {
  title?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="border-border bg-surface flex flex-col items-start gap-4 rounded-lg border p-6">
      {title !== undefined && <h2 className="text-heading">{title}</h2>}
      <div>{children}</div>
      {action}
    </section>
  );
}
