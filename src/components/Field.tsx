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
  "w-full rounded border border-current/30 bg-transparent px-3 py-2 aria-[invalid=true]:border-red-600";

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
        <p id={hintId(id)} className="text-sm opacity-70">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId(id)} className="text-sm font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
