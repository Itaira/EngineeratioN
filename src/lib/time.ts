const TZ = "Asia/Jerusalem";
const DAY_MS = 86_400_000;

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today's date as YYYY-MM-DD in Asia/Jerusalem. */
export function israelDate(now: Date = new Date()): string {
  return formatter.format(now);
}

function toUtcMs(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True for a real calendar date written YYYY-MM-DD (so "2026-02-30" is false). */
export function isDateString(s: string): boolean {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromUtcMs(toUtcMs(s)) === s;
}

export function addDays(date: string, n: number): string {
  return fromUtcMs(toUtcMs(date) + n * DAY_MS);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

/** The Sunday on or before the date. */
export function weekStart(date: string): string {
  return addDays(date, -new Date(toUtcMs(date)).getUTCDay());
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

/** Days remaining in the date's month, not counting the date itself. */
export function daysLeftInMonth(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return lastDay - d;
}

const shortDayFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** A date for display, e.g. "Thu 26 Nov". The string is already an Israel date, so it is read as UTC. */
export function shortDay(date: string): string {
  return shortDayFormat.format(toUtcMs(date)).replace(",", "");
}
