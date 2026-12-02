import { useTranslations } from "next-intl";

/**
 * First focusable element on every page: lets keyboard and screen-reader users jump past the
 * header. Hidden until it receives focus.
 */
export function SkipLink() {
  const t = useTranslations("Layout");
  return (
    <a
      href="#main"
      className="focus:bg-background focus:text-foreground sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:px-4 focus:py-2 focus:shadow"
    >
      {t("skipToContent")}
    </a>
  );
}
