import { defineRouting } from "next-intl/routing";

/**
 * Locale routing. The locale lives in the URL (/ru/..., /kk/...), so every page has one
 * shareable, indexable address per language.
 *
 * `localeCookie: false` is a privacy decision: next-intl would otherwise remember the visitor's
 * language in a cookie. We store nothing; language comes from the URL, and from the browser's
 * Accept-Language header only on the very first redirect from "/".
 */
export const routing = defineRouting({
  locales: ["ru", "kk"],
  defaultLocale: "ru",
  localePrefix: "always",
  localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];
