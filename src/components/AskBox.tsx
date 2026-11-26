"use client";

import { useRef, useState, type FormEvent } from "react";
import { he } from "@/i18n/he";
import { Bidi, dirOf } from "./cards/Bidi";
import { IconAsk, IconClose } from "./keynote/icons";
import { AiLabel, FIELD } from "./keynote/stage";
import { PAUSE_MESSAGES } from "./pause-messages";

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
  ...PAUSE_MESSAGES,
  error: he.ask.error,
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
          className="press -ms-2 inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-medium text-mute transition-colors hover:text-ink"
        >
          <IconAsk className="size-[18px] text-[var(--accent)]" />
          {he.ask.open}
        </button>
      ) : (
        <section aria-label={he.ask.title} className="flex max-h-[45dvh] flex-col gap-3 rounded-[26px] bg-[#0b0b0c] p-4 pt-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-ink">{he.ask.title}</h2>
            <span className="flex items-center gap-2">
              {remaining !== null && !paused && <span className="text-[12px] text-mute">{he.ask.left(remaining)}</span>}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={he.ask.close}
                className="press -me-2 grid size-11 place-items-center rounded-full text-mute hover:text-ink"
              >
                <IconClose className="size-4" strokeWidth={1.8} />
              </button>
            </span>
          </div>

          {(messages.length > 0 || pending) && (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto select-text" aria-live="polite">
              {messages.map((m, i) =>
                m.role === "user" ? (
                  <p key={i} dir={dirOf(m.content)} className="text-[14px] text-mute">
                    <Bidi text={m.content} />
                  </p>
                ) : (
                  <div key={i}>
                    <p dir={dirOf(m.content)} className="text-[16px] leading-snug whitespace-pre-wrap text-ink">
                      <Bidi text={m.content} />
                    </p>
                    <AiLabel className="mt-1.5" />
                  </div>
                ),
              )}
              {pending && (
                <>
                  <p dir={dirOf(pending.question)} className="text-[14px] text-mute">
                    <Bidi text={pending.question} />
                  </p>
                  <p dir={dirOf(pending.answer)} className="text-[16px] leading-snug whitespace-pre-wrap text-ink">
                    {pending.answer ? <Bidi text={pending.answer} /> : <span className="text-mute">{he.common.thinking}</span>}
                  </p>
                  {pending.answer && <AiLabel className="-mt-1.5" />}
                </>
              )}
            </div>
          )}

          {problem && (
            <p role="alert" className={`text-[14px] ${problem === "error" ? "text-wrong" : "text-ink"}`}>
              {PROBLEM_TEXT[problem]}
            </p>
          )}
          {!problem && paused && (
            <p role="alert" className="text-[14px] text-ink">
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
                aria-label={he.ask.label}
                placeholder={he.ask.placeholder}
                className={`${FIELD} min-h-12 min-w-0 flex-1 resize-none px-3 py-2.5 text-[16px]`}
              />
              <button
                type="submit"
                disabled={!question.trim() || pending !== null}
                className="press h-12 shrink-0 rounded-full bg-ink px-5 text-[15px] font-semibold text-black disabled:opacity-40"
              >
                {he.ask.send}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
