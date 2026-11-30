import { describe, expect, it } from "vitest";
import { dayOf } from "./dates";

describe("dayOf", () => {
  it("keeps the previous day until 7h", () => {
    expect(dayOf(new Date(2026, 10, 30, 0, 30))).toBe("2026-11-29");
    expect(dayOf(new Date(2026, 10, 30, 6, 59))).toBe("2026-11-29");
    expect(dayOf(new Date(2026, 10, 30, 7, 0))).toBe("2026-11-30");
    expect(dayOf(new Date(2026, 10, 30, 23, 59))).toBe("2026-11-30");
  });

  it("crosses month and year boundaries", () => {
    expect(dayOf(new Date(2027, 0, 1, 3, 0))).toBe("2026-12-31");
  });

  it("falls back to midnight when the start hour is 0", () => {
    expect(dayOf(new Date(2026, 10, 30, 0, 30), 0)).toBe("2026-11-30");
  });
});
