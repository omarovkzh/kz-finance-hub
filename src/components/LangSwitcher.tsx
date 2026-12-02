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

/**
 * The rest of each full name, read by screen readers only. The accessible name is the visible
 * text plus this ("Рус" + "ский"), so it always contains what sighted users see (WCAG 2.5.3,
 * label in name), which an aria-label with a different word would not guarantee.
 */
const HIDDEN_SUFFIX: Record<AppLocale, string> = {
  ru: "ский",
  kk: "ақша",
};

function Label({ locale }: { locale: AppLocale }) {
  return (
    <>
      {ENDONYMS[locale]}
      <span className="sr-only">{HIDDEN_SUFFIX[locale]}</span>
    </>
  );
}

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
                className="bg-accent text-accent-foreground block rounded-full px-3.5 py-1.5 text-sm font-semibold"
              >
                <Label locale={locale} />
              </span>
            ) : (
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                className="hover:bg-surface block rounded-full px-3.5 py-1.5 text-sm font-semibold"
              >
                <Label locale={locale} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
