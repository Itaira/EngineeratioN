import { accentStyle } from "./sections";

/** "12 days", "1 day", or an invitation instead of "0 days". */
export function streakText(days: number): string {
  if (days <= 0) return "Start your streak";
  return days === 1 ? "1 day" : `${days} days`;
}

/** The flame pill at the top of Today. `days` is the streak as it stands today (see `currentStreak`). */
export function StreakBadge({ days }: { days: number }) {
  const lit = days > 0;
  return (
    <div
      className={`inline-flex h-11 items-center gap-2 rounded-full pr-4 pl-3 ${lit ? "chip" : "bg-white/5 text-ink/80"}`}
      style={accentStyle("var(--color-founder)")}
    >
      <span aria-hidden="true" className={`text-xl leading-none ${lit ? "" : "opacity-70 grayscale"}`}>
        🔥
      </span>
      <span className="font-display text-[15px] font-bold tracking-tight">{streakText(days)}</span>
    </div>
  );
}
