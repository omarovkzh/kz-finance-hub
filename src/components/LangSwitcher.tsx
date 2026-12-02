"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

/**
 * Each language is written in that language (an "endonym"), so a visitor who cannot read the
 * current page can still find theirs. That is why these are not in the message files.
 */
const ENDONYMS: Record<AppLocale, string> = {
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
      <ul className="flex gap-3">
        {routing.locales.map((locale) => (
          <li key={locale}>
            {locale === current ? (
              <span lang={locale} aria-current="true" className="font-semibold">
                {ENDONYMS[locale]}
              </span>
            ) : (
              <Link
                href={pathname}
                locale={locale}
                lang={locale}
                hrefLang={locale}
                className="link-subtle"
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
