import type { AppLocale } from "@/i18n/routing";
import type messages from "@/i18n/messages/ru.json";
import type { ModuleMessages } from "@/modules/registry";

// Makes translation keys and locales type-checked: a typo in t("Layout.skipToContnt") or an
// unknown locale fails `npm run typecheck`. Russian is the source of truth for the key shape of
// the shared messages; each module's messages are typed from the module itself (derived from the
// registry, see modules/registry.ts), and its Kazakh object must match its Russian one.
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages & { Modules: ModuleMessages };
  }
}
