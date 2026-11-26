import { he } from "@/i18n/he";

/** "12 ימים ברצף", "יום אחד ברצף", or an invitation instead of a zero. */
export function streakText(days: number): string {
  return he.streak(days);
}
