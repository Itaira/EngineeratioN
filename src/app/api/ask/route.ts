import { requireSession } from "@/lib/auth/require-session";
import { onDemandGate } from "@/lib/ai/budget";
import { getAi, hasApiKey } from "@/lib/ai/server";
import { askMessages, askSystemPrompt, AskBodySchema } from "@/lib/ask/ask";
import type { Drop, Lesson } from "@/lib/content/schema";
import { getDrop } from "@/lib/drop/read";
import { getStore } from "@/lib/store";
import { israelDate } from "@/lib/time";

// Streams a model answer to a follow-up question about one lesson. See docs/app-ui.md ("Ask about this").
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function lessonIn(drop: Drop, section: "spark" | "wider" | "founder"): Lesson | null {
  if (section === "founder") {
    return drop.founder.status === "ok" && drop.founder.data.kind === "teardown" ? drop.founder.data.lesson : null;
  }
  const s = drop[section];
  return s.status === "ok" ? s.data : null;
}

export async function POST(request: Request): Promise<Response> {
  try {
    await requireSession();
  } catch {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }
  const body = AskBodySchema.safeParse(raw);
  if (!body.success) return Response.json({ error: "invalid body" }, { status: 400 });
  const { date, section, question, history } = body.data;

  const store = getStore();
  const drop = await getDrop(store, date);
  const lesson = drop && lessonIn(drop, section);
  if (!lesson) return Response.json({ error: "lesson not found" }, { status: 404 });

  const gate = await onDemandGate(store, israelDate());
  if (!gate.allowed) return Response.json({ reason: gate.reason }, { status: 429 });

  if (!hasApiKey()) return Response.json({ reason: "no-api-key" }, { status: 503 });

  const stream = getAi(store).stream({
    kind: "ask",
    system: askSystemPrompt(lesson),
    messages: askMessages(history, question),
  });
  return new Response(stream.pipeThrough(new TextEncoderStream()), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
