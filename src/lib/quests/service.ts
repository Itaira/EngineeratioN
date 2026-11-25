import type { Quest } from "@/lib/content/schema";
import { KEYS, type Store } from "@/lib/store";

// Task 16 adds the rest of this file (seed quests, listing, status changes, resume bullets).

export type QuestStatus = "todo" | "doing" | "done";
export type QuestState = { status: Record<string, QuestStatus>; aiQuests: Quest[] };

const emptyState = (): QuestState => ({ status: {}, aiQuests: [] });

/** Prepends a model-written quest. A quest whose id is already stored is not added twice, so a re-run is safe. */
export async function addAiQuest(store: Store, quest: Quest): Promise<void> {
  await store.update<QuestState>(KEYS.quests, (current) => {
    const state = { ...emptyState(), ...current };
    if (state.aiQuests.some((q) => q.id === quest.id)) return state;
    return { ...state, aiQuests: [quest, ...state.aiQuests] };
  });
}
