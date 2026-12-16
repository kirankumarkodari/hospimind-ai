/**
 * The times the sample story mentions, such as "full by Wed 2 PM" or "late surgery on 5 Dec".
 * All of them are counted from the moment the app was opened, so the text agrees with the charts
 * on any day. Opened on Tue 8 Dec, 9:12 AM, they read exactly as in the designs.
 */
import {
  addDays,
  addHours,
  atHour,
  formatDayMonth,
  formatTime,
  formatWeekday,
  istCalendar,
} from '@hospimind/domain';

/** When Nizampet's last ICU bed goes: tomorrow at 2 PM. */
export function icuFullAt(openedAt: Date): Date {
  return atHour(addDays(openedAt, 1), 14);
}

/** "Wed 2 PM" */
export function icuFullLabel(openedAt: Date): string {
  return `${formatWeekday(icuFullAt(openedAt))} 2 PM`;
}

const HALF_HOUR_MS = 30 * 60_000;

/** A time a few hours ahead, rounded up to the half hour: "11 AM", "10:30 AM", "noon". */
export function inHours(openedAt: Date, hours: number): string {
  const time = new Date(Math.ceil(addHours(openedAt, hours).getTime() / HALF_HOUR_MS) * HALF_HOUR_MS);
  const label = formatTime(time);
  if (label === '12:00 PM') return 'noon';
  return label === '12:00 AM' ? 'midnight' : label.replace(':00', '');
}

/** The end of the current part of the day, for "very likely before 2 PM". */
export function nextDeadline(now: Date): string {
  const { hour } = istCalendar(now);
  if (hour < 14) return '2 PM';
  return hour < 20 ? '8 PM' : 'midnight';
}

/** "16 Dec", for a day that is `inDays` from now, or before now if below 0. */
export function dayMonth(openedAt: Date, inDays: number): string {
  return formatDayMonth(addDays(openedAt, inDays));
}

/** The last 7 AM, when the briefing goes out. Before 7 AM that was yesterday. */
export function briefingTime(openedAt: Date): Date {
  const today = atHour(openedAt, 7);
  return today <= openedAt ? today : addDays(today, -1);
}
