"use server";

import { revalidatePath } from "next/cache";
import { createClaudeAi } from "@/lib/ai/claude";
import { buildDropLocked } from "@/lib/drop/build-lock";
import { requireSession } from "@/lib/auth/require-session";
import { getStore } from "@/lib/store";

/** What the screen says when a build throws. The error itself is logged, never shown. */
const NOT_BUILT = "החבילה לא נבנתה הפעם. נסו שוב בעוד כמה דקות.";

/** What the Today screen shows under the button; `null` means the page re-rendered with the result. */
export type GenerateResult = { message: string } | null;

/** The locked build behind both buttons; `force` rebuilds every section (see `rewriteToday`). */
async function runBuild(force: boolean): Promise<GenerateResult> {
  if (!process.env.ANTHROPIC_API_KEY) return { message: "עדיין לא הוגדר מפתח API" };

  const store = getStore();
  try {
    const run = await buildDropLocked({ ai: createClaudeAi(store, () => new Date()), store, now: new Date(), force });
    if (!run.ran) {
      return run.skipped === "build in progress"
        ? { message: "החבילה של היום כבר בבנייה. היא תופיע כאן כשתסתיים." }
        : { message: "ניסינו לבנות את החבילה של היום את המספר המרבי של פעמים. ננסה שוב מחר." };
    }
    return null;
  } catch (err) {
    // The reason (which may be an English validation message) stays in the log; the screen gets a
    // short Hebrew "not built" line.
    console.error(force ? "rewriteToday failed" : "generateNow failed", err);
    return { message: NOT_BUILT };
  } finally {
    revalidatePath("/");
  }
}

/**
 * "Generate now": builds (or repairs) today's drop, then re-renders `/`. A second press while a
 * build for today is in flight starts nothing and only re-renders; so does a press once today's
 * drop has used its build runs (the retry limit, `MAX_BUILD_RUNS_PER_DATE`). Without an API key it returns a
 * plain message instead of throwing. Runs under the Today page's 300-second `maxDuration`.
 */
export async function generateNow(): Promise<GenerateResult> {
  await requireSession();
  return runBuild(false);
}

/**
 * "Rewrite today's drop": the same locked build, but every section is rebuilt even if it is already
 * `ok`, so a drop built before the app went Hebrew can be replaced the same day. It takes the same
 * lock and counts as one of the day's build runs, so the four-a-day cap applies. The day's Spark
 * keeps its topic. Settings asks for a second tap before calling this.
 */
export async function rewriteToday(): Promise<GenerateResult> {
  await requireSession();
  return runBuild(true);
}
