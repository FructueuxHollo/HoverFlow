"use client";

import { CalendarArrowUp, CircleSlash, Sparkles } from "lucide-react";
import * as React from "react";
import { addDaysISO, formatDay } from "@/lib/dates";
import { useAppStore } from "@/store/app-store";
import { useDayEntries } from "@/store/selectors";
import { Button } from "../ui/button";
import { Dialog, DialogContent } from "../ui/dialog";
import { ProgressRing } from "../ui/progress-ring";

const seenKey = (date: string) => `hoverflow:recap-seen:${date}`;

/** Shown once a day: how the previous day went and what was carried over. */
export function DailyRecapDialog() {
  const today = useAppStore((s) => s.today);
  const enabled = useAppStore((s) => s.settings.dailyRecapEnabled);
  const yesterday = addDaysISO(today, -1);
  const stat = useAppStore((s) => s.stats[yesterday]);
  const entries = useDayEntries(yesterday);
  // Mounted once data is loaded (and re-mounted each new day by the shell).
  const [open, setOpen] = React.useState(() => {
    if (!enabled || !stat || stat.planned === 0) return false;
    try {
      return !localStorage.getItem(seenKey(today));
    } catch {
      return false;
    }
  });

  React.useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(seenKey(today), "1");
    } catch {
      // The recap may show again; harmless.
    }
  }, [open, today]);

  if (!stat) return null;
  // Prefer the snapshot taken yesterday: today's data may have moved tasks since.
  const ratio = stat.planned ? stat.done / stat.planned : 0;
  const carried = entries.filter((e) => !e.done && !e.task.recurrence);
  const missed = entries.filter((e) => !e.done && e.task.recurrence);
  const message =
    ratio >= 1
      ? "Journée parfaite, tout a été fait."
      : ratio >= 0.75
        ? "Belle journée !"
        : ratio >= 0.4
          ? "Une journée correcte."
          : "Une journée difficile, ça arrive.";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Récap d'hier" description={formatDay(yesterday, "EEEE d MMMM")}>
        <div className="flex items-center gap-4 rounded-2xl bg-surface-2/60 p-4">
          <ProgressRing
            value={ratio}
            size={64}
            stroke={6}
            label={<span className="text-sm">{Math.round(ratio * 100)}%</span>}
          />
          <div>
            <p className="text-[15px] font-semibold">
              {stat.done} / {stat.planned} tâche{stat.planned > 1 ? "s" : ""} accomplie{stat.done > 1 ? "s" : ""}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <Sparkles className="size-3.5 text-accent" /> {message}
            </p>
          </div>
        </div>

        {carried.length ? (
          <section className="mt-5">
            <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-warning">
              <CalendarArrowUp className="size-4" /> Reportées automatiquement à aujourd&apos;hui
            </h3>
            <ul className="mt-2 space-y-1">
              {carried.map((e) => (
                <li key={e.task.id} className="truncate rounded-lg bg-surface-2/60 px-3 py-1.5 text-sm">
                  {e.task.title}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {missed.length ? (
          <section className="mt-5">
            <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-muted">
              <CircleSlash className="size-4" /> Récurrentes non faites
            </h3>
            <ul className="mt-2 space-y-1">
              {missed.map((e) => (
                <li key={e.task.id} className="truncate rounded-lg px-3 py-1 text-sm text-muted">
                  {e.task.title}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Button variant="primary" className="mt-6 w-full" size="lg" onClick={() => setOpen(false)}>
          Commencer la journée
        </Button>
      </DialogContent>
    </Dialog>
  );
}
