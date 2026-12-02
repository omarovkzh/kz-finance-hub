import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/Container";
import { resolveLocale } from "@/i18n/locale";
import { formatIsoDate } from "@/lib/formatDate";
import { pageAlternates } from "@/lib/seo";

/**
 * Update this date whenever the notice or what the site collects changes. It is part of the
 * promise the page makes, so changing analytics without touching it is a bug.
 */
const UPDATED_ON = "2026-12-02";

const NONE_ITEMS = ["accounts", "cookies", "database", "urls", "fonts"] as const;
const ANALYTICS_ITEMS = ["time", "page", "referrer", "place", "device"] as const;
const NOT_CONTROLLED = ["hosting", "feedback", "links"] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Privacy" });
  return {
    title: t("title"),
    description: t("lead"),
    alternates: pageAlternates(locale, "/privacy"),
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  await resolveLocale(params);
  const t = await getTranslations("Privacy");

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex max-w-2xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-title">{t("title")}</h1>
          <p className="text-lead">{t("lead")}</p>
          <p className="text-muted text-sm">{t("updated", { date: formatIsoDate(UPDATED_ON) })}</p>
        </header>

        <section className="flex flex-col gap-2">
          <h2 className="text-heading">{t("stored.title")}</h2>
          <p>{t("stored.text")}</p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-heading">{t("none.title")}</h2>
          <ul className="flex list-disc flex-col gap-1 pl-6">
            {NONE_ITEMS.map((item) => (
              <li key={item}>{t(`none.items.${item}`)}</li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-heading">{t("analytics.title")}</h2>
          <p>{t("analytics.intro")}</p>
          <ul className="flex list-disc flex-col gap-1 pl-6">
            {ANALYTICS_ITEMS.map((item) => (
              <li key={item}>{t(`analytics.items.${item}`)}</li>
            ))}
          </ul>
          <p>{t("analytics.visitor")}</p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-heading">{t("notControlled.title")}</h2>
          <ul className="flex flex-col gap-3">
            {NOT_CONTROLLED.map((item) => (
              <li key={item}>{t(`notControlled.${item}`)}</li>
            ))}
          </ul>
        </section>

        <p className="text-muted text-sm">{t("notice")}</p>
      </div>
    </Container>
  );
}
