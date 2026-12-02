import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Container } from "./Container";
import { FeedbackLink } from "./FeedbackLink";

/**
 * The frame around every tool page: title, the tool itself, the disclaimer and the feedback
 * link. It lives here, not in the tools, so every present and future tool gets all of it and
 * none can forget the disclaimer.
 */
export async function ToolShell({
  toolId,
  title,
  description,
  rulesYear,
  about,
  children,
}: {
  toolId: string;
  title: string;
  description: string;
  rulesYear?: number | undefined;
  about?: ReactNode;
  children: ReactNode;
}) {
  const t = await getTranslations("Tool");

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-8">
        <header className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-title">{title}</h1>
          <p className="text-lead">{description}</p>
        </header>

        {children}

        {about}

        <aside
          aria-label={t("disclaimerLabel")}
          className="border-border flex max-w-2xl flex-col gap-2 border-t-2 border-dotted pt-4 text-sm"
        >
          <p className="text-muted">{t("disclaimer")}</p>
          <p>
            {t("feedbackPrompt")} <FeedbackLink tool={toolId} rulesYear={rulesYear} />
          </p>
        </aside>
      </div>
    </Container>
  );
}
