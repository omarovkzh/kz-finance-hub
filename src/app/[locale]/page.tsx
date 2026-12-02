import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/Container";
import { HomeHero } from "@/components/HomeHero";
import { resolveLocale } from "@/i18n/locale";
import { Link } from "@/i18n/navigation";
import { pageAlternates } from "@/lib/seo";
import { listModules } from "@/modules/registry";

const UPCOMING = ["mortgage", "savings", "cities", "ip"] as const;
const FACTS = ["law", "private", "language"] as const;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    description: t("description"),
    alternates: pageAlternates(locale, "/"),
    openGraph: {
      title: t("siteName"),
      description: t("description"),
      url: pageAlternates(locale, "/").canonical,
    },
  };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  await resolveLocale(params);
  const t = await getTranslations("Home");
  const tModules = await getTranslations("Modules");

  return (
    <>
      <Container className="py-8 sm:py-14">
        <HomeHero />
      </Container>

      <section className="bg-band text-band-foreground">
        <Container className="py-12 sm:py-16">
          <h2 className="text-title max-w-xl">{t("facts.title")}</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {FACTS.map((fact) => (
              <div key={fact}>
                <h3 className="text-highlight font-semibold">{t(`facts.${fact}.title`)}</h3>
                <p className="text-band-muted mt-1 max-w-xs">{t(`facts.${fact}.text`)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <Container className="py-12 sm:py-16">
        <h2 className="text-title">{t("tools.title")}</h2>
        <ul className="border-foreground mt-8 grid border-t-2 md:grid-cols-2 md:gap-x-12">
          {/* Ready tools come from the registry, so a new module appears here by itself. */}
          {listModules().map((tool) => (
            <li key={tool.id} className="border-border border-b-2 border-dotted">
              <Link
                href={`/tools/${tool.id}`}
                className="hover:bg-accent-soft flex items-baseline justify-between gap-4 py-4"
              >
                <span className="font-semibold">{tModules(`${tool.id}.title`)}</span>
                <span className="bg-highlight text-highlight-foreground rounded-full px-3 py-0.5 text-sm font-semibold">
                  {t("tools.ready")}
                </span>
              </Link>
            </li>
          ))}
          {UPCOMING.map((tool) => (
            <li
              key={tool}
              className="border-border flex items-baseline justify-between gap-4 border-b-2 border-dotted py-4"
            >
              <span className="font-semibold">{t(`tools.upcoming.${tool}`)}</span>
              <span className="text-muted text-sm">{t("tools.soon")}</span>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
