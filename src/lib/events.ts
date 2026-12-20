import type { EventItem } from "./content";

/** Event days follow the ministry's own clock, wherever the visitor is. */
const TIME_ZONE = "Africa/Nairobi";

export function parseDate(value?: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const dayKey = (date: Date) =>
  // en-CA formats as YYYY-MM-DD, which compares correctly as text.
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

/**
 * A gathering is past once its day in Nairobi is over. Events with no usable
 * date are treated as past.
 */
export function isPastEventDate(
  date: Date | null | undefined,
  now = new Date(),
): boolean {
  if (!date || Number.isNaN(date.getTime())) return true;
  return dayKey(date) < dayKey(now);
}

const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, ...options }).format(date);

/** "Thu 31 Dec 2026" */
export const shortDate = (date: Date) =>
  format(date, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).replace(",", "");

/** "Thursday, 31 December 2026" */
export const longDate = (date: Date) =>
  `${format(date, { weekday: "long" })}, ${format(date, {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;

/** "6:00 PM EAT" */
export const eventTime = (date: Date) =>
  `${new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date)} EAT`;

/** Upcoming events first (soonest first), then past events (latest first). */
export function sortEvents(events: EventItem[], now = new Date()): EventItem[] {
  const time = (event: EventItem) => parseDate(event.date)?.getTime() ?? 0;
  const past = (event: EventItem) => isPastEventDate(parseDate(event.date), now);
  return [
    ...events.filter((e) => !past(e)).sort((a, b) => time(a) - time(b)),
    ...events.filter(past).sort((a, b) => time(b) - time(a)),
  ];
}
