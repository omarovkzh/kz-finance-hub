import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ToolShell } from "@/components/ToolShell";
import { resolveLocale } from "@/i18n/locale";
import { routing } from "@/i18n/routing";
import { pageAlternates } from "@/lib/seo";
import { getModule, MODULES } from "@/modules/registry";
import { ProfileGate } from "@/profile/ProfileGate";

// One route serves every tool. The set of tools comes from the registry, so adding a module adds
// its pages (in every language) without touching this file. Unknown ids are a 404, not rendered
// on demand.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => MODULES.map((tool) => ({ locale, toolId: tool.id })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tools/[toolId]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const tool = getModule((await params).toolId);
  if (tool === undefined) notFound();
  const t = await getTranslations({ locale, namespace: `Modules.${tool.id}` });
  const path = `/tools/${tool.id}`;
  return {
    title: t("title"),
    description: t("description"),
    alternates: pageAlternates(locale, path),
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: pageAlternates(locale, path).canonical,
    },
  };
}

export default async function ToolPage({ params }: PageProps<"/[locale]/tools/[toolId]">) {
  const locale = await resolveLocale(params);
  const tool = getModule((await params).toolId);
  if (tool === undefined) notFound();

  const t = await getTranslations({ locale, namespace: `Modules.${tool.id}` });

  return (
    <ToolShell
      toolId={tool.id}
      title={t("title")}
      description={t("description")}
      rulesYear={tool.rulesYear}
      about={tool.About === undefined ? undefined : <tool.About />}
    >
      <ProfileGate
        requiredFields={tool.requiredProfileFields}
        supportedEmployment={tool.supportedEmployment}
      >
        <tool.Component />
      </ProfileGate>
    </ToolShell>
  );
}
