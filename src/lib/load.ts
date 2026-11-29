import { diffDays, isoWeekday, type ISODate } from "./dates";
import type { DailyStat } from "./types";

/** Days the app watches the user's rhythm before suggesting anything. */
export const OBSERVATION_DAYS = 30;
/** Days with a non-empty to-do needed inside the window to trust the average. */
export const MIN_ACTIVE_DAYS = 10;
/** Recent days weigh more: a day 14 days ago counts half as much as yesterday. */
const HALF_LIFE_DAYS = 14;
/** Weight given to same-weekday history (people often have lighter weekends). */
const WEEKDAY_BLEND = 0.4;
const MIN_WEEKDAY_SAMPLES = 3;

export type LoadAnalysis =
  | { phase: "disabled" }
  | {
      phase: "observing";
      daysObserved: number;
      activeDays: number;
      /** Days left before the observation period ends (0 = waiting for more active days). */
      daysRemaining: number;
    }
  | {
      phase: "active";
      /** Estimated number of tasks the user usually finishes on such a day. */
      capacity: number;
      tolerance: number;
      load: number;
      level: "light" | "balanced" | "heavy";
      /** > 0: tasks that could be added; < 0: tasks that could be removed. */
      delta: number;
      activeDays: number;
      completionRate: number;
    };

interface Weighted {
  value: number;
  weight: number;
}

function weightedMean(samples: Weighted[]): number {
  const total = samples.reduce((s, x) => s + x.weight, 0);
  return total === 0 ? 0 : samples.reduce((s, x) => s + x.value * x.weight, 0) / total;
}

function weightedStdDev(samples: Weighted[], mean: number): number {
  const total = samples.reduce((s, x) => s + x.weight, 0);
  if (total === 0) return 0;
  return Math.sqrt(samples.reduce((s, x) => s + x.weight * (x.value - mean) ** 2, 0) / total);
}

/**
 * Compares the size of a day's to-do with what the user actually finishes.
 *
 * capacity  = 0.6 × weighted mean of tasks done per active day over the last 30 days
 *           + 0.4 × the same mean restricted to the same weekday (when ≥ 3 samples),
 *             with exponential decay (half-life 14 days) so recent habits dominate.
 * tolerance = max(1, ½ standard deviation, 15 % of capacity)
 * The day is "light" below capacity − tolerance and "heavy" above capacity + tolerance.
 */
export function analyzeLoad(input: {
  enabled: boolean;
  stats: DailyStat[];
  today: ISODate;
  date: ISODate;
  startedOn: ISODate;
  load: number;
}): LoadAnalysis {
  const { enabled, stats, today, date, startedOn, load } = input;
  if (!enabled) return { phase: "disabled" };

  const daysObserved = Math.max(0, diffDays(today, startedOn));
  const window = stats.filter((s) => {
    const age = diffDays(today, s.date);
    return age >= 1 && age <= OBSERVATION_DAYS && s.planned > 0;
  });

  if (daysObserved < OBSERVATION_DAYS || window.length < MIN_ACTIVE_DAYS) {
    return {
      phase: "observing",
      daysObserved: Math.min(daysObserved, OBSERVATION_DAYS),
      activeDays: window.length,
      daysRemaining: Math.max(0, OBSERVATION_DAYS - daysObserved),
    };
  }

  const samples = window.map((s) => ({
    value: s.done,
    weight: Math.pow(0.5, diffDays(today, s.date) / HALF_LIFE_DAYS),
    weekday: isoWeekday(s.date),
  }));
  const mean = weightedMean(samples);
  const sameWeekday = samples.filter((s) => s.weekday === isoWeekday(date));
  const capacity =
    sameWeekday.length >= MIN_WEEKDAY_SAMPLES
      ? (1 - WEEKDAY_BLEND) * mean + WEEKDAY_BLEND * weightedMean(sameWeekday)
      : mean;
  const sd = weightedStdDev(samples, mean);
  const tolerance = Math.max(1, sd / 2, capacity * 0.15);

  let level: "light" | "balanced" | "heavy" = "balanced";
  let delta = 0;
  if (load < capacity - tolerance) {
    level = "light";
    delta = Math.max(1, Math.round(capacity - load));
  } else if (load > capacity + tolerance) {
    level = "heavy";
    delta = -Math.max(1, Math.round(load - capacity));
  }

  const planned = window.reduce((s, x) => s + x.planned, 0);
  const done = window.reduce((s, x) => s + x.done, 0);
  return {
    phase: "active",
    capacity,
    tolerance,
    load,
    level,
    delta,
    activeDays: window.length,
    completionRate: planned ? done / planned : 0,
  };
}
