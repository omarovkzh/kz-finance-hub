import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Container } from "@/components/Container";
import { resolveLocale } from "@/i18n/locale";
import { pageAlternates } from "@/lib/seo";
import { ProfileForm } from "@/profile/ProfileForm";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/profile">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: "Profile" });
  // A personal form with nothing to read: keep it out of search results.
  return {
    title: t("title"),
    robots: { index: false },
    alternates: pageAlternates(locale, "/profile"),
  };
}

export default async function ProfilePage({ params }: PageProps<"/[locale]/profile">) {
  await resolveLocale(params);
  const t = await getTranslations("Profile");

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex max-w-xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-title">{t("title")}</h1>
          <p className="text-lead">{t("lead")}</p>
        </header>
        <ProfileForm />
      </div>
    </Container>
  );
}
