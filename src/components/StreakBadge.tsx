/** "12 days", "1 day", or an invitation instead of "0 days". */
export function streakText(days: number): string {
  if (days <= 0) return "Start your streak";
  return days === 1 ? "1 day" : `${days} days`;
}
