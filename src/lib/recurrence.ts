import { addDaysISO, daysInMonth, diffDays, formatDay, fromISODate, isoWeekday, type ISODate } from "./dates";

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type RecurrenceRule =
  | { freq: "daily"; interval: number }
  | { freq: "weekly"; interval: number; weekdays: Weekday[] }
  | { freq: "monthly"; interval: number; by: "monthday"; monthday: number }
  | { freq: "monthly"; interval: number; by: "weekday"; nth: number; weekday: Weekday }
  /** A repeating cycle starting on `start`: `true` = the task is due that day. */
  | { freq: "pattern"; sequence: boolean[] };

export interface Recurrence {
  rule: RecurrenceRule;
  start: ISODate;
  end?: ISODate | null;
}

export const WEEKDAY_SHORT = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."] as const;
export const WEEKDAY_LONG = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

const mod = (n: number, m: number) => ((n % m) + m) % m;

function monthIndex(value: ISODate): number {
  const d = fromISODate(value);
  return d.getFullYear() * 12 + d.getMonth();
}

function mondayOf(value: ISODate): ISODate {
  return addDaysISO(value, 1 - isoWeekday(value));
}

export function occursOn(recurrence: Recurrence, date: ISODate): boolean {
  const { rule, start, end } = recurrence;
  if (date < start) return false;
  if (end && date > end) return false;
  const interval = "interval" in rule ? Math.max(1, Math.floor(rule.interval || 1)) : 1;

  switch (rule.freq) {
    case "daily":
      return mod(diffDays(date, start), interval) === 0;
    case "weekly": {
      if (!rule.weekdays.includes(isoWeekday(date) as Weekday)) return false;
      const weeks = Math.round(diffDays(mondayOf(date), mondayOf(start)) / 7);
      return mod(weeks, interval) === 0;
    }
    case "monthly": {
      if (mod(monthIndex(date) - monthIndex(start), interval) !== 0) return false;
      const day = fromISODate(date).getDate();
      const dim = daysInMonth(date);
      if (rule.by === "monthday") {
        const target = rule.monthday === -1 ? dim : Math.min(rule.monthday, dim);
        return day === target;
      }
      if (isoWeekday(date) !== rule.weekday) return false;
      if (rule.nth === -1) return day + 7 > dim;
      return Math.ceil(day / 7) === rule.nth;
    }
    case "pattern": {
      if (rule.sequence.length === 0) return false;
      return rule.sequence[mod(diffDays(date, start), rule.sequence.length)] === true;
    }
  }
}

export function nextOccurrences(recurrence: Recurrence, from: ISODate, count: number, maxScan = 800): ISODate[] {
  const result: ISODate[] = [];
  let cursor = from < recurrence.start ? recurrence.start : from;
  for (let i = 0; i < maxScan && result.length < count; i++) {
    if (recurrence.end && cursor > recurrence.end) break;
    if (occursOn(recurrence, cursor)) result.push(cursor);
    cursor = addDaysISO(cursor, 1);
  }
  return result;
}

function ordinal(n: number): string {
  if (n === -1) return "dernier";
  return n === 1 ? "1er" : `${n}e`;
}

export function describeRecurrence(recurrence: Recurrence): string {
  const { rule } = recurrence;
  switch (rule.freq) {
    case "daily":
      return rule.interval <= 1 ? "Tous les jours" : `Tous les ${rule.interval} jours`;
    case "weekly": {
      const sorted = [...rule.weekdays].sort();
      const days =
        sorted.length === 7
          ? "tous les jours"
          : sorted.length === 5 && sorted.every((d) => d <= 5)
            ? "en semaine"
            : sorted.length === 2 && sorted[0] === 6 && sorted[1] === 7
              ? "le week-end"
              : sorted.map((d) => WEEKDAY_SHORT[d - 1]).join(", ");
      const base = rule.interval <= 1 ? "Chaque semaine" : `Toutes les ${rule.interval} semaines`;
      return `${base}, ${days}`;
    }
    case "monthly": {
      const base = rule.interval <= 1 ? "Chaque mois" : `Tous les ${rule.interval} mois`;
      if (rule.by === "monthday") {
        return rule.monthday === -1
          ? `${base}, le dernier jour`
          : `${base}, le ${rule.monthday === 1 ? "1er" : rule.monthday}`;
      }
      return `${base}, le ${ordinal(rule.nth)} ${WEEKDAY_LONG[rule.weekday - 1]}`;
    }
    case "pattern": {
      const on = rule.sequence.filter(Boolean).length;
      const len = rule.sequence.length;
      return `Schéma : ${on} jour${on > 1 ? "s" : ""} sur ${len}, depuis le ${formatDay(recurrence.start, "d MMM")}`;
    }
  }
}

export function defaultRecurrence(start: ISODate): Recurrence {
  return { rule: { freq: "daily", interval: 1 }, start, end: null };
}
