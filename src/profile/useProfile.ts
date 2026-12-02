"use client";

import { useSyncExternalStore } from "react";
import type { FinancialProfile } from "./schema";
import {
  clearAllAppData,
  getBrowserStorage,
  parseStoredProfile,
  saveProfile,
  STORAGE_KEY,
  type ClearResult,
  type SaveResult,
} from "./storage";

/**
 * The profile as React sees it: a small external store backed by localStorage.
 *
 * Why a store + hook instead of a context provider: the data is global and lives outside React,
 * so there is no provider tree to wire up, any component can read it, and `useSyncExternalStore`
 * gives us a separate server snapshot ("loading"). That is what keeps server-rendered HTML and
 * the first client render identical, so there is no hydration mismatch.
 *
 * Other tabs are covered too: the browser fires a `storage` event when another tab changes the
 * profile, and we re-read.
 */

export type ProfileState =
  | { readonly status: "loading" } // server render and first client render
  | { readonly status: "empty" } // nothing saved yet
  | { readonly status: "ready"; readonly profile: FinancialProfile }
  | {
      readonly status: "unreadable"; // something is saved but we cannot use it
      readonly reason: "invalid_json" | "invalid_shape" | "newer_version";
    }
  | { readonly status: "unavailable" }; // the browser denies localStorage

const LOADING: ProfileState = { status: "loading" };
const EMPTY: ProfileState = { status: "empty" };
const UNAVAILABLE: ProfileState = { status: "unavailable" };

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// getSnapshot must return the SAME object while nothing changed, or React re-renders forever.
// So we cache the state per raw stored string.
let cachedRaw: string | null | undefined;
let cachedState: ProfileState = LOADING;

function getSnapshot(): ProfileState {
  const storage = getBrowserStorage();
  if (storage === null) return UNAVAILABLE;

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return UNAVAILABLE;
  }

  if (raw === cachedRaw && cachedState !== LOADING) return cachedState;

  cachedRaw = raw;
  const parsed = parseStoredProfile(raw);
  if (parsed.ok) cachedState = { status: "ready", profile: parsed.profile };
  else if (parsed.reason === "empty") cachedState = EMPTY;
  else cachedState = { status: "unreadable", reason: parsed.reason };
  return cachedState;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useProfile(): ProfileState {
  return useSyncExternalStore(subscribe, getSnapshot, () => LOADING);
}

/** Saves the profile in this browser and updates every component that reads it. */
export function saveProfileInBrowser(profile: FinancialProfile): SaveResult {
  const result = saveProfile(profile, getBrowserStorage());
  notify();
  return result;
}

/** "Clear my data": removes everything we stored in this browser. */
export function clearDataInBrowser(): ClearResult {
  const result = clearAllAppData(getBrowserStorage());
  notify();
  return result;
}
