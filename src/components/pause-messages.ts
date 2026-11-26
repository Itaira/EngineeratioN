/**
 * What an on-demand AI action (Ask, Founder pushback, Stress-test) says when it is not run. Plain
 * data, so client components share one wording. The numbers match ON_DEMAND_DAILY_CAP and
 * MONTHLY_CEILING_USD in src/lib/ai/budget.ts, which client code cannot import (it reads the store).
 * The ceiling message names no reopening date: the gate holds back a reserve per remaining day, so it
 * can reopen before the month ends.
 */
export const PAUSE_MESSAGES = {
  "daily-cap": "You've used today's 30 questions",
  "monthly-ceiling": "Paused to stay under your $15 monthly limit",
  "no-api-key": "No API key is set yet",
} as const;

export type PauseReason = keyof typeof PAUSE_MESSAGES;
