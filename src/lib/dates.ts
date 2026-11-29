import { addDays, differenceInCalendarDays, format, getDaysInMonth } from "date-fns";
import { fr } from "date-fns/locale";

/** A calendar day in the user's local time zone, formatted `YYYY-MM-DD`. */
export type ISODate = string;

export function toISODate(date: Date): ISODate {
  return format(date, "yyyy-MM-dd");
}

export function fromISODate(value: ISODate): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function addDaysISO(value: ISODate, days: number): ISODate {
  return toISODate(addDays(fromISODate(value), days));
}

/** Number of calendar days from `b` to `a` (a - b). */
export function diffDays(a: ISODate, b: ISODate): number {
  return differenceInCalendarDays(fromISODate(a), fromISODate(b));
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export function isoWeekday(value: ISODate): number {
  const day = fromISODate(value).getDay();
  return day === 0 ? 7 : day;
}

export function daysInMonth(value: ISODate): number {
  return getDaysInMonth(fromISODate(value));
}

export function formatDay(value: ISODate, pattern: string): string {
  return format(fromISODate(value), pattern, { locale: fr });
}

/** "Aujourd'hui", "Demain", "Hier" or a short date. */
export function relativeDayLabel(value: ISODate, today: ISODate): string {
  const delta = diffDays(value, today);
  if (delta === 0) return "Aujourd'hui";
  if (delta === 1) return "Demain";
  if (delta === -1) return "Hier";
  return formatDay(value, delta > -7 && delta < 7 ? "EEEE d MMM" : "d MMM yyyy");
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
