import { routing, type AppLocale } from "@/i18n/routing";

/**
 * Canonical URLs and hreflang alternates. Pure functions so they can be tested.
 *
 * Why canonical + hreflang: every page exists in two languages. Canonical tells search engines
 * which address is the "real" one for a page; hreflang tells them the two are translations of
 * each other, so a Kazakh searcher is shown /kk and a Russian one /ru.
 */

const DEFAULT_SITE_URL = "https://kz-finance-hub.vercel.app";

/**
 * The public address, from NEXT_PUBLIC_SITE_URL when it is a plain https origin; otherwise the
 * default. Set it when a custom domain is attached.
 */
export function resolveSiteUrl(configured: string | undefined): string {
  if (configured === undefined || configured === "") return DEFAULT_SITE_URL;
  try {
    const url = new URL(configured);
    const plainOrigin = url.protocol === "https:" && (url.pathname === "/" || url.pathname === "");
    return plainOrigin && url.search === "" && url.hash === "" ? url.origin : DEFAULT_SITE_URL;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = resolveSiteUrl(process.env["NEXT_PUBLIC_SITE_URL"]);

/** "/sources" -> "/kk/sources"; the home page ("/") -> "/kk". */
export function localizedPath(locale: AppLocale, path: string): string {
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

export function absoluteUrl(locale: AppLocale, path: string): string {
  return `${SITE_URL}${localizedPath(locale, path)}`;
}

export function pageAlternates(
  locale: AppLocale,
  path: string,
): { canonical: string; languages: Record<string, string> } {
  const languages: Record<string, string> = {};
  for (const other of routing.locales) languages[other] = absoluteUrl(other, path);
  languages["x-default"] = absoluteUrl(routing.defaultLocale, path);
  return { canonical: absoluteUrl(locale, path), languages };
}
