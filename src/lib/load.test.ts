import { describe, expect, it } from "vitest";
import { addDaysISO } from "./dates";
import { analyzeLoad } from "./load";
import type { DailyStat } from "./types";

const today = "2026-11-29";
const history = (done: number, days = 30): DailyStat[] =>
  Array.from({ length: days }, (_, i) => ({ date: addDaysISO(today, -(i + 1)), planned: done + 2, done }));

describe("analyzeLoad", () => {
  it("does nothing when disabled", () => {
    expect(analyzeLoad({ enabled: false, stats: [], today, date: today, startedOn: today, load: 3 }).phase).toBe(
      "disabled",
    );
  });

  it("observes during the first 30 days", () => {
    const result = analyzeLoad({
      enabled: true,
      stats: history(5, 12),
      today,
      date: today,
      startedOn: addDaysISO(today, -12),
      load: 3,
    });
    expect(result).toMatchObject({ phase: "observing", daysObserved: 12, daysRemaining: 18 });
  });

  it("flags light and heavy days relative to the usual rhythm", () => {
    const base = { enabled: true, stats: history(6), today, date: today, startedOn: addDaysISO(today, -40) };
    const light = analyzeLoad({ ...base, load: 2 });
    expect(light).toMatchObject({ phase: "active", level: "light", delta: 4 });
    const balanced = analyzeLoad({ ...base, load: 6 });
    expect(balanced).toMatchObject({ level: "balanced", delta: 0 });
    const heavy = analyzeLoad({ ...base, load: 11 });
    expect(heavy).toMatchObject({ level: "heavy", delta: -5 });
  });
});
