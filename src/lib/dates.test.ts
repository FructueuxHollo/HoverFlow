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

  it("moves an early bird to the next day the evening before", () => {
    expect(dayOf(new Date(2026, 10, 29, 20, 59), 21)).toBe("2026-11-29");
    expect(dayOf(new Date(2026, 10, 29, 21, 0), 21)).toBe("2026-11-30");
    expect(dayOf(new Date(2026, 11, 31, 22, 0), 21)).toBe("2027-01-01");
  });
});

describe("dayStartLabel", () => {
  it("reads naturally", () => {
    expect(dayStartLabel(0)).toBe("Minuit");
    expect(dayStartLabel(7)).toBe("7h");
    expect(dayStartLabel(21)).toBe("21h la veille");
  });
});
