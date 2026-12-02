import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "./Container";
import { FeedbackLink } from "./FeedbackLink";

export function SiteFooter() {
  const t = useTranslations("Layout");
  return (
    <footer className="border-border mt-auto border-t-2 border-dotted">
      <Container className="text-muted flex flex-col gap-2 py-6 text-sm sm:flex-row sm:justify-between">
        <p>{t("disclaimer")}</p>
        <nav
          aria-label={t("footerNavigation")}
          className="flex flex-col gap-2 sm:flex-row sm:gap-6"
        >
          <Link href="/sources" className="link">
            {t("sourcesLink")}
          </Link>
          <Link href="/privacy" className="link">
            {t("privacyLink")}
          </Link>
          <FeedbackLink />
        </nav>
      </Container>
    </footer>
  );
}
