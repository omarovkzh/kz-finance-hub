/**
 * The mark: a sun (the gold of the flag) with a cross inside a ring, the shape of a shanyrak,
 * the crown of a yurt. Drawn with design tokens so it works in light and dark mode.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="14" fill="var(--ds-highlight)" />
      <circle
        cx="16"
        cy="16"
        r="8.5"
        fill="none"
        stroke="var(--ds-highlight-foreground)"
        strokeWidth="2"
      />
      <path d="M16 7.5v17M7.5 16h17" stroke="var(--ds-highlight-foreground)" strokeWidth="2" />
    </svg>
  );
}
