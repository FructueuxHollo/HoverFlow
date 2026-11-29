"use client";

import { Activity, CalendarCheck2, Flame, Gauge, Hourglass } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { addDaysISO, capitalize, formatDay, type ISODate } from "@/lib/dates";
import { OBSERVATION_DAYS } from "@/lib/load";
import type { DailyStat } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useDayEntries } from "@/store/selectors";
import { useLoadAnalysis } from "@/store/use-load";
import { ProgressRing } from "../ui/progress-ring";

const DAYS = 30;

export function StatsPage() {
  const today = useAppStore((s) => s.today);
  const stats = useAppStore((s) => s.stats);
  const entries = useDayEntries(today);
  const load = useLoadAnalysis(today, entries.length);

  const days = React.useMemo(
    () =>
      Array.from({ length: DAYS }, (_, i) => {
        const date = addDaysISO(today, i - DAYS + 1);
        return { date, stat: stats[date] as DailyStat | undefined };
      }),
    [stats, today],
  );

  const active = days.filter((d) => d.date < today && d.stat && d.stat.planned > 0).map((d) => d.stat!);
  const planned = active.reduce((s, x) => s + x.planned, 0);
  const done = active.reduce((s, x) => s + x.done, 0);
  const rate = planned ? done / planned : 0;
  const perDay = active.length ? done / active.length : 0;
  const streak = React.useMemo(() => {
    let count = 0;
    for (let d = addDaysISO(today, -1); ; d = addDaysISO(d, -1)) {
      const s = stats[d];
      if (!s || s.planned === 0 || s.done < s.planned) break;
      count++;
    }
    return count;
  }, [stats, today]);
  const todayDone = entries.filter((e) => e.done).length;

  return (
    <main className="scroll-thin flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-28 sm:px-8 lg:pt-10">
        <p className="text-[13px] font-medium text-muted">Ton rythme sur les {DAYS} derniers jours</p>
        <h1 className="mt-0.5 text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">Statistiques</h1>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile
            icon={CalendarCheck2}
            label="Aujourd'hui"
            value={entries.length ? `${Math.round((todayDone / entries.length) * 100)} %` : "–"}
            hint={`${todayDone} / ${entries.length} tâches`}
          />
          <Tile
            icon={Activity}
            label="Taux d'accomplissement"
            value={planned ? `${Math.round(rate * 100)} %` : "–"}
            hint={`${done} / ${planned} sur ${active.length} jours actifs`}
          />
          <Tile
            icon={Gauge}
            label="Tâches faites par jour"
            value={active.length ? perDay.toFixed(1).replace(".", ",") : "–"}
            hint="en moyenne, jours actifs"
          />
          <Tile icon={Flame} label="Série" value={`${streak} j`} hint="journées 100 % d'affilée" />
        </div>

        <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-soft">
          <h2 className="text-sm font-semibold">Accomplissement quotidien</h2>
          <p className="text-xs text-muted">Part des tâches prévues qui ont été faites, jour par jour</p>
          <CompletionChart days={days} today={today} />
        </section>

        <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-soft">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Hourglass className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">Suggestions de charge</h2>
              {load.phase === "disabled" ? (
                <p className="mt-0.5 text-[13px] text-muted">Désactivées dans les paramètres.</p>
              ) : load.phase === "observing" ? (
                <>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {load.daysRemaining > 0
                      ? `HoverFlow observe ton rythme pendant ${OBSERVATION_DAYS} jours avant de te faire des suggestions. Encore ${load.daysRemaining} jour${load.daysRemaining > 1 ? "s" : ""}.`
                      : `Il faut au moins 10 journées actives sur les ${OBSERVATION_DAYS} derniers jours (actuellement ${load.activeDays}).`}
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(load.daysObserved / OBSERVATION_DAYS) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-subtle tabular-nums">
                    {load.daysObserved} / {OBSERVATION_DAYS} jours observés
                  </p>
                </>
              ) : (
                <p className="mt-0.5 text-[13px] text-muted">
                  Tu termines en moyenne{" "}
                  <strong className="text-foreground">{load.capacity.toFixed(1).replace(".", ",")}</strong> tâches un
                  jour comme aujourd&apos;hui. Aujourd&apos;hui : {load.load} prévues,{" "}
                  {load.level === "light"
                    ? "journée légère."
                    : load.level === "heavy"
                      ? "journée chargée."
                      : "journée équilibrée."}
                </p>
              )}
            </div>
          </div>
        </section>

        <RecentDays days={days} today={today} />
      </div>
    </main>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
        <Icon className="size-3.5" /> {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-0.5 truncate text-xs text-subtle">{hint}</p>
    </div>
  );
}

function CompletionChart({ days, today }: { days: { date: ISODate; stat?: DailyStat }[]; today: ISODate }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const H = 160;
  const hovered = hover !== null ? days[hover] : null;

  return (
    <div className="relative mt-4">
      <div className="relative" style={{ height: H }} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((t) => (
          <div
            key={t}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border"
            style={{ bottom: t * H }}
          >
            <span className="absolute -top-2 right-full mr-2 hidden text-[10px] text-subtle tabular-nums sm:block">
              {t * 100}%
            </span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px]">
          {days.map((d, i) => {
            const ratio = d.stat && d.stat.planned ? d.stat.done / d.stat.planned : null;
            return (
              <button
                key={d.date}
                type="button"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="group relative flex h-full flex-1 cursor-default items-end outline-none"
                aria-label={`${formatDay(d.date, "EEEE d MMMM")} : ${d.stat ? `${d.stat.done} sur ${d.stat.planned}` : "aucune donnée"}`}
              >
                {ratio === null ? (
                  <span className="h-[3px] w-full rounded-full bg-border" />
                ) : (
                  <span
                    className={cn(
                      "w-full rounded-t-[4px] transition-opacity",
                      d.date === today ? "bg-accent/45" : "bg-accent",
                      hover !== null && hover !== i && "opacity-45",
                    )}
                    style={{ height: Math.max(3, ratio * H) }}
                  />
                )}
              </button>
            );
          })}
        </div>
        {hovered ? (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-foreground px-2.5 py-1.5 text-xs whitespace-nowrap text-background shadow-lift"
            style={{ left: `${((hover! + 0.5) / days.length) * 100}%` }}
          >
            <p className="font-medium">{capitalize(formatDay(hovered.date, "EEE d MMM"))}</p>
            <p className="tabular-nums opacity-80">
              {hovered.stat
                ? `${hovered.stat.done} / ${hovered.stat.planned} · ${hovered.stat.planned ? Math.round((hovered.stat.done / hovered.stat.planned) * 100) : 0} %`
                : "Pas de données"}
            </p>
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-subtle">
        <span>{formatDay(days[0].date, "d MMM")}</span>
        <span>Aujourd&apos;hui</span>
      </div>
    </div>
  );
}

function RecentDays({ days, today }: { days: { date: ISODate; stat?: DailyStat }[]; today: ISODate }) {
  const router = useRouter();
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);
  const recent = days
    .filter((d) => d.date < today && d.stat)
    .reverse()
    .slice(0, 10);
  if (!recent.length) return null;
  return (
    <section className="mt-6">
      <h2 className="px-1 text-sm font-semibold">Journées récentes</h2>
      <ul className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
        {recent.map(({ date, stat }) => {
          const ratio = stat!.planned ? stat!.done / stat!.planned : 0;
          return (
            <li key={date} className="border-b border-border last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(date);
                  router.push("/");
                }}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2"
              >
                <ProgressRing value={ratio} size={32} stroke={3.5} />
                <span className="flex-1 text-sm">{capitalize(formatDay(date, "EEEE d MMMM"))}</span>
                <span className="text-sm text-muted tabular-nums">
                  {stat!.done} / {stat!.planned}
                </span>
                <span className="w-12 text-right text-sm font-semibold tabular-nums">{Math.round(ratio * 100)} %</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
