"use server";

import { revalidatePath } from "next/cache";
import { onDemandGate } from "@/lib/ai/budget";
import { getAi, hasApiKey } from "@/lib/ai/server";
import { STRESS_TEST_SYSTEM, StressTestSchema, stressTestUser } from "@/lib/ask/stress-test";
import { requireSession } from "@/lib/auth/require-session";
import { addFeedback, addIdea, deleteIdea, listIdeas, updateIdea, type Idea } from "@/lib/ideas/service";
import { getStore } from "@/lib/store";
import { israelDate } from "@/lib/time";

export type StressTestResult =
  | { ok: true; text: string }
  | { ok: false; reason: "daily-cap" | "monthly-ceiling" | "no-api-key" | "error" };

const MAX_TITLE = 120;
const MAX_BODY = 4000;
const MAX_ID = 100;

/** A trimmed, non-empty title of at most 120 characters and a body of at most 4,000; anything else throws. */
function checkIdea(title: unknown, body: unknown): { title: string; body: string } {
  if (typeof title !== "string" || typeof body !== "string") throw new Error("invalid idea");
  const t = title.trim();
  const b = body.trim();
  if (!t || t.length > MAX_TITLE || b.length > MAX_BODY) throw new Error("invalid idea");
  return { title: t, body: b };
}

function checkId(id: unknown): string {
  if (typeof id !== "string" || !id || id.length > MAX_ID) throw new Error("invalid id");
  return id;
}

async function changed(): Promise<Idea[]> {
  revalidatePath("/ideas");
  return listIdeas(getStore());
}

/** Each change returns the whole list, newest first, so the notebook re-renders from what is stored. */
export async function createIdeaAction(title: string, body: string): Promise<Idea[]> {
  await requireSession();
  const idea = checkIdea(title, body);
  await addIdea(getStore(), { ...idea, source: "manual", now: new Date() });
  return changed();
}

export async function updateIdeaAction(id: string, title: string, body: string): Promise<Idea[]> {
  await requireSession();
  const ideaId = checkId(id);
  await updateIdea(getStore(), ideaId, checkIdea(title, body));
  return changed();
}

export async function deleteIdeaAction(id: string): Promise<Idea[]> {
  await requireSession();
  await deleteIdea(getStore(), checkId(id));
  return changed();
}

/**
 * "Stress-test": pushback on who the customer is, why now and the hardest part, ending with the one
 * thing to test first. Spends one on-demand call, so it is gated; on success the text is saved as the
 * idea's newest feedback. A failed (or empty) model answer saves nothing.
 */
export async function stressTestIdea(id: string): Promise<StressTestResult> {
  await requireSession();
  const ideaId = checkId(id);
  const store = getStore();
  const idea = (await listIdeas(store)).find((i) => i.id === ideaId);
  if (!idea) throw new Error("idea not found");

  const gate = await onDemandGate(store, israelDate());
  if (!gate.allowed) return { ok: false, reason: gate.reason };
  if (!hasApiKey()) return { ok: false, reason: "no-api-key" };

  let text: string;
  try {
    ({ text } = await getAi(store).structured({
      kind: "stress-test",
      system: STRESS_TEST_SYSTEM,
      user: stressTestUser(idea),
      schema: StressTestSchema,
      maxTokens: 1000,
    }));
    text = text.trim();
    if (!text) throw new Error("empty stress-test answer");
  } catch (err) {
    console.error("stress-test failed", err);
    return { ok: false, reason: "error" };
  }

  await addFeedback(store, idea.id, text, new Date());
  revalidatePath("/ideas");
  return { ok: true, text };
}
