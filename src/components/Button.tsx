import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";

/** 44px minimum height: the recommended minimum touch target size. */
const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:brightness-95",
  secondary: "border border-border-strong bg-surface text-foreground hover:bg-accent-soft",
  danger: "border border-error bg-surface text-error hover:bg-background",
};

/** Class names for things that must LOOK like a button but are links (`<Link>`, `<a>`). */
export function buttonClassName(variant: ButtonVariant = "primary", extra = ""): string {
  return [base, variants[variant], extra].filter(Boolean).join(" ");
}

/** `type` defaults to "button" so a button inside a form never submits it by accident. */
export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClassName(variant, className)} {...rest} />;
}
