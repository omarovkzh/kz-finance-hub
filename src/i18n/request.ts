import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

/**
 * Loads the messages for the request's locale. Module-specific messages will be merged in here
 * when the module registry exists (step 12), so a new module never edits the shared files.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    // Pinned so dates format identically on the server (UTC on Vercel), in the browser and on a
    // developer machine, avoiding server/client mismatches. Kazakhstan uses a single zone, UTC+5.
    timeZone: "Asia/Almaty",
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
