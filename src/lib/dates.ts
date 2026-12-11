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
 * Hour at which a new day begins, set in the settings to fit the user's rhythm.
 * 0–8: the day starts that morning (a night owl at 4h stays on "yesterday" until 4h).
 * 18–23: the day being closed ends that evening (an early bird at 21h is already on "tomorrow").
 */
export const DEFAULT_DAY_START_HOUR = 0;

/** Choices offered in the settings: from 18h of the day being closed to 8h of the next one. */
export const DAY_START_HOURS = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

/** Hours to subtract from the clock to get the current day (negative for an evening start). */
function dayStartOffset(hour: number): number {
  return hour >= 18 ? hour - 24 : hour;
}

/** The day `now` belongs to when days start at `dayStartHour`. */
export function dayOf(now: Date, dayStartHour = DEFAULT_DAY_START_HOUR): ISODate {
  const shifted = new Date(now);
  shifted.setHours(shifted.getHours() - dayStartOffset(dayStartHour));
  return toISODate(shifted);
}

export function todayISO(dayStartHour = DEFAULT_DAY_START_HOUR): ISODate {
  return dayOf(new Date(), dayStartHour);
}

/** "Minuit", "7h", "21h la veille". */
export function dayStartLabel(hour: number): string {
  if (hour === 0) return "Minuit";
  return hour >= 18 ? `${hour}h la veille` : `${hour}h`;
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
