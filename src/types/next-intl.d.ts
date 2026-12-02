import type { AppLocale } from "@/i18n/routing";
import type messages from "@/i18n/messages/ru.json";

// Makes translation keys and locales type-checked: a typo in t("Layout.skipToContnt") or an
// unknown locale fails `npm run typecheck`. Russian is the source of truth for the key shape;
// a test checks that Kazakh has exactly the same keys.
declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
  }
}
