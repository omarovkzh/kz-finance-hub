/** Public site facts that are not translated. */

export const SITE_NAME = "KZ Finance Hub";

/** Where feedback goes until a dedicated address is configured. Issues here are public. */
export const FEEDBACK_FALLBACK_URL = "https://github.com/omarovkzh/kz-finance-hub/issues/new";

/**
 * Feedback address from the environment. It is public by design (it appears in a mailto link),
 * so use a dedicated project address, not a personal one. Unset in development.
 */
export const FEEDBACK_EMAIL: string | undefined = process.env["NEXT_PUBLIC_FEEDBACK_EMAIL"];
