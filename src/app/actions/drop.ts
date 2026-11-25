"use server";

import { revalidatePath } from "next/cache";
import { createClaudeAi } from "@/lib/ai/claude";
import { buildDrop } from "@/lib/drop/build";
import { withBuildLock } from "@/lib/drop/build-lock";
import { requireSession } from "@/lib/auth/require-session";
import { getStore } from "@/lib/store";
import { israelDate } from "@/lib/time";

/** What the Today screen shows under the button; `null` means the page re-rendered with the result. */
export type GenerateResult = { message: string } | null;

/**
 * "Generate now": builds (or repairs) today's drop, then re-renders `/`. A second press while a
 * build for today is in flight starts nothing and only re-renders. Without an API key it returns a
 * plain message instead of throwing. Runs under the Today page's 300-second `maxDuration`.
 */
export async function generateNow(): Promise<GenerateResult> {
  await requireSession();
  if (!process.env.ANTHROPIC_API_KEY) return { message: "No API key is set yet" };

  const store = getStore();
  const now = new Date();
  try {
    const run = await withBuildLock(store, israelDate(now), Date.now, () =>
      buildDrop({ ai: createClaudeAi(store, () => new Date()), store, now }),
    );
    if (!run.ran) return { message: "Already building today's drop. It will appear here when it's done." };
    return null;
  } catch (err) {
    console.error("generateNow failed", err);
    return { message: `Couldn't build the drop: ${err instanceof Error ? err.message : String(err)}` };
  } finally {
    revalidatePath("/");
  }
}
