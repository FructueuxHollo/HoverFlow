"use client";

import * as React from "react";
import { addDaysISO, formatDay, fromISODate, isoWeekday, type ISODate } from "@/lib/dates";
import {
  describeRecurrence,
  nextOccurrences,
  WEEKDAY_LONG,
  type Recurrence,
  type RecurrenceRule,
  type Weekday,
} from "@/lib/recurrence";
import { cn } from "@/lib/utils";
import { Input, Label } from "../ui/input";
import { Segmented } from "../ui/segmented";

const WEEKDAY_LETTERS = ["L", "M", "M", "J", "V", "S", "D"];

function defaultRuleFor(freq: RecurrenceRule["freq"], start: ISODate): RecurrenceRule {
  switch (freq) {
    case "daily":
      return { freq, interval: 1 };
    case "weekly":
      return { freq, interval: 1, weekdays: [isoWeekday(start) as Weekday] };
    case "monthly":
      return { freq, interval: 1, by: "monthday", monthday: fromISODate(start).getDate() };
    case "pattern":
      return { freq, sequence: [true, false] };
  }
}

const PATTERN_PRESETS: { label: string; sequence: boolean[] }[] = [
  { label: "1 jour sur 2", sequence: [true, false] },
  { label: "2 jours, 1 de repos", sequence: [true, true, false] },
  { label: "3 jours, 2 de repos", sequence: [true, true, true, false, false] },
  { label: "1 jour sur 3", sequence: [true, false, false] },
];

function NumberField({
  value,
  onChange,
  min = 1,
  max = 99,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  label: string;
}) {
  return (
    <Input
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={value}
      aria-label={label}
      onChange={(e) => {
        const n = Number(e.target.value);
        if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n))));
      }}
      className="h-8 w-16 px-2 text-center"
    />
  );
}

const selectClass =
  "h-8 rounded-lg border border-border bg-surface px-2 text-sm shadow-soft outline-none focus:border-accent focus:ring-3 focus:ring-ring";

export function RecurrenceEditor({ value, onChange }: { value: Recurrence; onChange: (r: Recurrence) => void }) {
  const { rule, start } = value;
  const setRule = (r: RecurrenceRule) => onChange({ ...value, rule: r });
  const preview = React.useMemo(() => nextOccurrences(value, start, 6), [value, start]);

  return (
    <div className="space-y-4">
      <Segmented
        value={rule.freq}
        onChange={(freq) => setRule(defaultRuleFor(freq, start))}
        options={[
          { value: "daily", label: "Jours" },
          { value: "weekly", label: "Semaines" },
          { value: "monthly", label: "Mois" },
          { value: "pattern", label: "Schéma" },
        ]}
        ariaLabel="Fréquence"
      />

      <div className="rounded-xl border border-border bg-surface-2/50 p-3.5">
        {rule.freq === "daily" ? (
          <div className="flex items-center gap-2 text-sm">
            Tous les{" "}
            <NumberField
              value={rule.interval}
              onChange={(interval) => setRule({ ...rule, interval })}
              label="Intervalle en jours"
            />{" "}
            jour(s)
          </div>
        ) : null}

        {rule.freq === "weekly" ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              Toutes les{" "}
              <NumberField
                value={rule.interval}
                onChange={(interval) => setRule({ ...rule, interval })}
                label="Intervalle en semaines"
              />{" "}
              semaine(s), le :
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jours de la semaine">
              {WEEKDAY_LETTERS.map((letter, i) => {
                const day = (i + 1) as Weekday;
                const active = rule.weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    aria-label={WEEKDAY_LONG[i]}
                    title={WEEKDAY_LONG[i]}
                    onClick={() => {
                      const weekdays = active ? rule.weekdays.filter((d) => d !== day) : [...rule.weekdays, day];
                      if (weekdays.length) setRule({ ...rule, weekdays: weekdays.sort() });
                    }}
                    className={cn(
                      "grid size-9 cursor-pointer place-items-center rounded-full text-[13px] font-semibold transition-colors",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface text-muted ring-1 ring-border hover:text-foreground",
                    )}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { label: "En semaine", days: [1, 2, 3, 4, 5] },
                { label: "Week-end", days: [6, 7] },
                { label: "Tous les jours", days: [1, 2, 3, 4, 5, 6, 7] },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setRule({ ...rule, weekdays: preset.days as Weekday[] })}
                  className="cursor-pointer rounded-full px-2.5 py-1 text-muted ring-1 ring-border hover:bg-surface hover:text-foreground"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {rule.freq === "monthly" ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              Tous les{" "}
              <NumberField
                value={rule.interval}
                onChange={(interval) => setRule({ ...rule, interval })}
                label="Intervalle en mois"
              />{" "}
              mois
            </div>
            <label className="flex flex-wrap items-center gap-2">
              <input
                type="radio"
                name="monthly-by"
                checked={rule.by === "monthday"}
                onChange={() =>
                  setRule({
                    freq: "monthly",
                    interval: rule.interval,
                    by: "monthday",
                    monthday: fromISODate(start).getDate(),
                  })
                }
                className="accent-[var(--accent)]"
              />
              le
              <select
                className={selectClass}
                disabled={rule.by !== "monthday"}
                value={rule.by === "monthday" ? rule.monthday : fromISODate(start).getDate()}
                onChange={(e) =>
                  setRule({
                    freq: "monthly",
                    interval: rule.interval,
                    by: "monthday",
                    monthday: Number(e.target.value),
                  })
                }
                aria-label="Jour du mois"
              >
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i === 0 ? "1er" : i + 1}
                  </option>
                ))}
                <option value={-1}>dernier jour</option>
              </select>
              du mois
            </label>
            <label className="flex flex-wrap items-center gap-2">
              <input
                type="radio"
                name="monthly-by"
                checked={rule.by === "weekday"}
                onChange={() =>
                  setRule({
                    freq: "monthly",
                    interval: rule.interval,
                    by: "weekday",
                    nth: Math.min(4, Math.ceil(fromISODate(start).getDate() / 7)),
                    weekday: isoWeekday(start) as Weekday,
                  })
                }
                className="accent-[var(--accent)]"
              />
              le
              <select
                className={selectClass}
                disabled={rule.by !== "weekday"}
                value={rule.by === "weekday" ? rule.nth : 1}
                onChange={(e) => rule.by === "weekday" && setRule({ ...rule, nth: Number(e.target.value) })}
                aria-label="Semaine du mois"
              >
                <option value={1}>1er</option>
                <option value={2}>2e</option>
                <option value={3}>3e</option>
                <option value={4}>4e</option>
                <option value={-1}>dernier</option>
              </select>
              <select
                className={selectClass}
                disabled={rule.by !== "weekday"}
                value={rule.by === "weekday" ? rule.weekday : isoWeekday(start)}
                onChange={(e) =>
                  rule.by === "weekday" && setRule({ ...rule, weekday: Number(e.target.value) as Weekday })
                }
                aria-label="Jour de la semaine"
              >
                {WEEKDAY_LONG.map((d, i) => (
                  <option key={d} value={i + 1}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}

        {rule.freq === "pattern" ? <PatternEditor rule={rule} start={start} onChange={setRule} /> : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="rec-start">À partir du</Label>
          <Input
            id="rec-start"
            type="date"
            value={start}
            onChange={(e) => e.target.value && onChange({ ...value, start: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rec-end">Jusqu&apos;au (optionnel)</Label>
          <Input
            id="rec-end"
            type="date"
            min={start}
            value={value.end ?? ""}
            onChange={(e) => onChange({ ...value, end: e.target.value || null })}
          />
        </div>
      </div>

      <div className="rounded-xl bg-accent-soft/50 p-3">
        <p className="text-[13px] font-medium text-accent">{describeRecurrence(value)}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {preview.length ? (
            preview.map((d) => (
              <span key={d} className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted shadow-soft">
                {formatDay(d, "EEE d MMM")}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted">Aucune occurrence à venir.</span>
          )}
        </div>
      </div>
    </div>
  );
}

function PatternEditor({
  rule,
  start,
  onChange,
}: {
  rule: Extract<RecurrenceRule, { freq: "pattern" }>;
  start: ISODate;
  onChange: (r: RecurrenceRule) => void;
}) {
  const setLength = (n: number) => {
    const sequence = Array.from({ length: n }, (_, i) => rule.sequence[i] ?? false);
    if (!sequence.some(Boolean)) sequence[0] = true;
    onChange({ ...rule, sequence });
  };
  return (
    <div className="space-y-3 text-sm">
      <p className="text-[13px] text-muted">
        Définis un cycle qui se répète à partir de la date de début. Coche les jours où la tâche doit apparaître.
      </p>
      <div className="flex items-center gap-2">
        Cycle de{" "}
        <NumberField value={rule.sequence.length} onChange={setLength} min={2} max={28} label="Longueur du cycle" />{" "}
        jours
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Jours du cycle">
        {rule.sequence.map((on, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={on}
            onClick={() => {
              const sequence = rule.sequence.map((v, j) => (j === i ? !v : v));
              if (sequence.some(Boolean)) onChange({ ...rule, sequence });
            }}
            className={cn(
              "flex h-12 w-11 cursor-pointer flex-col items-center justify-center rounded-lg text-[11px] leading-tight transition-colors",
              on
                ? "bg-accent text-accent-foreground"
                : "bg-surface text-muted ring-1 ring-border hover:text-foreground",
            )}
          >
            <span className="font-semibold">J{i + 1}</span>
            <span className="opacity-80">{formatDay(addDaysISO(start, i), "EEE")}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {PATTERN_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange({ ...rule, sequence: preset.sequence })}
            className="cursor-pointer rounded-full px-2.5 py-1 text-muted ring-1 ring-border hover:bg-surface hover:text-foreground"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
