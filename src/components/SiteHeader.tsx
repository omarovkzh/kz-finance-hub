import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/site";
import { LangSwitcher } from "./LangSwitcher";

export function SiteHeader() {
  const t = useTranslations("Layout");
  return (
    <header className="border-b border-current/15">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" aria-label={t("homeLink")} className="text-lg font-semibold">
          {SITE_NAME}
        </Link>
        <LangSwitcher label={t("languageSwitcher")} />
      </div>
    </header>
  );
}
