import { describe, expect, it } from "vitest";
import { absoluteUrl, localizedPath, pageAlternates, resolveSiteUrl } from "./seo";

describe("resolveSiteUrl", () => {
  it("falls back to the production address when nothing is configured", () => {
    expect(resolveSiteUrl(undefined)).toBe("https://kz-finance-hub.vercel.app");
    expect(resolveSiteUrl("")).toBe("https://kz-finance-hub.vercel.app");
  });

  it("uses a configured https address and drops a trailing slash", () => {
    expect(resolveSiteUrl("https://example.kz/")).toBe("https://example.kz");
  });

  it("ignores values that are not a plain https origin (a typo must not break every canonical)", () => {
    for (const bad of [
      "http://example.kz",
      "example.kz",
      "https://example.kz/path",
      "javascript:1",
    ]) {
      expect(resolveSiteUrl(bad), bad).toBe("https://kz-finance-hub.vercel.app");
    }
  });
});

describe("localizedPath", () => {
  it("puts the locale first and treats the home page as the bare locale", () => {
    expect(localizedPath("ru", "/")).toBe("/ru");
    expect(localizedPath("kk", "/sources")).toBe("/kk/sources");
    expect(localizedPath("ru", "/tools/salary")).toBe("/ru/tools/salary");
  });
});

describe("absoluteUrl", () => {
  it("joins the site address and the localized path", () => {
    expect(absoluteUrl("kk", "/sources")).toBe("https://kz-finance-hub.vercel.app/kk/sources");
  });
});

describe("pageAlternates", () => {
  const alternates = pageAlternates("kk", "/tools/salary");

  it("points the canonical URL at the page's own language", () => {
    expect(alternates.canonical).toBe("https://kz-finance-hub.vercel.app/kk/tools/salary");
  });

  it("lists every language plus x-default (the default language) for hreflang", () => {
    expect(alternates.languages).toEqual({
      ru: "https://kz-finance-hub.vercel.app/ru/tools/salary",
      kk: "https://kz-finance-hub.vercel.app/kk/tools/salary",
      "x-default": "https://kz-finance-hub.vercel.app/ru/tools/salary",
    });
  });
});
