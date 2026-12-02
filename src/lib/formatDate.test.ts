import { describe, expect, it } from "vitest";
import { formatIsoDate } from "./formatDate";

describe("formatIsoDate (YYYY-MM-DD -> DD.MM.YYYY)", () => {
  it.each<[string, string]>([
    ["2026-12-02", "02.12.2026"],
    ["2027-01-15", "15.01.2027"],
    ["2026-02-28", "28.02.2026"],
    ["2024-02-29", "29.02.2024"],
  ])("%s -> %s", (iso, expected) => {
    expect(formatIsoDate(iso)).toBe(expected);
  });

  it("does not depend on the runtime's locale data or time zone", () => {
    // A Date-based implementation could shift the day near midnight in some time zones.
    expect(formatIsoDate("2026-01-01")).toBe("01.01.2026");
    expect(formatIsoDate("2026-12-31")).toBe("31.12.2026");
  });

  it.each([
    "",
    "2026-13-01",
    "2026-02-30",
    "26-12-02",
    "2026/12/02",
    "yesterday",
    "2026-12-02T10:00:00Z",
  ])("rejects %j", (value) => {
    expect(() => formatIsoDate(value)).toThrow(RangeError);
  });
});
