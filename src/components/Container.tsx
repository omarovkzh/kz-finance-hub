import type { ReactNode } from "react";

/** The page width and side padding, shared by the header, every page and the footer. */
export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-5xl px-4 sm:px-6 ${className}`.trim()}>{children}</div>
  );
}
