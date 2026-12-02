import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Decision: Cache Components / Partial Prefetching (enabled by the create-next-app template)
// are switched off. Every page here is prerendered via generateStaticParams, so they add
// moving parts (Suspense rules, next-intl interplay) without a benefit. Revisit later.
const nextConfig: NextConfig = {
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
