import { describe, expect, it } from "vitest";
import {
  clearAllAppData,
  parseStoredProfile,
  readProfile,
  saveProfile,
  STORAGE_KEY,
  STORAGE_PREFIX,
  type StorageLike,
} from "./storage";
import type { FinancialProfile } from "./schema";

const profile: FinancialProfile = {
  schemaVersion: 1,
  employment: "employee",
  income: { amount: 500_000, basis: "gross" },
  city: "astana",
  familySize: 2,
  assumptions: { baseDeductionApplied: true },
  updatedAt: "2026-12-02T12:00:00.000Z",
};

/** In-memory Storage for tests, with switches to simulate a hostile browser. */
class FakeStorage implements StorageLike {
  readonly data = new Map<string, string>();
  throwOn: Partial<Record<"getItem" | "setItem" | "removeItem", Error>> = {};

  get length() {
    return this.data.size;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  getItem(key: string) {
    if (this.throwOn.getItem) throw this.throwOn.getItem;
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.throwOn.setItem) throw this.throwOn.setItem;
    this.data.set(key, value);
  }
  removeItem(key: string) {
    if (this.throwOn.removeItem) throw this.throwOn.removeItem;
    this.data.delete(key);
  }
}

describe("parseStoredProfile", () => {
  it("parses a valid stored profile", () => {
    expect(parseStoredProfile(JSON.stringify(profile))).toEqual({ ok: true, profile });
  });

  it.each<[string, string | null, string]>([
    ["nothing stored (null)", null, "empty"],
    ["an empty string", "", "empty"],
    ["only whitespace", "  \n", "empty"],
    ["invalid JSON", "{not json", "invalid_json"],
    ["a truncated value", '{"schemaVersion":1,"employ', "invalid_json"],
    ["a JSON array", "[]", "invalid_shape"],
    ["an empty object", "{}", "invalid_shape"],
    ["JSON null", "null", "invalid_shape"],
    ["a number", "42", "invalid_shape"],
    ["a field of the wrong type", JSON.stringify({ ...profile, familySize: "2" }), "invalid_shape"],
    ["an out-of-range value", JSON.stringify({ ...profile, familySize: 99 }), "invalid_shape"],
  ])("reports %s", (_name, raw, reason) => {
    expect(parseStoredProfile(raw)).toEqual({ ok: false, reason });
  });

  it("recognises data written by a newer version of the app and does not call it corrupt", () => {
    const future = JSON.stringify({ ...profile, schemaVersion: 2, somethingNew: true });
    expect(parseStoredProfile(future)).toEqual({ ok: false, reason: "newer_version" });
  });

  it("drops unknown fields from stored data", () => {
    const withExtra = JSON.stringify({ ...profile, secret: "x" });
    const result = parseStoredProfile(withExtra);
    expect(result.ok && "secret" in result.profile).toBe(false);
  });
});

describe("saveProfile / readProfile", () => {
  it("round-trips a profile through storage", () => {
    const storage = new FakeStorage();
    expect(saveProfile(profile, storage)).toEqual({ ok: true });
    expect(readProfile(storage)).toEqual({ ok: true, profile });
  });

  it("writes exactly one key, so 'clear my data' has one thing to find", () => {
    const storage = new FakeStorage();
    saveProfile(profile, storage);
    expect([...storage.data.keys()]).toEqual([STORAGE_KEY]);
  });

  it("reports empty storage", () => {
    expect(readProfile(new FakeStorage())).toEqual({ ok: false, reason: "empty" });
  });

  it("overwrites an earlier profile", () => {
    const storage = new FakeStorage();
    saveProfile(profile, storage);
    const updated = { ...profile, familySize: 5 };
    saveProfile(updated, storage);
    expect(readProfile(storage)).toEqual({ ok: true, profile: updated });
  });

  describe("when the browser refuses (private mode, blocked site data, full disk)", () => {
    it("save reports unavailable when there is no storage at all", () => {
      expect(saveProfile(profile, null)).toEqual({ ok: false, reason: "unavailable" });
    });

    it("read reports unavailable when there is no storage at all", () => {
      expect(readProfile(null)).toEqual({ ok: false, reason: "unavailable" });
    });

    it("save reports a storage error instead of throwing (quota exceeded)", () => {
      const storage = new FakeStorage();
      storage.throwOn.setItem = new DOMException("full", "QuotaExceededError");
      expect(saveProfile(profile, storage)).toEqual({ ok: false, reason: "storage_error" });
    });

    it("read reports unavailable instead of throwing (access denied)", () => {
      const storage = new FakeStorage();
      storage.throwOn.getItem = new DOMException("denied", "SecurityError");
      expect(readProfile(storage)).toEqual({ ok: false, reason: "unavailable" });
    });
  });
});

describe("clearAllAppData", () => {
  it("removes the profile and every other key of ours, and nothing else", () => {
    const storage = new FakeStorage();
    saveProfile(profile, storage);
    storage.setItem(`${STORAGE_PREFIX}visit`, "2026-12-02"); // a future key, e.g. a visit flag
    storage.setItem(`${STORAGE_PREFIX}other:v3`, "x");
    storage.setItem("someoneElse", "keep me");
    storage.setItem("plausible_ignore", "true");

    expect(clearAllAppData(storage)).toEqual({ ok: true, removed: 3 });
    expect([...storage.data.keys()].sort()).toEqual(["plausible_ignore", "someoneElse"]);
  });

  it("is fine on empty storage", () => {
    expect(clearAllAppData(new FakeStorage())).toEqual({ ok: true, removed: 0 });
  });

  it("reports unavailable without storage", () => {
    expect(clearAllAppData(null)).toEqual({ ok: false, reason: "unavailable" });
  });

  it("reports a storage error instead of throwing", () => {
    const storage = new FakeStorage();
    saveProfile(profile, storage);
    storage.throwOn.removeItem = new Error("blocked");
    expect(clearAllAppData(storage)).toEqual({ ok: false, reason: "storage_error" });
  });
});
