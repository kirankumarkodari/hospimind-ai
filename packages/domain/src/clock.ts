/**
 * All time goes through a Clock, so Phase 0 can stay frozen on one morning.
 * IST has no daylight saving, so a fixed offset is exact and needs no Intl time zones.
 */
export interface Clock {
  now(): Date;
}

const IST_OFFSET_MS = 330 * 60_000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** The Phase 0 snapshot: Tue 8 Dec 2026, 9:12 AM IST. */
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

/** "Tue" */
export function formatWeekday(date: Date): string {
  return DAYS[istFields(date).getUTCDay()] ?? '';
}

/** "8 Dec" */
export function formatDayMonth(date: Date): string {
  const ist = istFields(date);
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()] ?? ''}`;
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
  return new Date(date.getTime() + days * 86_400_000);
}
