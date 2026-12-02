import { describe, expect, it } from "vitest";
import { INDEXING_ALLOWED, responseHeaders, SECURITY_HEADERS } from "./headers";

const byKey = (list: ReadonlyArray<{ key: string; value: string }>) =>
  Object.fromEntries(list.map((h) => [h.key, h.value]));

describe("SECURITY_HEADERS", () => {
  const headers = byKey(SECURITY_HEADERS);

  it("stops browsers from guessing content types", () => {
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
  });

  it("never lets another site frame the app (clickjacking)", () => {
    expect(headers["X-Frame-Options"]).toBe("DENY");
  });

  it("limits what the Referer header reveals: only the origin, and nothing on downgrade", () => {
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("switches off browser features the app never uses", () => {
    const policy = headers["Permissions-Policy"] ?? "";
    for (const feature of ["camera", "microphone", "geolocation", "browsing-topics"]) {
      expect(policy, feature).toContain(`${feature}=()`);
    }
  });

  it("has no duplicate header names", () => {
    const names = SECURITY_HEADERS.map((h) => h.key);
    expect(new Set(names).size).toBe(names.length);
  });

  it("uses valid header names and single-line values", () => {
    for (const { key, value } of SECURITY_HEADERS) {
      expect(key).toMatch(/^[A-Za-z][A-Za-z0-9-]*$/);
      expect(value).not.toMatch(/[\r\n]/);
      expect(value.trim()).not.toBe("");
    }
  });
});

describe("responseHeaders", () => {
  it("includes every security header", () => {
    expect(responseHeaders(true)).toEqual(expect.arrayContaining([...SECURITY_HEADERS]));
  });

  it("adds X-Robots-Tag: noindex while indexing is not allowed", () => {
    expect(byKey(responseHeaders(false))["X-Robots-Tag"]).toBe("noindex");
  });

  it("adds no robots header once indexing is allowed", () => {
    expect(byKey(responseHeaders(true))).not.toHaveProperty("X-Robots-Tag");
  });
});

describe("INDEXING_ALLOWED (the launch switch)", () => {
  // Flip this deliberately in step 17 (SEO) together with robots.txt and the sitemap, after the
  // privacy notice (step 18) exists. If you change it, update this test in the same commit.
  it("is off until the SEO and privacy-notice steps are done", () => {
    expect(INDEXING_ALLOWED).toBe(false);
  });
});
