import { createHash, timingSafeEqual } from "node:crypto";
import { createClaudeAi } from "@/lib/ai/claude";
import { buildDropLocked } from "@/lib/drop/build-lock";
import { getStore } from "@/lib/store";

// Builds the day's drop. Called by the scheduler with `Authorization: Bearer ${CRON_SECRET}`;
// outside the passcode gate, so this check is the only lock. Builds under the shared build lock
// (src/lib/drop/build-lock.ts). See docs/daily-drop.md.

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Constant-time comparison: both sides are hashed to equal length first. */
function sameSecret(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 });

  const store = getStore();
  const run = await buildDropLocked({ ai: createClaudeAi(store, () => new Date()), store, now: new Date() });
  // Another build of today's drop (Generate now, the CLI, a retried cron) is still running, or
  // today's drop has used its build runs ("retry limit reached"). Nothing was built either way.
  if (!run.ran) return Response.json({ date: run.date, skipped: run.skipped });
  const drop = run.value;

  const statuses = {
    spark: drop.spark.status,
    wider: drop.wider.status,
    signal: drop.signal.status,
    founder: drop.founder.status,
  };
  const failed = (["spark", "wider", "signal", "founder"] as const).flatMap((k) => {
    const s = drop[k];
    return s.status === "failed" ? [`${k}: ${s.error}`] : [];
  });
  if (failed.length > 0) console.warn(`drop ${drop.date} has failed sections; re-run to repair. ${failed.join(" | ")}`);

  return Response.json({ date: drop.date, statuses, quest: drop.quest !== null });
}
