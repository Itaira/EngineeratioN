"use server";

import { revalidatePath } from "next/cache";
import { generateNow, rewriteToday, type GenerateResult } from "@/app/actions/drop";
import { requireSession } from "@/lib/auth/require-session";
import { COURSES, getCourse } from "@/lib/curriculum";
import { getDrop, sectionStatuses, type SectionStatuses } from "@/lib/drop/read";
import { getProgress, updateSettings } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString, israelDate } from "@/lib/time";

export type RebuildResult = { message: string | null; sections: SectionStatuses | null };

/** "My courses": mandatory courses only (tracks and extras are never "current"). Duplicates are dropped. */
export async function saveCoursesAction(courseIds: string[]): Promise<void> {
  await requireSession();
  if (!Array.isArray(courseIds) || courseIds.length > COURSES.length) throw new Error("invalid courses");
  for (const id of courseIds) {
    if (typeof id !== "string" || getCourse(id)?.kind !== "mandatory") throw new Error("invalid course");
  }
  await updateSettings(getStore(), { currentCourseIds: [...new Set(courseIds)] });
  revalidatePath("/settings");
}

/**
 * "Where I am": per course he is taking now, a whole unit from 1 to the course's last (set today, it
 * then advances with the course) or null ("Use estimate"). Anything else throws and saves nothing.
 */
export async function saveMarkersAction(markers: Record<string, number | null>): Promise<void> {
  await requireSession();
  if (typeof markers !== "object" || markers === null || Array.isArray(markers)) throw new Error("invalid markers");
  const store = getStore();
  const current = new Set((await getProgress(store)).settings.currentCourseIds);
  for (const [id, unit] of Object.entries(markers)) {
    const course = getCourse(id);
    if (!course || !current.has(id)) throw new Error("not a current course");
    if (unit === null) continue;
    if (typeof unit !== "number" || !Number.isInteger(unit) || unit < 1 || unit > course.maxUnit) throw new Error("invalid unit");
  }
  await updateSettings(store, { markers });
  revalidatePath("/settings");
}

export async function saveSemesterStartAction(date: string): Promise<void> {
  await requireSession();
  if (typeof date !== "string" || !isDateString(date)) throw new Error("invalid date");
  await updateSettings(getStore(), { semesterStart: date });
  revalidatePath("/settings");
}

/**
 * "Today's drop": the same locked build as Today's "Generate now" (which also repairs a drop whose
 * sections failed, keeping the ones that are ok), then each section's status as stored afterwards.
 */
export async function rebuildTodayAction(): Promise<RebuildResult> {
  await requireSession();
  return withStatuses(await generateNow());
}

/**
 * "Rewrite today's drop": `rewriteToday()` (every section rebuilt, under the same lock and the same
 * four-a-day cap), then each section's status. Settings asks for a second tap before calling it.
 */
export async function rewriteTodayAction(): Promise<RebuildResult> {
  await requireSession();
  return withStatuses(await rewriteToday());
}

async function withStatuses(result: GenerateResult): Promise<RebuildResult> {
  revalidatePath("/settings");
  if (result) return { message: result.message, sections: null };
  return { message: null, sections: sectionStatuses(await getDrop(getStore(), israelDate())) };
}
