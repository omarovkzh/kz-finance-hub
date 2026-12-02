import { getLocale, getTranslations } from "next-intl/server";
import { buildFeedbackHref } from "@/lib/feedback";
import { FEEDBACK_EMAIL, FEEDBACK_FALLBACK_URL } from "@/lib/site";

/**
 * "Report an error / suggest an idea". Carries only the tool id, language and rules year,
 * never profile data or calculation inputs (see lib/feedback.ts).
 */
export async function FeedbackLink({
  tool,
  rulesYear,
  className = "",
}: {
  tool?: string;
  rulesYear?: number;
  className?: string;
}) {
  const t = await getTranslations("Feedback");
  const language = await getLocale();

  const href = buildFeedbackHref({
    email: FEEDBACK_EMAIL,
    fallbackUrl: FEEDBACK_FALLBACK_URL,
    subject: t("subject"),
    intro: t("intro"),
    labels: {
      tool: t("contextTool"),
      language: t("contextLanguage"),
      rulesYear: t("contextRulesYear"),
    },
    context: {
      language,
      ...(tool !== undefined && { tool }),
      ...(rulesYear !== undefined && { rulesYear }),
    },
  });

  return (
    <a href={href} className={`link ${className}`.trim()}>
      {t("link")}
    </a>
  );
}
