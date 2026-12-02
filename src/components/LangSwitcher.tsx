"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

/**
 * Each language is written in that language (an "endonym"), so a visitor who cannot read the
 * current page can still find theirs. Short forms keep the pill compact in the header.
 */
const ENDONYMS: Record<AppLocale, string> = {
  ru: "Рус",
  kk: "Қаз",
};

/** Full names for screen readers (the visible text is abbreviated). */
const FULL_NAMES: Record<AppLocale, string> = {
  ru: "Русский",
  kk: "Қазақша",
};

/**
 * Switches language by linking to the same page in the other locale. Plain links (not buttons)
 * so it works without JavaScript, can be opened in a new tab, and search engines can follow it.
 */
export function LangSwitcher({ label }: { label: string }) {
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={label}>
      <ul className="bg-accent-soft flex gap-1 rounded-full p-1">
        {routing.locales.map((locale) => (
          <li key={locale}>
            {locale === current ? (
              <span
                lang={locale}
                aria-current="true"
                aria-label={FULL_NAMES[locale]}
                className="bg-accent text-accent-foreground block rounded-full px-3.5 py-1.5 text-sm font-semibold"
              >
                {ENDONYMS[locale]}
              </span>
            ) : (
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                aria-label={FULL_NAMES[locale]}
                className="hover:bg-surface block rounded-full px-3.5 py-1.5 text-sm font-semibold"
              >
                {ENDONYMS[locale]}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
