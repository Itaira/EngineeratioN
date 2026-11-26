import { AiOutputError, type Ai } from "@/lib/ai/types";
import { LessonDraftSchema, LessonSchema, type Card, type Lesson, type LessonDraft } from "@/lib/content/schema";
import { validateLesson } from "@/lib/content/validate";
import { clampParams } from "@/lib/widgets/registry";
import { factCheck } from "./factcheck";
import { samplePlot } from "./plot";
import { lessonSystemPrompt, lessonUserPrompt, retryNote } from "./prompts";

export type LessonSpec = {
  section: "spark" | "wider" | "founder";
  /** Shown above the lesson: the course name, the Wider World domain, or the company. */
  label: string;
  topicId: string | null;
  /** Everything specific to this lesson: topic, Hebrew terms, titles to avoid. */
  brief: string;
  requireHebrew: boolean;
  /** Names of the courses he is taking now, for the reader description in the system prompt. */
  currentCourses: string[];
};

/** validateLesson plus a trial sampling of every plot, so an unplottable curve also triggers the retry. */
function check(draft: LessonDraft, spec: LessonSpec): string[] {
  const errors = validateLesson(draft, { requireHebrew: spec.requireHebrew });
  draft.cards.forEach((card, i) => {
    if (card.type !== "visual" || card.visual.kind !== "plot") return;
    const v = card.visual;
    try {
      samplePlot(v.expr, v.xMin, v.xMax);
    } catch (e) {
      errors.push(`plot cannot be drawn (card ${i + 1}): ${e instanceof Error ? e.message : String(e)}`);
    }
  });
  return errors;
}

/** Fills plot points and rebuilds widget params so every parameter is present and in range. */
function finishCard(card: Card): Card {
  if (card.type !== "visual") return card;
  const v = card.visual;
  if (v.kind === "plot") return { ...card, visual: { ...v, points: samplePlot(v.expr, v.xMin, v.xMax) } };
  if (v.kind === "widget") {
    const params = Object.entries(clampParams(v.widgetId, v.params)).map(([name, value]) => ({ name, value }));
    return { ...card, visual: { ...v, params } };
  }
  return card;
}

/**
 * One attempt, then one retry if the lesson breaks a rule or the reply is not usable JSON.
 * Throws if the retry is still invalid.
 */
async function firstValidDraft(
  ask: (message: string) => Promise<LessonDraft>,
  user: string,
  spec: LessonSpec,
): Promise<LessonDraft> {
  let rejected: LessonDraft | null = null;
  let errors: string[];
  try {
    rejected = await ask(user);
    errors = check(rejected, spec);
    if (errors.length === 0) return rejected;
  } catch (e) {
    if (!(e instanceof AiOutputError)) throw e;
    errors = [e.message];
  }
  const retried = await ask(user + retryNote(errors, rejected));
  const stillWrong = check(retried, spec);
  if (stillWrong.length > 0) {
    throw new Error(`${spec.section} lesson still invalid after one retry: ${stillWrong.join("; ")}`);
  }
  return retried;
}

/**
 * Writes one lesson: generate, validate (one retry with the errors), fact-check, re-validate,
 * then fill plots and clamp widgets. Throws only if the retry is still invalid.
 */
export async function generateLesson(ai: Ai, spec: LessonSpec): Promise<Lesson> {
  const system = lessonSystemPrompt(spec.section, spec.currentCourses);
  const user = lessonUserPrompt(spec.brief);
  // "json" mode: the lesson schema is too large for the API to compile into a strict output format.
  const ask = (message: string): Promise<LessonDraft> =>
    ai.structured({ kind: "drop", system, user: message, schema: LessonDraftSchema, mode: "json" });

  let draft = await firstValidDraft(ask, user, spec);

  let corrections = 0;
  try {
    // Each correction is kept only if the lesson still passes every rule after it.
    const checked = await factCheck(ai, draft, (candidate) => check(candidate, spec).length === 0);
    draft = checked.draft;
    corrections = checked.corrections;
  } catch (e) {
    // A failed check must not lose a valid lesson.
    const why = e instanceof Error ? e.message : String(e);
    console.warn(`fact-check failed, keeping the unchecked ${spec.section} lesson: ${why}`);
  }

  return LessonSchema.parse({
    section: spec.section,
    label: spec.label,
    topicId: spec.topicId,
    corrections,
    title: draft.title,
    teaser: draft.teaser,
    minutes: draft.minutes,
    cards: draft.cards.map(finishCard),
  });
}
