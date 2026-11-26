"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/require-session";
import { QUEST_STATUSES, setQuestStatus, type QuestStatus } from "@/lib/quests/service";
import { getStore } from "@/lib/store";

const MAX_ID = 200;

/** One tap on a quest's status. Throws for an unknown id or a status other than todo, doing and done. */
export async function setQuestStatusAction(id: string, status: QuestStatus): Promise<void> {
  await requireSession();
  if (typeof id !== "string" || !id || id.length > MAX_ID) throw new Error("invalid quest id");
  if (!QUEST_STATUSES.includes(status)) throw new Error("invalid status");
  await setQuestStatus(getStore(), id, status);
  revalidatePath("/quests");
}
