import { describe, expect, it } from "vitest";
import { INDEXING_ALLOWED } from "@/lib/headers";
import { MODULES } from "@/modules/registry";
import robots from "./robots";
import sitemap from "./sitemap";

describe("sitemap", () => {
  const urls = sitemap().map((entry) => entry.url);

  it("lists the home page, sources and every tool in both languages", () => {
    const paths = ["", "/sources", ...MODULES.map((tool) => `/tools/${tool.id}`)];
    for (const locale of ["ru", "kk"]) {
      for (const path of paths) {
        expect(urls, `${locale}${path}`).toContain(
          `https://kz-finance-hub.vercel.app/${locale}${path}`,
        );
      }
    }
  });

  it("leaves out the profile form, which is marked noindex", () => {
    expect(urls.some((url) => url.includes("/profile"))).toBe(false);
  });

  it("has no duplicate URLs", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});

describe("robots", () => {
  it("follows the launch switch: closed means disallow everything, open means a sitemap", () => {
    const result = robots();
    const rule = Array.isArray(result.rules) ? result.rules[0] : result.rules;
    if (INDEXING_ALLOWED) {
      expect(rule?.allow).toBe("/");
      expect(result.sitemap).toMatch(/\/sitemap\.xml$/);
    } else {
      expect(rule?.disallow).toBe("/");
      expect(result.sitemap).toBeUndefined();
    }
  });
});
