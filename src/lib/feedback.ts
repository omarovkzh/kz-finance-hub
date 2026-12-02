/**
 * Builds the "Report an error / suggest an idea" link.
 *
 * Privacy rule (CLAUDE.md): a feedback link may carry ONLY the tool id, the language and the
 * rules year. Never the profile, never calculation inputs. The input type below makes that a
 * compile-time guarantee, and the function copies only those three fields at runtime.
 *
 * No backend and no third-party form service: a plain `mailto:` link, or, until an address is
 * configured, the project's public issue tracker (note: issues are public).
 */

export interface FeedbackContext {
  /** Tool id, e.g. "salary". Absent on pages that are not a tool. */
  readonly tool?: string;
  readonly language: string;
  readonly rulesYear?: number;
}

export interface FeedbackLinkInput {
  /** Address from NEXT_PUBLIC_FEEDBACK_EMAIL. Undefined or invalid -> fallback link. */
  readonly email: string | undefined;
  /** Where to send people when there is no valid email (the public issue tracker). */
  readonly fallbackUrl: string;
  /** Localized subject line. */
  readonly subject: string;
  /** Localized sentence asking not to include personal data. */
  readonly intro: string;
  /** Localized labels for the context lines. */
  readonly labels: { readonly tool: string; readonly language: string; readonly rulesYear: string };
  readonly context: FeedbackContext;
}

// Deliberately simple: something@something.tld without spaces, commas, "?" or line breaks.
// Those characters are how a mailto link could be bent into adding recipients or headers.
const PLAUSIBLE_EMAIL = /^[^\s@,?&#%]+@[^\s@,?&#%.]+(\.[^\s@,?&#%.]+)+$/;

export function isPlausibleEmail(value: string): boolean {
  return PLAUSIBLE_EMAIL.test(value);
}

function buildBody(input: FeedbackLinkInput): string {
  const { intro, labels, context } = input;
  const lines: string[] = [];
  if (context.tool !== undefined) lines.push(`${labels.tool}: ${context.tool}`);
  lines.push(`${labels.language}: ${context.language}`);
  if (context.rulesYear !== undefined) lines.push(`${labels.rulesYear}: ${context.rulesYear}`);
  return `${intro}\n\n${lines.join("\n")}`;
}

export function buildFeedbackHref(input: FeedbackLinkInput): string {
  const body = encodeURIComponent(buildBody(input));
  const subject = encodeURIComponent(input.subject);

  if (input.email !== undefined && isPlausibleEmail(input.email)) {
    return `mailto:${input.email}?subject=${subject}&body=${body}`;
  }
  return `${input.fallbackUrl}?title=${subject}&body=${body}`;
}
