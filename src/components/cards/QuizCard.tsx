import type { CSSProperties } from "react";
import { he } from "@/i18n/he";
import type { Card } from "@/lib/content/schema";
import { TwoTone } from "../keynote/stage";
import { Bidi } from "./Bidi";

export type QuizCardData = Extract<Card, { type: "quiz" }>;

type OptionState = "open" | "correct" | "wrong" | "other";

const LINE: Record<OptionState, string> = {
  open: "text-ink hover:bg-white/[0.04]",
  correct: "text-ink",
  wrong: "text-ink/80",
  // Not chosen and not the answer: the text falls to half (4.9:1), its letter stays a readable grey.
  other: "text-ink/50",
};

function Mark({ state, letter }: { state: OptionState; letter: string }) {
  const base = "relative grid size-8 shrink-0 place-items-center text-[15px] font-medium";
  if (state === "correct")
    return (
      <span aria-hidden="true" className={`${base} text-correct`}>
        <span className="absolute inset-[-6px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-correct)_55%,transparent),transparent)]" />
        <svg viewBox="0 0 16 16" className="relative size-4">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  if (state === "wrong")
    return (
      <span aria-hidden="true" className={`${base} text-wrong`}>
        <svg viewBox="0 0 16 16" className="size-3.5">
          <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
    );
  return (
    <span aria-hidden="true" className={`${base} text-mute`}>
      {letter}
    </span>
  );
}

/**
 * A multiple-choice question as borderless lines. `answer` lives in the player so a revisited quiz
 * stays answered. Each option button's name is exactly its text. Once answered, the options lock, the
 * chosen and correct ones stay bright and the rest fall to 50% (`data-state`; the lowest that keeps them readable, 4.9:1), and the verdict takes
 * the question's place over a flare of light, with the explanation under it.
 */
export function QuizCard({
  card,
  answer,
  onAnswer,
}: {
  card: QuizCardData;
  answer: number | null;
  onAnswer: (option: number) => void;
}) {
  const answered = answer !== null;
  const right = answer === card.answerIndex;
  const stateOf = (i: number): OptionState =>
    !answered ? "open" : i === card.answerIndex ? "correct" : i === answer ? "wrong" : "other";

  return (
    <div className="flex min-h-full flex-col justify-center pb-2" style={answered ? ({ "--verdict": right ? "var(--color-correct)" : "var(--color-wrong)" } as CSSProperties) : undefined}>
      <p className="eyebrow">{he.lesson.eyebrow.quiz}</p>
      {/* The question and the verdict share one place: answering swaps one for the other. */}
      <div className="relative mt-3 grid">
        <h2
          className={`col-start-1 row-start-1 text-[clamp(25px,7.2vw,30px)] leading-[1.18] font-bold tracking-[-0.012em] text-balance transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${answered ? "-translate-y-2" : ""}`}
          style={{ opacity: answered ? 0 : 1 }}
          aria-hidden={answered ? true : undefined}
        >
          <Bidi text={card.question} />
        </h2>
        <div role="status" className="col-start-1 row-start-1 self-center">
          {answered && (
            <>
              <span aria-hidden="true" className="glow-pool flare -top-10 -start-10 h-40 w-64" style={{ "--accent": "var(--verdict)" } as CSSProperties} />
              <p className="rise relative text-[56px] leading-none font-extrabold tracking-[-0.025em]">
                {right ? he.lesson.quiz.correct : he.lesson.quiz.wrong}
                {!right && <span className="sr-only"> {he.lesson.quiz.answerIs} {card.options[card.answerIndex]}</span>}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
        {card.options.map((option, i) => {
          const state = stateOf(i);
          return (
            <button
              key={i}
              type="button"
              data-state={state}
              disabled={answered}
              onClick={() => onAnswer(i)}
              className={`press flex min-h-[60px] w-full items-center gap-3 py-3 pe-2 text-start text-[17px] leading-snug tracking-[-0.01em] shadow-[inset_0_-1px_0_rgb(255_255_255/0.08)] transition-[color,background-color] duration-500 disabled:cursor-default ${LINE[state]}`}
            >
              <Mark state={state} letter={he.lesson.quiz.letters[i] ?? String(i + 1)} />
              <span className="min-w-0 flex-1">
                <Bidi text={option} />
              </span>
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-5 min-h-6">
        {answered ? (
          <div className="rise" style={{ animationDelay: "120ms" }}>
            {/* The teaching, never folded away: its first sentence in white, the rest in grey, at reading
                size. Read once, as written, from the plain copy; the two-tone one is what is seen. */}
            <p className="sr-only">
              {card.explanation}
            </p>
            <p aria-hidden="true" className="text-[18px] leading-[1.42] tracking-[-0.01em] text-pretty">
              <TwoTone text={card.explanation} />
            </p>
          </div>
        ) : (
          <p className="text-[13px] text-mute">{he.lesson.quiz.pick}</p>
        )}
      </div>
    </div>
  );
}
