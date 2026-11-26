"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/require-session";
import type { SectionId } from "@/lib/content/schema";
import { completeLesson } from "@/lib/progress/service";
import { currentStreak } from "@/lib/progress/streak";
import { getStore, KEYS } from "@/lib/store";
import { isDateString, israelDate } from "@/lib/time";

/** One "this card looks wrong" report, stored in the `flags` list. */
export type CardFlag = { date: string; section: SectionId; cardIndex: number; at: string };

const SECTION_IDS: readonly string[] = ["spark", "wider", "signal", "founder"] satisfies SectionId[];

// Arguments arrive from the client, so they are checked here, not trusted from the types.
function checkLessonRef(date: unknown, section: unknown): void {
  if (typeof date !== "string" || !isDateString(date)) throw new Error("invalid date");
  if (typeof section !== "string" || !SECTION_IDS.includes(section)) throw new Error("invalid section");
}

/**
 * Marks the lesson done (idempotent: a second call changes nothing) and re-renders Today.
 * Returns the streak as it stands today, for the player's celebration.
 */
export async function completeLessonAction(date: string, section: SectionId): Promise<{ streak: number }> {
  await requireSession();
  checkLessonRef(date, section);
  const today = israelDate();
  const progress = await completeLesson(getStore(), { date, section, today });
  revalidatePath("/");
  return { streak: currentStreak(progress.streak, today) };
}

/** Appends a flag for one card to `KEYS.flags`. Flagging the same card again is ignored. */
export async function flagCardAction(date: string, section: SectionId, cardIndex: number): Promise<void> {
  await requireSession();
  checkLessonRef(date, section);
  if (typeof cardIndex !== "number" || !Number.isInteger(cardIndex) || cardIndex < 0) {
    throw new Error("invalid card index");
  }
  const at = new Date().toISOString();
  await getStore().update<CardFlag[]>(KEYS.flags, (current) => {
    const flags = current ?? [];
    const same = (f: CardFlag) => f.date === date && f.section === section && f.cardIndex === cardIndex;
    return flags.some(same) ? flags : [...flags, { date, section, cardIndex, at }];
  });
}
