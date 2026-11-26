"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { FounderResult } from "@/app/actions/founder";
import { Bidi } from "./cards/Bidi";
import { PAUSE_MESSAGES } from "./pause-messages";
import { SECTIONS, accentStyle } from "./sections";

const MAX_ANSWER = 1000;

type Props = {
  title: string;
  scenario: string;
  question: string;
  /** True when he already answered this problem, so the form is not offered again. */
  answered: boolean;
  /** The `submitFounderAnswer` Server Action, bound to the date. */
  submit: (answer: string) => Promise<FounderResult>;
};

const FAILURE: Record<Extract<FounderResult, { ok: false }>["reason"], string> = {
  ...PAUSE_MESSAGES,
  error: "Couldn't get pushback just now. Your answer is still here, try again.",
  "already-answered": "You already answered this one. Your answer and its pushback are in Ideas.",
};

function IdeasLink() {
  return (
    <Link href="/ideas" className="press accent-solid mt-4 flex min-h-13 items-center justify-center rounded-full font-display text-[16px] font-bold">
      See it in Ideas
    </Link>
  );
}

/** Founder Mode's problem: a bold scenario and question, one text box, and pushback after he answers. */
export function FounderProblem({ title, scenario, question, answered, submit }: Props) {
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [pushback, setPushback] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (sending || !answer.trim()) return;
    setSending(true);
    setFailure(null);
    try {
      const result = await submit(answer);
      if (result.ok) setPushback(result.pushback);
      else setFailure(FAILURE[result.reason]);
    } catch {
      setFailure(FAILURE.error);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3" style={accentStyle(SECTIONS.founder.accent)}>
      <section className="tile p-5">
        <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Today&apos;s problem</p>
        <h1 dir="auto" className="mt-1 font-display text-[28px] leading-tight font-bold tracking-tight">
          <Bidi text={title} />
        </h1>
        <p dir="auto" className="mt-3 text-[16px] leading-snug text-ink/85">
          <Bidi text={scenario} />
        </p>
        <p dir="auto" className="mt-4 rounded-2xl bg-black/25 p-3.5 font-display text-[18px] leading-snug font-bold ring-1 ring-white/10">
          <Bidi text={question} />
        </p>
      </section>

      {pushback !== null ? (
        <section aria-label="Pushback" className="tile p-5">
          <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Pushback</p>
          <p dir="auto" className="mt-2 text-[16px] leading-snug whitespace-pre-wrap">
            <Bidi text={pushback} />
          </p>
          <IdeasLink />
        </section>
      ) : answered ? (
        <section className="tile p-5">
          <p className="text-[15px] font-semibold">You already answered this one. Your answer and the pushback are saved in Ideas.</p>
          <IdeasLink />
        </section>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-3">
          <label htmlFor="founder-answer" className="sr-only">
            Your answer
          </label>
          <textarea
            id="founder-answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={MAX_ANSWER}
            rows={5}
            dir="auto"
            placeholder="Two lines is plenty. What would you do first?"
            className="min-h-32 w-full resize-none rounded-card bg-white/[0.06] p-4 text-[16px] text-ink ring-1 ring-white/10 placeholder:text-ink/40 focus:ring-[var(--accent)] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-ink/50">
            <span aria-live="polite">{failure && <span role="alert" className="text-sm font-semibold text-ink/90">{failure}</span>}</span>
            <span className="tabular-nums">
              {answer.length}/{MAX_ANSWER}
            </span>
          </div>
          <button
            type="submit"
            disabled={sending || !answer.trim()}
            className="press accent-solid flex min-h-13 items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold disabled:opacity-50 disabled:shadow-none"
          >
            {sending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
            {sending ? "Thinking…" : "Get pushback"}
          </button>
        </form>
      )}
    </div>
  );
}
