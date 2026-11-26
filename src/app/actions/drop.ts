"use server";

import { revalidatePath } from "next/cache";
import { createClaudeAi } from "@/lib/ai/claude";
import { buildDropLocked } from "@/lib/drop/build-lock";
import { requireSession } from "@/lib/auth/require-session";
import { getStore } from "@/lib/store";

/** What the Today screen shows under the button; `null` means the page re-rendered with the result. */
export type GenerateResult = { message: string } | null;

/**
 * "Generate now": builds (or repairs) today's drop, then re-renders `/`. A second press while a
 * build for today is in flight starts nothing and only re-renders; so does a press once today's
 * drop has used its build runs (the retry limit, `MAX_BUILD_RUNS_PER_DATE`). Without an API key it returns a
 * plain message instead of throwing. Runs under the Today page's 300-second `maxDuration`.
 */
export async function generateNow(): Promise<GenerateResult> {
  await requireSession();
  if (!process.env.ANTHROPIC_API_KEY) return { message: "No API key is set yet" };

  const store = getStore();
  try {
    const run = await buildDropLocked({ ai: createClaudeAi(store, () => new Date()), store, now: new Date() });
    if (!run.ran) {
      return run.skipped === "build in progress"
        ? { message: "Already building today's drop. It will appear here when it's done." }
        : { message: "Today's drop has been retried the maximum number of times. It will try again tomorrow." };
    }
    return null;
  } catch (err) {
    console.error("generateNow failed", err);
    return { message: `Couldn't build the drop: ${err instanceof Error ? err.message : String(err)}` };
  } finally {
    revalidatePath("/");
  }
}
