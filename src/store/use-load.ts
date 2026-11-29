"use client";

import { useMemo } from "react";
import { toISODate, type ISODate } from "@/lib/dates";
import { analyzeLoad, type LoadAnalysis } from "@/lib/load";
import { useAppStore } from "./app-store";

/** When the observation period started: account creation or the oldest recorded day. */
export function useStartedOn(): ISODate {
  const createdAt = useAppStore((s) => s.settings.createdAt);
  const stats = useAppStore((s) => s.stats);
  return useMemo(() => {
    let started = toISODate(new Date(createdAt));
    for (const date of Object.keys(stats)) if (date < started) started = date;
    return started;
  }, [createdAt, stats]);
}

export function useLoadAnalysis(date: ISODate, load: number): LoadAnalysis {
  const enabled = useAppStore((s) => s.settings.suggestionsEnabled);
  const stats = useAppStore((s) => s.stats);
  const today = useAppStore((s) => s.today);
  const startedOn = useStartedOn();
  return useMemo(
    () => analyzeLoad({ enabled, stats: Object.values(stats), today, date, startedOn, load }),
    [enabled, stats, today, date, startedOn, load],
  );
}
