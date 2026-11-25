import type { Ai } from "@/lib/ai/types";
import { QuestSchema, type Quest } from "@/lib/content/schema";
import { QUEST_SYSTEM, questUserPrompt } from "./prompts";

/** Model-facing: the quest without the fields code fills in. */
const QuestDraftSchema = QuestSchema.omit({ id: true, source: true });

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** This week's AI quest, tied to recent lessons; id is `ai/<slug of the title>`. */
export async function generateQuest(ai: Ai, recentLessonTitles: string[], existingTitles: string[]): Promise<Quest> {
  const draft = await ai.structured({
    kind: "drop",
    system: QUEST_SYSTEM,
    user: questUserPrompt(recentLessonTitles, existingTitles),
    schema: QuestDraftSchema,
  });
  const id = slug(draft.title);
  if (!id) throw new Error("quest title has no letters or digits to build an id from");
  return { ...draft, id: `ai/${id}`, source: "ai" };
}
