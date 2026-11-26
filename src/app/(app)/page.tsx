import { generateNow } from "@/app/actions/drop";
import { TodayView } from "@/components/TodayView";
import { latestDrop, latestSparkBefore } from "@/lib/drop/read";
import { getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { israelDate } from "@/lib/time";

// Read the store on every request, and give "Generate now" (an action on this page) the same
// 300 seconds as the cron route.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function TodayPage() {
  const store = getStore();
  const today = israelDate();
  const [drop, progress] = await Promise.all([latestDrop(store, today), getProgress(store)]);
  // While today's Spark failed, offer the newest earlier one.
  const meanwhile = drop?.date === today && drop.spark.status === "failed" ? await latestSparkBefore(store, today) : null;
  return (
    <TodayView
      drop={drop}
      today={today}
      streak={progress.streak}
      completed={Object.keys(progress.completed)}
      generate={generateNow}
      meanwhile={meanwhile}
      lit={Object.values(progress.topics).filter((t) => t.done).length}
    />
  );
}
