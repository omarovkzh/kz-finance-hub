import { getTranslations } from "next-intl/server";
import { resolveLocale } from "@/i18n/locale";

// Placeholder until the landing page (step 19). The layout provides <main>.
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  await resolveLocale(params);
  const t = await getTranslations("Home");

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-lg opacity-80">{t("lead")}</p>
    </section>
  );
}
