import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/site";
import { listModules } from "@/modules/registry";
import { LangSwitcher } from "./LangSwitcher";

export function SiteHeader() {
  const t = useTranslations("Layout");
  const tModules = useTranslations("Modules");
  return (
    <header className="border-border border-b">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" aria-label={t("homeLink")} className="text-lg font-semibold">
          {SITE_NAME}
        </Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <nav aria-label={t("mainNavigation")}>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {/* One link per registered tool: a new module shows up here by itself. */}
              {listModules().map((tool) => (
                <li key={tool.id}>
                  <Link href={`/tools/${tool.id}`} className="link-subtle">
                    {tModules(`${tool.id}.title`)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/profile" className="link-subtle">
                  {t("profileLink")}
                </Link>
              </li>
            </ul>
          </nav>
          <LangSwitcher label={t("languageSwitcher")} />
        </div>
      </div>
    </header>
  );
}
