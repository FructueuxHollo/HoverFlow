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

/**
 * Hour at which a new day begins. Between midnight and this hour you are still on the
 * previous day: its to-do stays open and nothing is carried over yet.
 */
export const DAY_START_HOUR = 7;

/** The day `now` belongs to, given that days start at DAY_START_HOUR. */
export function dayOf(now: Date, dayStartHour = DAY_START_HOUR): ISODate {
  const shifted = new Date(now);
  shifted.setHours(shifted.getHours() - dayStartHour);
  return toISODate(shifted);
}

export function todayISO(): ISODate {
  return dayOf(new Date());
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
