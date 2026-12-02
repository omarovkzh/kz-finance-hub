import { describe, expect, it } from "vitest";
import kk from "./messages/kk.json";
import ru from "./messages/ru.json";
import { routing } from "./routing";

type Tree = { [key: string]: string | Tree };

/** "Layout.skipToContent" style paths for every string in a nested messages object. */
function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    if (typeof value === "string") result[path] = value;
    else Object.assign(result, flatten(value, path));
  }
  return result;
}

/** ICU placeholders such as {rate} used inside a message, sorted. */
const placeholders = (message: string) =>
  [...message.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1] ?? "").sort();

const messagesByLocale = { ru: flatten(ru), kk: flatten(kk) } as const;

describe("message files", () => {
  it("has a message file for every routed locale", () => {
    expect(Object.keys(messagesByLocale).sort()).toEqual([...routing.locales].sort());
  });

  it("Russian and Kazakh define exactly the same keys (a missing translation fails the build)", () => {
    expect(Object.keys(messagesByLocale.kk).sort()).toEqual(
      Object.keys(messagesByLocale.ru).sort(),
    );
  });

  it("has no empty messages", () => {
    for (const [locale, messages] of Object.entries(messagesByLocale)) {
      for (const [key, value] of Object.entries(messages)) {
        expect(value.trim(), `${locale}: ${key}`).not.toBe("");
      }
    }
  });

  it("uses the same placeholders in both languages", () => {
    for (const [key, ruMessage] of Object.entries(messagesByLocale.ru)) {
      const kkMessage = messagesByLocale.kk[key] ?? "";
      expect(placeholders(kkMessage), key).toEqual(placeholders(ruMessage));
    }
  });

  it("does not leave Kazakh text identical to Russian except for the brand name", () => {
    // Catches a copy-paste of the Russian string into the Kazakh file. Allowed to match: brand
    // names, a loanword ("Фрилансер"), and city names that are spelled the same in both languages.
    const allowedSame = new Set([
      "Metadata.siteName",
      "Home.title",
      "Profile.fields.employment.options.freelancer",
    ]);
    for (const [key, ruMessage] of Object.entries(messagesByLocale.ru)) {
      if (allowedSame.has(key) || key.startsWith("Profile.cities.")) continue;
      expect(messagesByLocale.kk[key], key).not.toBe(ruMessage);
    }
  });

  it("Kazakh messages use Kazakh-specific letters somewhere (guards against a Russian-only file)", () => {
    const all = Object.values(messagesByLocale.kk).join(" ");
    expect(all).toMatch(/[әғқңөұүһі]/i);
  });
});
