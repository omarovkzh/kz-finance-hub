import type { ReactNode } from "react";

/**
 * One labelled form control with optional hint and error text, wired for screen readers:
 * the label is tied to the control by `htmlFor`, and the hint/error are announced with it via
 * `aria-describedby` (use `describedBy` on the control).
 *
 * Styling lives here and in `inputClassName` only, so the design pass (step 13) can restyle every
 * form in one place.
 */

export const inputClassName =
  "min-h-11 w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-base text-foreground aria-[invalid=true]:border-error aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-error";

export function hintId(id: string) {
  return `${id}-hint`;
}
export function errorId(id: string) {
  return `${id}-error`;
}

/** Value for the control's aria-describedby, or undefined when there is nothing to describe. */
export function describedBy(id: string, parts: { hint?: boolean; error?: boolean }) {
  const ids = [parts.hint && hintId(id), parts.error && errorId(id)].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {hint !== undefined && (
        <p id={hintId(id)} className="text-muted text-sm">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId(id)} className="text-error text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
