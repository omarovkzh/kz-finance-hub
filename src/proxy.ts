import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Next 16 renamed `middleware` to `proxy`. It redirects "/" and unprefixed paths to a locale.
export default createMiddleware(routing);

export const config = {
  // Skip API routes, Next internals and files with an extension (favicon.ico, images, ...).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
