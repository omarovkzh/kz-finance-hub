import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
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
  children,
}: {
  toolId: string;
  title: string;
  description: string;
  rulesYear?: number | undefined;
  children: ReactNode;
}) {
  const t = await getTranslations("Tool");

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="text-lg opacity-80">{description}</p>
      </header>

      {children}

      <aside
        aria-label={t("disclaimerLabel")}
        className="flex flex-col gap-2 border-t border-current/15 pt-4 text-sm"
      >
        <p className="opacity-80">{t("disclaimer")}</p>
        <p>
          {t("feedbackPrompt")} <FeedbackLink tool={toolId} rulesYear={rulesYear} />
        </p>
      </aside>
    </div>
  );
}
