import { z } from "zod";
import type { Ai } from "@/lib/ai/types";
import type { Card, LessonDraft } from "@/lib/content/schema";
import { FACTCHECK_SYSTEM, factCheckUserPrompt } from "./prompts";

/** Model-facing: every field required, no optionals, tuples, records or length limits. */
const CorrectionsSchema = z.object({
  corrections: z.array(
    z.object({ cardIndex: z.number(), field: z.string(), newValue: z.string(), reason: z.string() }),
  ),
});

/** The only string fields a correction may touch, per card type. */
const CORRECTABLE: Partial<Record<Card["type"], readonly string[]>> = {
  hook: ["text"],
  idea: ["title", "text", "formula"],
  analogy: ["text"],
  realworld: ["title", "text"],
  quiz: ["question", "explanation"],
  visual: ["caption", "visual.value", "visual.label"],
};

/**
 * Applies one correction to a cloned card. Returns false when it does not apply: an unknown
 * field, a field the card type does not have, a field that is not currently a string
 * (a null formula is not filled in), or a value that is already the same.
 */
function apply(card: Card, field: string, newValue: string): boolean {
  if (!CORRECTABLE[card.type]?.includes(field)) return false;
  let target: Record<string, unknown> = card;
  let key = field;
  if (field.startsWith("visual.")) {
    if (card.type !== "visual" || card.visual.kind !== "stat") return false;
    target = card.visual;
    key = field.slice("visual.".length);
  }
  if (typeof target[key] !== "string" || target[key] === newValue) return false;
  target[key] = newValue;
  return true;
}

/** One fact-check call; returns a corrected copy of the draft and how many corrections applied. */
export async function factCheck(ai: Ai, draft: LessonDraft): Promise<{ draft: LessonDraft; corrections: number }> {
  const result = await ai.structured({
    kind: "factcheck",
    system: FACTCHECK_SYSTEM,
    user: factCheckUserPrompt(draft),
    schema: CorrectionsSchema,
  });

  const out = structuredClone(draft);
  let applied = 0;
  for (const c of result.corrections) {
    if (!Number.isInteger(c.cardIndex) || c.cardIndex < 0 || c.cardIndex >= out.cards.length) continue;
    if (apply(out.cards[c.cardIndex], c.field, c.newValue)) applied++;
  }
  return { draft: out, corrections: applied };
}
