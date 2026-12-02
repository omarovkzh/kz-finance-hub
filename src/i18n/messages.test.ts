import { describe, expect, it } from "vitest";
import { ACT_IDS } from "@/engine/rules/schema";
import { listRuleSets, RULE_IDS } from "@/engine";
import { GROUP_ORDER } from "@/lib/ruleView";
import { flattenMessages, placeholdersOf } from "./flattenMessages";
import kk from "./messages/kk.json";
import ru from "./messages/ru.json";
import { routing } from "./routing";

const flatten = flattenMessages;
const placeholders = placeholdersOf;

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
    // names, loanwords ("Фрилансер", "Ипотека"), and city names that are spelled the same in both languages.
    const allowedSame = new Set([
      "Metadata.siteName",
      "Profile.fields.employment.options.freelancer",
      "Home.tools.upcoming.mortgage", // "Ипотека" is the same loanword in Kazakh
      "Sources.page.value.percent", // "{number}%" has no words
      "Sources.page.value.tenge", // "{number} ₸" has no words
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

describe("messages the rules data points at", () => {
  it("explains every assumption of every rule set, in every language", () => {
    // The calculator looks up `Assumptions.<id>`; a missing text would show a raw key to users.
    for (const set of listRuleSets()) {
      for (const assumption of set.assumptions) {
        for (const locale of routing.locales) {
          const text = messagesByLocale[locale][`Assumptions.${assumption.id}`];
          expect(text?.trim(), `${set.id} ${assumption.id} (${locale})`).toBeTruthy();
        }
      }
    }
  });

  it("labels every rule and every rules-page group, in every language", () => {
    for (const id of RULE_IDS) {
      for (const locale of routing.locales) {
        expect(messagesByLocale[locale][`Rules.${id}`]?.trim(), `${id} (${locale})`).toBeTruthy();
      }
    }
    for (const group of GROUP_ORDER) {
      for (const locale of routing.locales) {
        expect(
          messagesByLocale[locale][`Sources.page.groups.${group}`]?.trim(),
          `${group} (${locale})`,
        ).toBeTruthy();
      }
    }
  });

  it("names every legal act in every language", () => {
    for (const act of ACT_IDS) {
      for (const locale of routing.locales) {
        expect(
          messagesByLocale[locale][`Sources.acts.${act}`]?.trim(),
          `${act} (${locale})`,
        ).toBeTruthy();
      }
    }
  });

  it("has a Kazakh article label that places the number before the word (Kazakh word order)", () => {
    expect(messagesByLocale.kk["Sources.articleLabel"]).toMatch(/\{article\}-бап/);
    expect(messagesByLocale.ru["Sources.articleLabel"]).toMatch(/ст\. \{article\}/);
  });
});
