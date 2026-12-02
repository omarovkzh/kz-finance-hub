import { describe, expect, it } from "vitest";
import { stripUrlDetails, sanitizeAnalyticsEvent } from "./analytics";

describe("stripUrlDetails", () => {
  it.each([
    [
      "https://kz-finance-hub.vercel.app/ru/tools/salary",
      "https://kz-finance-hub.vercel.app/ru/tools/salary",
    ],
    [
      "https://kz-finance-hub.vercel.app/ru/tools/salary?amount=500000",
      "https://kz-finance-hub.vercel.app/ru/tools/salary",
    ],
    [
      "https://kz-finance-hub.vercel.app/ru?a=1&b=2#section",
      "https://kz-finance-hub.vercel.app/ru",
    ],
    [
      "https://kz-finance-hub.vercel.app/kk/sources#z363",
      "https://kz-finance-hub.vercel.app/kk/sources",
    ],
    ["https://user:pass@kz-finance-hub.vercel.app/ru?x=1", "https://kz-finance-hub.vercel.app/ru"],
  ])("%s -> %s", (input, expected) => {
    expect(stripUrlDetails(input)).toBe(expected);
  });

  it("works for relative paths too", () => {
    expect(stripUrlDetails("/ru/tools/salary?amount=500000#x")).toBe("/ru/tools/salary");
  });

  it("never lets a query string through, even for odd input", () => {
    for (const input of ["/ru?", "/ru??a=1", "https://x.kz/?a=1", "not a url?secret=1#h"]) {
      expect(stripUrlDetails(input), input).not.toMatch(/[?#]/);
    }
  });
});

describe("sanitizeAnalyticsEvent", () => {
  it("keeps the event type and cleans the url", () => {
    expect(sanitizeAnalyticsEvent({ type: "pageview", url: "https://x.kz/ru?income=1" })).toEqual({
      type: "pageview",
      url: "https://x.kz/ru",
    });
  });
});
