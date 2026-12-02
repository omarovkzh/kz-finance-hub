import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";

/** 48px minimum height: comfortably above the recommended minimum touch target size. */
const base =
  "inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-foreground hover:brightness-110",
  secondary: "border-2 border-accent bg-transparent text-foreground hover:bg-accent-soft",
  danger: "border-2 border-error bg-transparent text-error hover:bg-surface",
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
