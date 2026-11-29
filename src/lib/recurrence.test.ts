import { describe, expect, it } from "vitest";
import { describeRecurrence, nextOccurrences, occursOn, type Recurrence } from "./recurrence";

const rec = (rule: Recurrence["rule"], start = "2026-11-02", end: string | null = null): Recurrence => ({
  rule,
  start,
  end,
});

describe("occursOn", () => {
  it("never occurs before start or after end", () => {
    const r = rec({ freq: "daily", interval: 1 }, "2026-11-10", "2026-11-12");
    expect(occursOn(r, "2026-11-09")).toBe(false);
    expect(occursOn(r, "2026-11-10")).toBe(true);
    expect(occursOn(r, "2026-11-12")).toBe(true);
    expect(occursOn(r, "2026-11-13")).toBe(false);
  });

  it("handles every N days", () => {
    const r = rec({ freq: "daily", interval: 3 });
    expect(nextOccurrences(r, "2026-11-02", 4)).toEqual(["2026-11-02", "2026-11-05", "2026-11-08", "2026-11-11"]);
  });

  it("handles weekly on chosen weekdays every 2 weeks", () => {
    // 2026-11-02 is a Monday.
    const r = rec({ freq: "weekly", interval: 2, weekdays: [1, 3] });
    expect(nextOccurrences(r, "2026-11-02", 4)).toEqual(["2026-11-02", "2026-11-04", "2026-11-16", "2026-11-18"]);
  });

  it("clamps monthly day 31 to the last day of shorter months", () => {
    const r = rec({ freq: "monthly", interval: 1, by: "monthday", monthday: 31 }, "2026-01-01");
    expect(nextOccurrences(r, "2026-01-01", 3)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
  });

  it("handles the nth and last weekday of the month", () => {
    const second = rec({ freq: "monthly", interval: 1, by: "weekday", nth: 2, weekday: 2 }, "2026-11-01");
    expect(nextOccurrences(second, "2026-11-01", 2)).toEqual(["2026-11-10", "2026-12-08"]);
    const last = rec({ freq: "monthly", interval: 1, by: "weekday", nth: -1, weekday: 5 }, "2026-11-01");
    expect(nextOccurrences(last, "2026-11-01", 2)).toEqual(["2026-11-27", "2026-12-25"]);
  });

  it("repeats a custom on/off pattern from the start date", () => {
    const r = rec({ freq: "pattern", sequence: [true, true, false] });
    expect(nextOccurrences(r, "2026-11-02", 4)).toEqual(["2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06"]);
  });
});

describe("describeRecurrence", () => {
  it("produces readable French labels", () => {
    expect(describeRecurrence(rec({ freq: "daily", interval: 1 }))).toBe("Tous les jours");
    expect(describeRecurrence(rec({ freq: "weekly", interval: 1, weekdays: [1, 2, 3, 4, 5] }))).toBe(
      "Chaque semaine, en semaine",
    );
    expect(describeRecurrence(rec({ freq: "monthly", interval: 1, by: "monthday", monthday: 1 }))).toBe(
      "Chaque mois, le 1er",
    );
  });
});
