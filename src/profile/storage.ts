import { FinancialProfileSchema, PROFILE_SCHEMA_VERSION, type FinancialProfile } from "./schema";

/**
 * Persistence of the profile in the browser's localStorage, and nowhere else.
 *
 * Rules this file enforces (CLAUDE.md, privacy principles):
 * - Every storage call is wrapped, because localStorage can throw (private mode, blocked site
 *   data, full disk) or be missing. The app must still work without it.
 * - Everything we store starts with STORAGE_PREFIX, so "clear my data" can remove all of it, even
 *   keys added by future features.
 * - Only fields in the schema are written. Unknown fields are dropped on write and on read.
 *
 * All functions take the storage as an argument so tests can pass a fake one.
 */

export const STORAGE_PREFIX = "kzfh:";
export const STORAGE_KEY = `${STORAGE_PREFIX}profile:v${PROFILE_SCHEMA_VERSION}`;

/** The part of the Storage interface we use. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ParseFailure = "empty" | "invalid_json" | "invalid_shape" | "newer_version";
export type ReadFailure = ParseFailure | "unavailable";

export type ParseResult =
  | { readonly ok: true; readonly profile: FinancialProfile }
  | { readonly ok: false; readonly reason: ParseFailure };

export type ReadResult =
  | { readonly ok: true; readonly profile: FinancialProfile }
  | { readonly ok: false; readonly reason: ReadFailure };

export type SaveResult =
  { readonly ok: true } | { readonly ok: false; readonly reason: "unavailable" | "storage_error" };

export type ClearResult =
  | { readonly ok: true; readonly removed: number }
  | { readonly ok: false; readonly reason: "unavailable" | "storage_error" };

/**
 * Turns stored text into a profile, or says why it cannot. Never throws.
 *
 * A higher schemaVersion means the data was written by a NEWER version of the app (user opened
 * an old deployment). That is reported separately and must not be treated as corruption, so the
 * UI can avoid silently destroying data it merely does not understand yet.
 *
 * Migrations from older versions would go here; only version 1 exists so far.
 */
export function parseStoredProfile(raw: string | null): ParseResult {
  if (raw === null || raw.trim() === "") return { ok: false, reason: "empty" };

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "invalid_json" };
  }

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, reason: "invalid_shape" };
  }

  const version = (value as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version === "number" && version > PROFILE_SCHEMA_VERSION) {
    return { ok: false, reason: "newer_version" };
  }

  const parsed = FinancialProfileSchema.safeParse(value);
  return parsed.success
    ? { ok: true, profile: parsed.data }
    : { ok: false, reason: "invalid_shape" };
}

/** Reads and validates the saved profile. Never throws. */
export function readProfile(storage: StorageLike | null): ReadResult {
  if (storage === null) return { ok: false, reason: "unavailable" };
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  return parseStoredProfile(raw);
}

/** Saves the profile. Only schema fields are written. Never throws for storage problems. */
export function saveProfile(profile: FinancialProfile, storage: StorageLike | null): SaveResult {
  if (storage === null) return { ok: false, reason: "unavailable" };
  // parse() also strips any field that is not in the schema (defence against casts).
  const clean = FinancialProfileSchema.parse(profile);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return { ok: true };
  } catch {
    return { ok: false, reason: "storage_error" };
  }
}

/**
 * "Clear my data": removes the profile and every other key we own (prefix `kzfh:`), and
 * nothing that belongs to anyone else.
 */
export function clearAllAppData(storage: StorageLike | null): ClearResult {
  if (storage === null) return { ok: false, reason: "unavailable" };
  try {
    // Collect first: removing while iterating by index would skip keys.
    const ours: string[] = [];
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key !== null && key.startsWith(STORAGE_PREFIX)) ours.push(key);
    }
    for (const key of ours) storage.removeItem(key);
    return { ok: true, removed: ours.length };
  } catch {
    return { ok: false, reason: "storage_error" };
  }
}

/** The browser's localStorage, or null when unavailable (server, or access denied). */
export function getBrowserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
