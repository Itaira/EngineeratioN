import type { Ai } from "@/lib/ai/types";
import { QuestSchema, type Quest } from "@/lib/content/schema";
import { QUEST_SYSTEM, questUserPrompt } from "./prompts";

/** Model-facing: the quest without the fields code fills in. */
const QuestDraftSchema = QuestSchema.omit({ id: true, source: true });

const latinSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** A short stable hash (djb2, base 36), so a Hebrew title, which has no Latin letters to slug, still gets a stable id. */
function shortHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/**
 * The id slug. An ASCII title keeps its words (`build-a-bode-plotter`); a Hebrew one has no Latin
 * letters to slug, so it gets the hash of the whole title, after any Latin words it contains.
 */
function slug(title: string): string {
  const t = title.trim();
  if (!t) return "";
  const latin = latinSlug(t);
  return /^[\u0000-\u007f]*$/.test(t) ? latin : [latin, shortHash(t)].filter(Boolean).join("-");
}

/** This week's AI quest, tied to recent lessons; id is `ai/<slug of the title>`. */
export async function generateQuest(ai: Ai, recentLessonTitles: string[], existingTitles: string[]): Promise<Quest> {
  const draft = await ai.structured({
    kind: "drop",
    system: QUEST_SYSTEM,
    user: questUserPrompt(recentLessonTitles, existingTitles),
    schema: QuestDraftSchema,
  });
  const id = slug(draft.title);
  if (!id) throw new Error("quest has no title to build an id from");
  return { ...draft, id: `ai/${id}`, source: "ai" };
}
