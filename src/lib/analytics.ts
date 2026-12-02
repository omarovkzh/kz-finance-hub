import type { BeforeSendEvent } from "@vercel/analytics/next";

/**
 * Privacy hygiene for analytics: whatever happens, only the page path leaves the browser, never
 * a query string, a fragment or credentials in the address. Our app never puts personal data in
 * URLs, so this is a second lock on the same door.
 */

export function stripUrlDetails(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    // A relative path (or text that is not a URL): cut at the first "?" or "#".
    return url.split(/[?#]/, 1)[0] ?? "";
  }
}

/** Used as the analytics script's `beforeSend`: returns the event with a cleaned URL. */
export function sanitizeAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: stripUrlDetails(event.url) };
}
