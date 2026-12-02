import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { pageAlternates } from "@/lib/seo";
import { MODULES } from "@/modules/registry";

/**
 * Every public page in every language, each entry pointing at its translations (hreflang).
 * Tool pages come from the registry, so a new module is listed without editing this file.
 * The profile form is left out on purpose: it has nothing to read and is marked noindex.
 */
const PUBLIC_PATHS = ["/", "/sources", "/privacy", ...MODULES.map((tool) => `/tools/${tool.id}`)];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) =>
    routing.locales.map((locale) => {
      const { canonical, languages } = pageAlternates(locale, path);
      return { url: canonical, alternates: { languages } };
    }),
  );
}
