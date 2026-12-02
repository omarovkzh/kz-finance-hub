import { useTranslations } from "next-intl";
import { Container } from "./Container";
import { FeedbackLink } from "./FeedbackLink";

export function SiteFooter() {
  const t = useTranslations("Layout");
  return (
    <footer className="border-border mt-auto border-t-2 border-dotted">
      <Container className="text-muted flex flex-col gap-2 py-6 text-sm sm:flex-row sm:justify-between">
        <p>{t("disclaimer")}</p>
        <FeedbackLink />
      </Container>
    </footer>
  );
}
