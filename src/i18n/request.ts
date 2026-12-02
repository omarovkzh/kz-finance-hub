import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { MODULES } from "@/modules/registry";
import { routing } from "./routing";

/**
 * Loads the messages for the request's locale: the shared files, plus each tool's own messages
 * mounted under `Modules.<id>`. The tools come from the registry, so a new module's messages
 * appear automatically and nobody edits the shared message files.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  const shared = (await import(`./messages/${locale}.json`)).default;
  const modules = Object.fromEntries(MODULES.map((tool) => [tool.id, tool.messages[locale]]));

  return {
    locale,
    // Pinned so dates format identically on the server (UTC on Vercel), in the browser and on a
    // developer machine, avoiding server/client mismatches. Kazakhstan uses a single zone, UTC+5.
    timeZone: "Asia/Almaty",
    messages: { ...shared, Modules: modules },
  };
});
