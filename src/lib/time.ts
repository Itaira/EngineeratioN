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

/*
 * Dates for display, in Hebrew: day and month names from Intl's he-IL locale in the Asia/Jerusalem zone,
 * digits Western. A `YYYY-MM-DD` here is already an Israel date, so it is read at noon UTC (the same
 * calendar day in Jerusalem whatever the offset) and formatted in the Israeli zone.
 */
const heFormat = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("he-IL", { timeZone: TZ, ...options });
const SHORT = heFormat({ weekday: "short", day: "numeric", month: "short" });
const LONG = heFormat({ weekday: "long", day: "numeric", month: "long" });
const WEEKDAY = heFormat({ weekday: "long" });
const noon = (date: string) => toUtcMs(date) + DAY_MS / 2;

/** A date for display, e.g. "יום ה׳, 26 בנוב׳". */
export function shortDay(date: string): string {
  return SHORT.format(noon(date));
}

/** "יום חמישי, 26 בנובמבר". */
export function longDay(date: string): string {
  return LONG.format(noon(date));
}

/** "יום חמישי". */
export function weekdayName(date: string): string {
  return WEEKDAY.format(noon(date));
}

/** The archive's date column: { weekday: "יום ה׳", day: "26", month: "נוב׳" }. */
export function dayParts(date: string): { weekday: string; day: string; month: string } {
  const parts = SHORT.formatToParts(noon(date));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: get("weekday"), day: get("day"), month: get("month") };
}
