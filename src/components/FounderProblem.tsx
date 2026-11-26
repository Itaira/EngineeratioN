"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { FounderResult } from "@/app/actions/founder";
import { Bidi } from "./cards/Bidi";
import { IconArrowRight, Spinner } from "./keynote/icons";
import { Luminous } from "./keynote/Luminous";
import { sectionDrawing } from "./keynote/objects";
import { AiLabel, FIELD, PILL_INK, Stated, TwoTone } from "./keynote/stage";
import { WordLight } from "./keynote/WordLight";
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
    <Link href="/ideas" className={`${PILL_INK} mt-7`}>
      See it in Ideas
      <IconArrowRight className="size-[18px]" />
    </Link>
  );
}

/**
 * The problem as a launch: the spark-gap object over an ember glow, its name as a statement, the
 * situation in two tones, and the question set apart as the thing to answer. Kept in the left column
 * on a wide screen, beside the answer.
 */
export function ProblemStage({ title, scenario, question }: Pick<Props, "title" | "scenario" | "question">) {
  return (
    <section className="relative">
      <div aria-hidden="true" className="relative -ml-8 h-[130px] w-[230px] lg:h-[170px] lg:w-[300px]">
        <span className="glow-pool breathe inset-x-[22%] inset-y-[18%] opacity-90" />
        <Luminous drawing={sectionDrawing("founder")} className="size-full" litClassName="power-on" />
      </div>
      <h1 dir="auto" className="mt-1 text-[clamp(42px,12.4vw,56px)] leading-[0.96] font-bold tracking-[-0.048em] text-balance lg:text-[68px]">
        <Stated text={title} />
      </h1>
      <p dir="auto" className="mt-5 max-w-[34ch] text-[17px] leading-[1.45] tracking-[-0.01em]">
        <TwoTone text={scenario} />
      </p>
      <div className="mt-9">
        {/* The arc of the spark gap, as a rule: the question is the gap to jump. */}
        <span aria-hidden="true" className="block h-[2px] w-14 rounded-full bg-founder shadow-[0_0_14px_2px_var(--color-founder)]" />
        <p dir="auto" className="mt-5 text-[clamp(28px,8.2vw,34px)] leading-[1.08] font-bold tracking-[-0.04em] text-balance">
          <Bidi text={question} />
        </p>
      </div>
    </section>
  );
}

/** Founder Mode's problem: the stage, one text box, and pushback lit word by word after he answers. */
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
    <div className="lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-x-24" style={accentStyle(SECTIONS.founder.accent)}>
      <ProblemStage title={title} scenario={scenario} question={question} />

      <div className="mt-10 lg:sticky lg:top-24 lg:mt-[170px]">
        {pushback !== null ? (
          <section aria-label="Pushback" className="relative">
            <span aria-hidden="true" className="glow-pool flare -top-10 -left-10 h-40 w-56 opacity-70" />
            <p className="relative flex items-center gap-3 font-mono text-[12px] tracking-tight text-founder">
              <span>Pushback</span>
              <AiLabel />
            </p>
            <div dir="auto" className="relative mt-3 flex flex-col gap-4 text-[20px] leading-[1.4] tracking-[-0.015em]">
              {pushback
                .split(/\n\s*\n/)
                .filter((p) => p.trim())
                .map((para, i) => (
                  <p key={i}>
                    <WordLight text={para.trim()} delay={i * 400} step={38} />
                  </p>
                ))}
            </div>
            <IdeasLink />
          </section>
        ) : answered ? (
          <section>
            <p className="text-[26px] leading-[1.1] font-semibold tracking-[-0.03em]">
              You already answered this one. <span className="tone-quiet">Your answer and the pushback are saved in Ideas.</span>
            </p>
            <IdeasLink />
          </section>
        ) : (
          <form onSubmit={send} className="flex flex-col gap-3">
            <label htmlFor="founder-answer" className="text-[15px] text-mute">
              Your answer
            </label>
            <textarea
              id="founder-answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              maxLength={MAX_ANSWER}
              rows={6}
              dir="auto"
              placeholder="Two lines is plenty. What would you do first?"
              className={`${FIELD} min-h-40 resize-none rounded-3xl p-5 leading-snug`}
            />
            <div className="flex min-h-5 items-start justify-between gap-3">
              <span aria-live="polite" className="text-[14px] leading-snug">
                {failure && (
                  <span role="alert" className="text-ink">
                    {failure}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-mono text-[12px] tracking-tight text-mute tabular-nums">
                {answer.length}/{MAX_ANSWER}
              </span>
            </div>
            <button type="submit" disabled={sending || !answer.trim()} className={`${PILL_INK} mt-2 self-start`}>
              {sending && <Spinner />}
              {sending ? "Thinking…" : "Get pushback"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
