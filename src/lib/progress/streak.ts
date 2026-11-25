import { daysBetween, weekStart } from "@/lib/time";
import type { Streak } from "./types";

/**
 * Streak after an active day. One missed day per week is forgiven:
 * a two-day gap keeps the streak if that week's freeze is unused.
 */
export function nextStreak(s: Streak, today: string): Streak {
  if (s.lastActive !== null && daysBetween(s.lastActive, today) <= 0) return s;

  const gap = s.lastActive === null ? null : daysBetween(s.lastActive, today);
  const week = weekStart(today);
  let current = 1;
  let freezeWeek = s.freezeWeek;
  if (gap === 1) {
    current = s.current + 1;
  } else if (gap === 2 && s.freezeWeek !== week) {
    current = s.current + 1;
    freezeWeek = week;
  }
  return { current, best: Math.max(s.best, current), lastActive: today, freezeWeek };
}

/**
 * The streak as it stands on `today`, for display: the stored count while finishing a lesson today
 * would still extend it (by `nextStreak`'s rule), else 0. The stored streak only changes on activity.
 */
export function currentStreak(s: Streak, today: string): number {
  if (s.lastActive === null) return 0;
  const gap = daysBetween(s.lastActive, today);
  if (gap <= 1) return s.current;
  if (gap === 2 && s.freezeWeek !== weekStart(today)) return s.current;
  return 0;
}
