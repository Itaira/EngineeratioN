/** Small wording helpers for the Keynote screens. Pure, presentation only. */

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** "Five stories", "One idea", "25 quests": a count as a launch-slide phrase (words up to twelve). */
export function countWord(n: number, one: string, many: string): string {
  const word = Number.isInteger(n) && n >= 0 && n < WORDS.length ? WORDS[n] : String(n);
  return `${word} ${n === 1 ? one : many}`;
}

const longFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

/** "Thursday 26 November", for a `YYYY-MM-DD` that is already an Israel date. */
export function longDay(date: string): string {
  return longFormat.format(new Date(`${date}T00:00:00Z`)).replace(",", "");
}
