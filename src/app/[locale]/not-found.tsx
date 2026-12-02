import { useTranslations } from "next-intl";
import { Container } from "@/components/Container";
import { buttonClassName } from "@/components/Button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <Container className="py-8 sm:py-12">
      <section className="flex flex-col items-start gap-5">
        <h1 className="text-title">{t("title")}</h1>
        <p className="text-lead">{t("text")}</p>
        <Link href="/" className={buttonClassName("primary")}>
          {t("backHome")}
        </Link>
      </section>
    </Container>
  );
}
