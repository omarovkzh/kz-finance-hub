import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/site";
import { LangSwitcher } from "./LangSwitcher";

export function SiteHeader() {
  const t = useTranslations("Layout");
  return (
    <header className="border-b border-current/15">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" aria-label={t("homeLink")} className="text-lg font-semibold">
          {SITE_NAME}
        </Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <nav aria-label={t("mainNavigation")}>
            <Link href="/profile" className="underline">
              {t("profileLink")}
            </Link>
          </nav>
          <LangSwitcher label={t("languageSwitcher")} />
        </div>
      </div>
    </header>
  );
}
