/**
 * All time goes through a Clock. The apps use the real time; tests use a fixed moment.
 * IST has no daylight saving, so a fixed offset is exact and needs no Intl time zones.
 */
export interface Clock {
  now(): Date;
}

const IST_OFFSET_MS = 330 * 60_000;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** The moment the designs show: Tue 8 Dec 2026, 9:12 AM IST. Tests run at this time. */
export const SNAPSHOT_ISO = '2026-12-08T09:12:00+05:30';

/** Reads a time or date sent by the API. */
export function parseIso(iso: string): Date {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) throw new Error(`Not a valid ISO time: ${iso}`);
  return new Date(time);
}

export function fixedClock(iso: string = SNAPSHOT_ISO): Clock {
  const time = parseIso(iso).getTime();
  return { now: () => new Date(time) };
}

export const systemClock: Clock = { now: () => new Date() };

/** A date whose UTC fields hold the IST wall-clock time. */
function istFields(date: Date): Date {
  return new Date(date.getTime() + IST_OFFSET_MS);
}

/** "2026-12-08T09:12:00+05:30" */
export function toIstIso(date: Date): string {
  return `${istFields(date).toISOString().slice(0, 19)}+05:30`;
}

/** "2026-12-08", the calendar date in India. */
export function toIstDate(date: Date): string {
  return istFields(date).toISOString().slice(0, 10);
}

/** The calendar in India: day of the month (1–31), days in that month, weekday (0 = Sunday) and hour. */
export function istCalendar(date: Date): { day: number; daysInMonth: number; weekday: number; hour: number } {
  const ist = istFields(date);
  return {
    day: ist.getUTCDate(),
    daysInMonth: new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() + 1, 0)).getUTCDate(),
    weekday: ist.getUTCDay(),
    hour: ist.getUTCHours(),
  };
}

/** The same day in India, at a given hour: `atHour(now, 14)` is today 2 PM. */
export function atHour(date: Date, hour: number): Date {
  const ist = istFields(date);
  return new Date(ist.setUTCHours(hour, 0, 0, 0) - IST_OFFSET_MS);
}

/** "Tuesday" */
export function formatWeekdayLong(date: Date): string {
  return DAYS[istFields(date).getUTCDay()] ?? '';
}

/** "Tue" */
export function formatWeekday(date: Date): string {
  return formatWeekdayLong(date).slice(0, 3);
}

/** "December" */
export function formatMonthLong(date: Date): string {
  return MONTHS[istFields(date).getUTCMonth()] ?? '';
}

/** "Dec" */
export function formatMonth(date: Date): string {
  return formatMonthLong(date).slice(0, 3);
}

/** "8 Dec" */
export function formatDayMonth(date: Date): string {
  return `${istFields(date).getUTCDate()} ${formatMonth(date)}`;
}

/** "1–8 Dec", "28 Nov – 4 Dec", or just "1 Dec" when both are the same day. */
export function formatDayRange(from: Date, to: Date): string {
  const [first, last] = [formatDayMonth(from), formatDayMonth(to)];
  if (first === last) return last;
  return formatMonth(from) === formatMonth(to)
    ? `${istFields(from).getUTCDate()}–${last}`
    : `${first} – ${last}`;
}

/** "9:12 AM" */
export function formatTime(date: Date): string {
  const ist = istFields(date);
  const hours = ist.getUTCHours();
  const minutes = ist.getUTCMinutes().toString().padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "Tue 8 Dec, 9:12 AM" */
export function formatDateTime(date: Date): string {
  return `${formatWeekday(date)} ${formatDayMonth(date)}, ${formatTime(date)}`;
}

export function addDays(date: Date, days: number): Date {
  return addHours(date, days * 24);
}

export function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 3_600_000);
}
