/** Small wording helpers for the Keynote screens. Pure, presentation only. */
import { count } from "@/i18n/he";
import { longDay as longHebrewDay } from "@/lib/time";

/**
 * "5 כתבות", "רעיון אחד": a count as a phrase. Hebrew number words carry the noun's gender, so from two
 * up the count is in digits; one is written out in the form the caller gives ("כתבה אחת").
 */
export function countWord(n: number, one: string, many: string): string {
  return count(n, one, many);
}

/** "יום חמישי, 26 בנובמבר", for a `YYYY-MM-DD` that is already an Israel date. */
export function longDay(date: string): string {
  return longHebrewDay(date);
}
