/**
 * (In Hebrew, like every string a person sees.) What an on-demand AI action (Ask, Founder pushback, Stress-test) says when it is not run. Plain
 * data, so client components share one wording. The numbers match ON_DEMAND_DAILY_CAP and
 * MONTHLY_CEILING_USD in src/lib/ai/budget.ts, which client code cannot import (it reads the store).
 * The ceiling message names no reopening date: the gate holds back a reserve per remaining day, so it
 * can reopen before the month ends.
 */
export const PAUSE_MESSAGES = {
  "daily-cap": "השתמשת בכל 30 השאלות של היום",
  "monthly-ceiling": "מושהה כדי לא לעבור את המגבלה החודשית של 15 דולר",
  "no-api-key": "עדיין לא הוגדר מפתח API",
} as const;

export type PauseReason = keyof typeof PAUSE_MESSAGES;
