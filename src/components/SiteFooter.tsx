import { useTranslations } from "next-intl";
import { FeedbackLink } from "./FeedbackLink";

export function SiteFooter() {
  const t = useTranslations("Layout");
  return (
    <footer className="border-border mt-auto border-t">
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:justify-between">
        <p>{t("disclaimer")}</p>
        <FeedbackLink />
      </div>
    </footer>
  );
}
