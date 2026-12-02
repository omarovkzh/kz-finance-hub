import type { MetadataRoute } from "next";
import { INDEXING_ALLOWED } from "@/lib/headers";
import { SITE_URL } from "@/lib/seo";

/**
 * Follows the same launch switch as the X-Robots-Tag header, so the two can never disagree:
 * while indexing is off, robots.txt disallows everything and advertises no sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  if (!INDEXING_ALLOWED) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
