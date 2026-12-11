import { describe, expect, it } from "vitest";
import { dayOf, dayStartLabel } from "./dates";

describe("dayOf", () => {
  it("starts the day at midnight by default", () => {
    expect(dayOf(new Date(2026, 10, 30, 0, 0))).toBe("2026-11-30");
    expect(dayOf(new Date(2026, 10, 29, 23, 59))).toBe("2026-11-29");
  });

  it("keeps a night owl on the previous day until the start hour", () => {
    expect(dayOf(new Date(2026, 10, 30, 6, 59), 7)).toBe("2026-11-29");
    expect(dayOf(new Date(2026, 10, 30, 7, 0), 7)).toBe("2026-11-30");
    expect(dayOf(new Date(2027, 0, 1, 3, 0), 4)).toBe("2026-12-31");
  });
});

describe("dayStartLabel", () => {
  it("reads naturally", () => {
    expect(dayStartLabel(0)).toBe("Minuit");
    expect(dayStartLabel(7)).toBe("7h");
  });
});
