import { describe, expect, it } from "vitest";
import { getRuleSet } from "@/engine";
import { flattenMessages, placeholdersOf } from "@/i18n/flattenMessages";
import { routing } from "@/i18n/routing";
import { PROFILE_FIELD_PATHS } from "@/profile/fields";
import { EMPLOYMENT_TYPES } from "@/profile/schema";
import { getModule, listModules } from "./registry";

const modules = listModules();

describe("module registry", () => {
  it("has at least one module", () => {
    expect(modules.length).toBeGreaterThan(0);
  });

  it("has unique ids", () => {
    const ids = modules.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("finds a module by id and returns undefined for an unknown id", () => {
    const [first] = modules;
    expect(getModule(first?.id ?? "")).toBe(first);
    expect(getModule("does-not-exist")).toBeUndefined();
    expect(getModule("")).toBeUndefined();
    // Inherited object properties must not count as modules.
    expect(getModule("constructor")).toBeUndefined();
    expect(getModule("__proto__")).toBeUndefined();
  });
});

describe.each(modules.map((m) => [m.id, m] as const))("module %s", (_id, tool) => {
  it("has a URL-safe id (it becomes /tools/<id>)", () => {
    expect(tool.id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it("requires only profile fields that exist", () => {
    for (const field of tool.requiredProfileFields) {
      expect(PROFILE_FIELD_PATHS as readonly string[], field).toContain(field);
    }
  });

  it("supports at least one employment type, all of them real", () => {
    expect(tool.supportedEmployment.length).toBeGreaterThan(0);
    for (const type of tool.supportedEmployment) expect(EMPLOYMENT_TYPES).toContain(type);
  });

  it("when it declares a rules year, verified rules exist for that year", () => {
    if (tool.rulesYear !== undefined) expect(getRuleSet(tool.rulesYear)).toBeDefined();
  });

  it("has messages for every routed locale with the same keys and placeholders", () => {
    const flat = Object.fromEntries(
      routing.locales.map((locale) => [locale, flattenMessages(tool.messages[locale])]),
    );
    const [reference, ...others] = routing.locales;
    if (reference === undefined) throw new Error("no locales");
    for (const locale of others) {
      expect(Object.keys(flat[locale] ?? {}).sort(), locale).toEqual(
        Object.keys(flat[reference] ?? {}).sort(),
      );
      for (const [key, text] of Object.entries(flat[reference] ?? {})) {
        expect(placeholdersOf(flat[locale]?.[key] ?? ""), `${locale} ${key}`).toEqual(
          placeholdersOf(text),
        );
      }
    }
  });

  it("has a non-empty title and description in every locale", () => {
    for (const locale of routing.locales) {
      const messages = tool.messages[locale] as { title: string; description: string };
      expect(messages.title.trim(), `${locale} title`).not.toBe("");
      expect(messages.description.trim(), `${locale} description`).not.toBe("");
    }
  });
});
