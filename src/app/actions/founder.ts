"use server";

import { revalidatePath } from "next/cache";
import { onDemandGate } from "@/lib/ai/budget";
import { getAi, hasApiKey } from "@/lib/ai/server";
import { FOUNDER_PUSHBACK_SYSTEM, founderPushbackUser, MAX_FOUNDER_ANSWER, PushbackSchema } from "@/lib/ask/founder";
import { requireSession } from "@/lib/auth/require-session";
import { getDrop } from "@/lib/drop/read";
import { addFeedback, addIdea, listIdeas } from "@/lib/ideas/service";
import { completeLesson, getProgress } from "@/lib/progress/service";
import { getStore } from "@/lib/store";
import { isDateString, israelDate } from "@/lib/time";

export type FounderResult =
  | { ok: true; pushback: string }
  | { ok: false; reason: "daily-cap" | "monthly-ceiling" | "no-api-key" | "error" | "already-answered" };

/**
 * Founder Mode: his answer to today's problem gets pushback from the model. Spends one on-demand call,
 * so it is gated. On success the answer is saved as an idea (with the pushback as its first feedback)
 * and the Founder section is completed. If the model call fails nothing is saved. Once the section
 * is complete, a repeat (a second tab, a resent request) calls no model and saves nothing: it returns
 * the pushback stored on that day's idea, or `already-answered` if he has deleted the idea.
 */
export async function submitFounderAnswer(date: string, answer: string): Promise<FounderResult> {
  await requireSession();
  if (typeof date !== "string" || !isDateString(date)) throw new Error("invalid date");
  if (typeof answer !== "string") throw new Error("invalid answer");
  const text = answer.trim();
  if (!text || text.length > MAX_FOUNDER_ANSWER) throw new Error("invalid answer");

  const store = getStore();
  const drop = await getDrop(store, date);
  if (!drop || drop.founder.status !== "ok" || drop.founder.data.kind !== "problem") throw new Error("no founder problem for that date");
  const problem = drop.founder.data;

  if ((await getProgress(store)).completed[`${date}:founder`]) {
    // Newest first: the founder idea saved for this problem holds its pushback as the first feedback.
    const idea = (await listIdeas(store)).find((i) => i.source === "founder" && i.title === problem.title && i.feedback.length > 0);
    return idea ? { ok: true, pushback: idea.feedback[0].text } : { ok: false, reason: "already-answered" };
  }

  const gate = await onDemandGate(store, israelDate());
  if (!gate.allowed) return { ok: false, reason: gate.reason };
  if (!hasApiKey()) return { ok: false, reason: "no-api-key" };

  let pushback: string;
  try {
    ({ pushback } = await getAi(store).structured({
      kind: "founder-pushback",
      system: FOUNDER_PUSHBACK_SYSTEM,
      user: founderPushbackUser(problem, text),
      schema: PushbackSchema,
      maxTokens: 4000,
    }));
  } catch (err) {
    console.error("founder pushback failed", err);
    return { ok: false, reason: "error" };
  }

  const now = new Date();
  const idea = await addIdea(store, { title: problem.title, body: text, source: "founder", now });
  await addFeedback(store, idea.id, pushback, now);
  const today = israelDate(now);
  await completeLesson(store, { date, section: "founder", today });
  revalidatePath("/");
  return { ok: true, pushback };
}
