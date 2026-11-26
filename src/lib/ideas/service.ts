import { KEYS, type Store } from "@/lib/store";

export type Idea = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  source: "manual" | "founder";
  feedback: { at: string; text: string }[];
};

const MAX_TITLE = 120;
const MAX_BODY = 4000;

/** Trimmed and capped; a title that is empty after trimming is refused. */
function cleanTitle(s: string): string {
  const title = s.trim().slice(0, MAX_TITLE);
  if (!title) throw new Error("title is required");
  return title;
}
const cleanBody = (s: string) => s.slice(0, MAX_BODY);

/** Applies `fn` to the idea with this id, through store.update so concurrent writes never lose each other. */
async function change(store: Store, id: string, fn: (idea: Idea) => Idea): Promise<Idea> {
  let result: Idea | undefined;
  await store.update<Idea[]>(KEYS.ideas, (current) => {
    result = undefined; // re-run safe: the cloud store may call this again with a fresher list
    const ideas = current ?? [];
    if (!ideas.some((i) => i.id === id)) throw new Error("idea not found");
    return ideas.map((i) => (i.id === id ? (result = fn(i)) : i));
  });
  return result as Idea;
}

/** Stored oldest first; this returns them newest first. */
export async function listIdeas(store: Store): Promise<Idea[]> {
  return [...((await store.get<Idea[]>(KEYS.ideas)) ?? [])].reverse();
}

export async function addIdea(
  store: Store,
  a: { title: string; body: string; source: Idea["source"]; now: Date },
): Promise<Idea> {
  const idea: Idea = {
    id: crypto.randomUUID(),
    title: cleanTitle(a.title),
    body: cleanBody(a.body),
    createdAt: a.now.toISOString(),
    source: a.source,
    feedback: [],
  };
  await store.update<Idea[]>(KEYS.ideas, (current) => [...(current ?? []), idea]);
  return idea;
}

export function updateIdea(store: Store, id: string, patch: { title?: string; body?: string }): Promise<Idea> {
  return change(store, id, (i) => ({
    ...i,
    title: patch.title === undefined ? i.title : cleanTitle(patch.title),
    body: patch.body === undefined ? i.body : cleanBody(patch.body),
  }));
}

export async function deleteIdea(store: Store, id: string): Promise<void> {
  await store.update<Idea[]>(KEYS.ideas, (current) => {
    const ideas = current ?? [];
    if (!ideas.some((i) => i.id === id)) throw new Error("idea not found");
    return ideas.filter((i) => i.id !== id);
  });
}

export function addFeedback(store: Store, id: string, text: string, now: Date): Promise<Idea> {
  return change(store, id, (i) => ({ ...i, feedback: [...i.feedback, { at: now.toISOString(), text }] }));
}
