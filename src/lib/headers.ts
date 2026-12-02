/**
 * HTTP response headers sent with every page (wired up in next.config.ts).
 *
 * Kept in a plain module, not inside next.config.ts, so they can be unit-tested.
 * No Content-Security-Policy yet: Next.js emits inline scripts, so a useful CSP needs a nonce
 * setup that deserves its own step. HSTS is added by the hosting platform.
 */

export interface HeaderEntry {
  readonly key: string;
  readonly value: string;
}

export const SECURITY_HEADERS: readonly HeaderEntry[] = [
  // Browsers must trust the declared content type instead of guessing it.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Nobody may embed the app in a frame (clickjacking). Replaced by CSP frame-ancestors later.
  { key: "X-Frame-Options", value: "DENY" },
  // Links to official sources and feedback reveal only our origin, never a full path.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The app needs none of these browser features, so switch them off.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

/**
 * LAUNCH SWITCH. While false, every response carries `X-Robots-Tag: noindex`, so search engines
 * do not index the site. Turn it on in step 17 (SEO) together with robots.txt and the sitemap,
 * and only after the privacy notice page (step 18) exists.
 */
export const INDEXING_ALLOWED = false;

export function responseHeaders(indexingAllowed: boolean = INDEXING_ALLOWED): HeaderEntry[] {
  return indexingAllowed
    ? [...SECURITY_HEADERS]
    : [...SECURITY_HEADERS, { key: "X-Robots-Tag", value: "noindex" }];
}
