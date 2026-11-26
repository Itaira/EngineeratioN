"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/require-session";
import { getTopic } from "@/lib/curriculum";
import { getProgress, requestTopic } from "@/lib/progress/service";
import { getStore } from "@/lib/store";

/**
 * "Teach me this tomorrow" on the Map: stores the topic as `requestedTopicId`, which the picker serves
 * as the next Spark. Only a topic never served can be requested (the picker skips a served one, so the
 * request would never be honoured); a lit or half-lit topic links to its lesson instead.
 */
export async function requestTopicAction(topicId: string): Promise<void> {
  await requireSession();
  if (typeof topicId !== "string" || !getTopic(topicId)) throw new Error("unknown topic");
  const store = getStore();
  if ((await getProgress(store)).topics[topicId]) throw new Error("topic already served");
  await requestTopic(store, topicId);
  revalidatePath("/map");
}
