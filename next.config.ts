import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { responseHeaders } from "./src/lib/headers";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Decision: Cache Components / Partial Prefetching (enabled by the create-next-app template)
// are switched off. Every page here is prerendered via generateStaticParams, so they add
// moving parts (Suspense rules, next-intl interplay) without a benefit. Revisit later.
const nextConfig: NextConfig = {
  // Security headers and the temporary noindex switch live in src/lib/headers.ts (unit-tested).
  async headers() {
    return [{ source: "/:path*", headers: responseHeaders() }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
