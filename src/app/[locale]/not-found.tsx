import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <section className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-lg opacity-80">{t("text")}</p>
      <Link href="/" className="underline">
        {t("backHome")}
      </Link>
    </section>
  );
}
