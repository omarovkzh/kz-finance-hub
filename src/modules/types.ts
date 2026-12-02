import type { ComponentType } from "react";
import type { AppLocale } from "@/i18n/routing";
import type { ProfileFieldPath } from "@/profile/fields";
import type { EmploymentType } from "@/profile/schema";

/**
 * The contract every tool (salary, later mortgage, savings goal, ...) fulfils.
 *
 * Adding a tool = one new folder under src/modules/ that exports a ToolModule, plus one line in
 * registry.ts. Nothing else changes: not other modules, not the shared message files.
 *
 * Isolation rules (enforced by ESLint and by modules/architecture.test.ts): a module may use the
 * engine, the profile, shared components, i18n and lib, but never another module, the registry
 * or the app routes.
 */

/** Every module's messages must have at least these two keys (used for the page title/SEO). */
export interface ModuleMessageBase {
  readonly title: string;
  readonly description: string;
}

export interface ToolModule<
  Id extends string = string,
  Messages extends ModuleMessageBase = ModuleMessageBase,
> {
  /** URL-safe id: the tool lives at /<locale>/tools/<id>. */
  readonly id: Id;
  /** Profile fields the tool reads. If any is missing the page asks the user to fill them in. */
  readonly requiredProfileFields: readonly ProfileFieldPath[];
  /** Employment types the tool can calculate for. Others see an explanation instead. */
  readonly supportedEmployment: readonly EmploymentType[];
  /** The year of the rules the tool uses; shown in feedback links and the sources page. */
  readonly rulesYear?: number;
  /**
   * The tool's own messages, one object per locale. Typing both locales as the same `Messages`
   * type means a missing Kazakh key is a compile error. They are mounted under
   * `Modules.<id>` by i18n/request.ts, so a module never edits the shared message files.
   */
  readonly messages: Readonly<Record<AppLocale, Messages>>;
  /**
   * The tool itself. A client component; it reads the profile through `useGatedProfile()`
   * (profile/ProfileGate), which is only ever called after the gate has checked the requirements.
   */
  readonly Component: ComponentType;
  /**
   * Optional plain-text explanation ("how it is calculated"). A server component without props,
   * shown on the tool page outside the profile gate, so it is always in the page's HTML.
   */
  readonly About?: ComponentType;
}
