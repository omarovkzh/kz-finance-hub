import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "./Container";
import { FeedbackLink } from "./FeedbackLink";

// Footer links are small text; this gives each a 44 px tall tap area for thumbs.
const TARGET = "inline-flex min-h-11 items-center";

export function SiteFooter() {
  const t = useTranslations("Layout");
  return (
    <footer className="border-border mt-auto border-t-2 border-dotted">
      <Container className="text-muted flex flex-col gap-2 py-6 text-sm sm:flex-row sm:justify-between">
        <p>{t("disclaimer")}</p>
        <nav aria-label={t("footerNavigation")} className="flex flex-col sm:flex-row sm:gap-6">
          <Link href="/sources" className={`link ${TARGET}`}>
            {t("sourcesLink")}
          </Link>
          <Link href="/privacy" className={`link ${TARGET}`}>
            {t("privacyLink")}
          </Link>
          <FeedbackLink className={TARGET} />
        </nav>
      </Container>
    </footer>
  );
}
