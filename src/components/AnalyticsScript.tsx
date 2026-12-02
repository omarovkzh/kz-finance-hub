"use client";

import { Analytics } from "@vercel/analytics/next";
import { sanitizeAnalyticsEvent } from "@/lib/analytics";

/**
 * Cookieless, page-level analytics (Vercel Web Analytics). No custom events, no properties.
 * A client component because `beforeSend` is a function. It only sends on Vercel's own hosting;
 * in development and in tests it does nothing.
 */
export function AnalyticsScript() {
  return <Analytics beforeSend={sanitizeAnalyticsEvent} />;
}
