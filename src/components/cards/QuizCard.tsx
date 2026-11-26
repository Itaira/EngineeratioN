import type { Card } from "@/lib/content/schema";
import { Bidi } from "./Bidi";

export type QuizCardData = Extract<Card, { type: "quiz" }>;

type OptionState = "open" | "correct" | "wrong" | "other";

const OPTION_STYLE: Record<OptionState, string> = {
  open: "bg-white/[0.05] ring-white/10 hover:bg-white/[0.09]",
  correct: "bg-[color-mix(in_oklab,var(--color-right)_16%,transparent)] ring-[var(--color-right)] text-ink",
  wrong: "bg-[color-mix(in_oklab,var(--color-wrong)_16%,transparent)] ring-[var(--color-wrong)] text-ink",
  other: "bg-white/[0.03] ring-white/[0.06] text-ink/45",
};

function Mark({ state, letter }: { state: OptionState; letter: string }) {
  const base = "grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold";
  if (state === "correct") return <span aria-hidden="true" className={`${base} bg-[var(--color-right)] text-bg`}>✓</span>;
  if (state === "wrong") return <span aria-hidden="true" className={`${base} bg-[var(--color-wrong)] text-bg`}>✕</span>;
  return (
    <span aria-hidden="true" className={`${base} bg-white/[0.08] text-ink/60`}>
      {letter}
    </span>
  );
}

/**
 * A multiple-choice question. `answer` lives in the player so a revisited quiz stays answered.
 * Each option button's name is exactly its text. Once answered, the options lock, the chosen and the
 * correct ones are marked (`data-state`), and the explanation appears.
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
    <div>
      <h2 dir="auto" className="font-display text-[24px] leading-[1.2] font-bold tracking-tight text-balance">
        <Bidi text={card.question} />
      </h2>
      <div className="mt-5 flex flex-col gap-2.5">
        {card.options.map((option, i) => {
          const state = stateOf(i);
          return (
            <button
              key={i}
              type="button"
              data-state={state}
              disabled={answered}
              onClick={() => onAnswer(i)}
              className={`press flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[16px] leading-snug font-medium ring-1 transition-colors disabled:cursor-default ${OPTION_STYLE[state]}`}
            >
              <Mark state={state} letter={String.fromCharCode(65 + i)} />
              <span dir="auto" className="min-w-0 flex-1">
                <Bidi text={option} />
              </span>
            </button>
          );
        })}
      </div>
      <div role="status" className="mt-5">
        {answered ? (
          <div className="rise">
            <p className={`font-display text-lg font-bold ${right ? "text-[var(--color-right)]" : "text-[var(--color-wrong)]"}`}>
              {right ? "Correct!" : "Not quite"}
              {!right && <span className="sr-only"> The answer is: {card.options[card.answerIndex]}</span>}
            </p>
            <p dir="auto" className="mt-1.5 text-[16px] leading-relaxed text-ink/80">
              <Bidi text={card.explanation} />
            </p>
          </div>
        ) : (
          <p className="text-sm text-ink/45">Pick an answer to continue.</p>
        )}
      </div>
    </div>
  );
}
