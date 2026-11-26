"use client";

import { useRef, useState, type FormEvent } from "react";
import { Bidi } from "./cards/Bidi";

export type AskGate = { remaining: number } | { paused: "daily-cap" | "monthly-ceiling" };

type AskBoxProps = {
  date: string;
  section: "spark" | "wider" | "founder";
  /** The on-demand budget as the server saw it when the page rendered. */
  gate: AskGate;
};

type Message = { role: "user" | "assistant"; content: string };
type Problem = "daily-cap" | "monthly-ceiling" | "no-api-key" | "error";

const MAX_QUESTION = 500;
/** What /api/ask accepts: it keeps the last six messages anyway, and each may be at most 2,000 characters. */
const HISTORY_SENT = 6;
const MAX_HISTORY_CONTENT = 2000;

const PROBLEM_TEXT: Record<Problem, string> = {
  "daily-cap": "You've used today's 30 questions",
  "monthly-ceiling": "Paused until next month to stay under your $15 limit",
  "no-api-key": "No API key is set yet",
  error: "Couldn't get an answer. Try again in a moment.",
};

/**
 * "Ask about this": a collapsed button that opens a question box. The answer streams in from /api/ask.
 * The back-and-forth lives in this component only; leaving the lesson forgets it.
 */
export function AskBox({ date, section, gate }: AskBoxProps) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState<{ question: string; answer: string } | null>(null);
  const [remaining, setRemaining] = useState<number | null>("remaining" in gate ? gate.remaining : null);
  const [problem, setProblem] = useState<Problem | null>("paused" in gate ? gate.paused : null);
  const busy = useRef(false);

  const paused = problem === "daily-cap" || problem === "monthly-ceiling" || (remaining !== null && remaining <= 0);
  const pauseReason: Problem = problem === "monthly-ceiling" ? "monthly-ceiling" : "daily-cap";

  async function send(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy.current || paused) return;
    busy.current = true;
    setProblem(null);
    setPending({ question: q, answer: "" });
    let answer = "";
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, section, question: q, history: messages.slice(-HISTORY_SENT).map((m) => ({ ...m, content: m.content.slice(0, MAX_HISTORY_CONTENT) })) }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { reason?: string } | null;
        if (res.status === 429 && (body?.reason === "daily-cap" || body?.reason === "monthly-ceiling")) setProblem(body.reason);
        else if (res.status === 503) setProblem("no-api-key");
        else setProblem("error");
        setPending(null);
        return;
      }
      if (!res.body) throw new Error("no body");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += value;
        setPending({ question: q, answer });
      }
      if (!answer.trim()) throw new Error("empty answer");
      setMessages((m) => [...m, { role: "user", content: q }, { role: "assistant", content: answer }]);
      setRemaining((n) => (n === null ? n : Math.max(n - 1, 0)));
      setQuestion("");
      setPending(null);
    } catch {
      setProblem("error");
      setPending(null);
    } finally {
      busy.current = false;
    }
  }

  return (
    <div data-no-swipe className="mt-3 shrink-0">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] font-display text-[15px] font-bold text-ink ring-1 ring-white/10 transition-colors hover:bg-white/10"
        >
          <span aria-hidden="true">💬</span>
          Ask about this
        </button>
      ) : (
        <section aria-label="Ask about this" className="tile flex max-h-[45dvh] flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Ask about this</h2>
            <span className="flex items-center gap-2">
              {remaining !== null && !paused && <span className="chip rounded-full px-2.5 py-1 text-xs font-semibold">{remaining} left today</span>}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close questions"
                className="press -mr-2 grid size-9 place-items-center rounded-full text-ink/60 hover:bg-white/5 hover:text-ink"
              >
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </span>
          </div>

          {(messages.length > 0 || pending) && (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto select-text" aria-live="polite">
              {messages.map((m, i) => (
                <p key={i} dir="auto" className={m.role === "user" ? "text-sm font-semibold text-ink/60" : "text-[15px] leading-snug whitespace-pre-wrap text-ink"}>
                  <Bidi text={m.content} />
                </p>
              ))}
              {pending && (
                <>
                  <p dir="auto" className="text-sm font-semibold text-ink/60">
                    <Bidi text={pending.question} />
                  </p>
                  <p dir="auto" className="text-[15px] leading-snug whitespace-pre-wrap text-ink">
                    {pending.answer ? <Bidi text={pending.answer} /> : <span className="text-ink/50">Thinking…</span>}
                  </p>
                </>
              )}
            </div>
          )}

          {problem && (
            <p role="alert" className={`text-sm font-semibold ${problem === "error" ? "text-[var(--color-wrong)]" : "text-ink/80"}`}>
              {PROBLEM_TEXT[problem]}
            </p>
          )}
          {!problem && paused && (
            <p role="alert" className="text-sm font-semibold text-ink/80">
              {PROBLEM_TEXT[pauseReason]}
            </p>
          )}

          {!paused && problem !== "no-api-key" && (
            <form onSubmit={send} className="flex items-end gap-2">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={MAX_QUESTION}
                rows={2}
                dir="auto"
                aria-label="Your question"
                placeholder="What are you wondering?"
                className="min-h-12 min-w-0 flex-1 resize-none rounded-2xl bg-white/[0.06] px-3 py-2.5 text-[15px] text-ink ring-1 ring-white/10 placeholder:text-ink/40 focus:ring-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!question.trim() || pending !== null}
                className="press accent-solid h-12 shrink-0 rounded-full px-5 font-display text-[15px] font-bold disabled:opacity-40 disabled:shadow-none"
              >
                Ask
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
