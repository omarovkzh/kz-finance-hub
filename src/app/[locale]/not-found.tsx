import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <section className="flex flex-col items-start gap-4">
      <h1 className="text-title">{t("title")}</h1>
      <p className="text-lead">{t("text")}</p>
      <Link href="/" className="link">
        {t("backHome")}
      </Link>
    </section>
  );
}
