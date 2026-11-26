import { notFound } from "next/navigation";
import { onDemandGate } from "@/lib/ai/budget";
import { completeLessonAction, flagCardAction } from "@/app/actions/lessons";
import { CardPlayer } from "@/components/cards/CardPlayer";
import type { Drop, Lesson } from "@/lib/content/schema";
import { getDrop } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { isDateString, israelDate } from "@/lib/time";

// Read the store on every request.
export const dynamic = "force-dynamic";

type LessonSection = "spark" | "wider" | "founder";
const isLessonSection = (s: string): s is LessonSection => s === "spark" || s === "wider" || s === "founder";

/** The section's lesson, or null when it failed or (founder) is a problem rather than a teardown. */
function lessonIn(drop: Drop, section: LessonSection): Lesson | null {
  if (section === "founder") {
    return drop.founder.status === "ok" && drop.founder.data.kind === "teardown" ? drop.founder.data.lesson : null;
  }
  const s = drop[section];
  return s.status === "ok" ? s.data : null;
}

/** `/lesson/<date>/<spark|wider|founder>`: plays that day's lesson. Anything else is a 404. */
export default async function LessonPage({ params }: PageProps<"/lesson/[date]/[section]">) {
  const { date, section } = await params;
  if (!isDateString(date) || !isLessonSection(section)) notFound();
  const store = getStore();
  const drop = await getDrop(store, date);
  const lesson = drop && lessonIn(drop, section);
  if (!lesson) notFound();
  const budget = await onDemandGate(store, israelDate());
  const gate = budget.allowed ? { remaining: budget.remainingToday } : { paused: budget.reason };

  return (
    <CardPlayer
      lesson={lesson}
      date={date}
      onComplete={completeLessonAction.bind(null, date, section)}
      onFlag={flagCardAction.bind(null, date, section)}
      ask={{ section, gate }}
    />
  );
}
