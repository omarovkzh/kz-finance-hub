import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_NAME } from "@/lib/site";
import { listModules } from "@/modules/registry";
import { Container } from "./Container";
import { LangSwitcher } from "./LangSwitcher";
import { LogoMark } from "./Logo";

export function SiteHeader() {
  const t = useTranslations("Layout");
  const tModules = useTranslations("Modules");
  return (
    <header>
      <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4">
        <Link
          href="/"
          aria-label={t("homeLink")}
          className="font-display flex items-center gap-2.5 text-base font-semibold tracking-tight"
        >
          <LogoMark />
          {SITE_NAME}
        </Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <nav aria-label={t("mainNavigation")}>
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {/* One link per registered tool: a new module shows up here by itself. */}
              {listModules().map((tool) => (
                <li key={tool.id}>
                  <Link href={`/tools/${tool.id}`} className="link-subtle py-1 font-medium">
                    {tModules(`${tool.id}.title`)}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/profile" className="link-subtle py-1 font-medium">
                  {t("profileLink")}
                </Link>
              </li>
            </ul>
          </nav>
          <LangSwitcher label={t("languageSwitcher")} />
        </div>
      </Container>
    </header>
  );
}
