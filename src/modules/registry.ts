import { salary } from "./salary";

/**
 * The ONE list of tools. To add a tool, import its module and add it here.
 * The tools page, the header links, the static params, the message merge and the message types
 * are all derived from this array.
 */
export const MODULES = [salary] as const;

export type AnyModule = (typeof MODULES)[number];
export type ModuleId = AnyModule["id"];

/**
 * The shape of the merged `Modules` messages, derived from the registry. Used by
 * types/next-intl.d.ts so `useTranslations("Modules.salary")` is type-checked without anyone
 * maintaining a second list.
 */
export type ModuleMessages = { [M in AnyModule as M["id"]]: M["messages"]["ru"] };

export function listModules(): readonly AnyModule[] {
  return MODULES;
}

/** Array lookup, not object indexing: "constructor" or "__proto__" can never match. */
export function getModule(id: string): AnyModule | undefined {
  return MODULES.find((tool) => tool.id === id);
}
