import { describe, expect, it } from "vitest";

// Toolchain smoke test (step 1). Delete once real engine tests exist.
describe("toolchain", () => {
  it("runs Vitest with TypeScript", () => {
    expect(1 + 1).toBe(2);
  });

  it("supports BigInt literals (needed for overflow-safe money math in step 6)", () => {
    expect(10n ** 3n).toBe(1000n);
  });
});
