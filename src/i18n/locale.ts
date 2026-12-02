import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type AppLocale } from "./routing";

/**
 * Every page and layout under [locale] starts with this. It validates the URL segment (unknown
 * locale -> 404) and tells next-intl which locale this render is for, which is what lets the
 * pages be prerendered statically instead of rendered per request.
 *
 * Needed in pages as well as in the layout because Next.js may render them in parallel.
 */
export async function resolveLocale(params: Promise<{ locale: string }>): Promise<AppLocale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return locale;
}
