import { SEED_QUESTS } from "@/data/quests";
import type { Quest } from "@/lib/content/schema";
import { KEYS, type Store } from "@/lib/store";

export type QuestStatus = "todo" | "doing" | "done";
export type QuestState = { status: Record<string, QuestStatus>; aiQuests: Quest[] };
export type QuestWithStatus = Quest & { status: QuestStatus };

export const QUEST_STATUSES: readonly QuestStatus[] = ["todo", "doing", "done"];

const emptyState = (): QuestState => ({ status: {}, aiQuests: [] });

async function readState(store: Store): Promise<QuestState> {
  return { ...emptyState(), ...(await store.get<QuestState>(KEYS.quests)) };
}

/** Prepends a model-written quest. A quest whose id is already stored is not added twice, so a re-run is safe. */
export async function addAiQuest(store: Store, quest: Quest): Promise<void> {
  await store.update<QuestState>(KEYS.quests, (current) => {
    const state = { ...emptyState(), ...current };
    if (state.aiQuests.some((q) => q.id === quest.id)) return state;
    return { ...state, aiQuests: [quest, ...state.aiQuests] };
  });
}

/** AI quests first (newest first, as stored), then the seed quests in file order; a quest never touched is `todo`. */
export async function listQuests(store: Store): Promise<QuestWithStatus[]> {
  const state = await readState(store);
  return [...state.aiQuests, ...SEED_QUESTS].map((q) => ({ ...q, status: state.status[q.id] ?? "todo" }));
}

/** Throws "quest not found" for an id that is neither a seed quest nor a stored AI quest, and "invalid status" for anything but the three. */
export async function setQuestStatus(store: Store, id: string, status: QuestStatus): Promise<void> {
  if (!QUEST_STATUSES.includes(status)) throw new Error("invalid status");
  await store.update<QuestState>(KEYS.quests, (current) => {
    const state = { ...emptyState(), ...current };
    const known = SEED_QUESTS.some((q) => q.id === id) || state.aiQuests.some((q) => q.id === id);
    if (!known) throw new Error("quest not found");
    return { ...state, status: { ...state.status, [id]: status } };
  });
}

/** The resume line of every done quest, in list order. */
export async function resumeBullets(store: Store): Promise<string[]> {
  return (await listQuests(store)).filter((q) => q.status === "done").map((q) => q.resumeBullet);
}
