"use client";

import { useId, useRef, type ReactNode } from "react";
import { he } from "@/i18n/he";
import { deeperUrl } from "@/lib/content/links";
import type { Card, Lesson } from "@/lib/content/schema";
import { Luminous } from "../keynote/Luminous";
import { WordLight, statement } from "../keynote/WordLight";
import { useLaunchArrival } from "../keynote/launch";
import { approxDrawing } from "../keynote/geometry";
import { sectionDrawing } from "../keynote/objects";
import { useOffscreen } from "../keynote/useOffscreen";
import { VisualView } from "../visuals/VisualView";
import { Bidi, isHebrew } from "./Bidi";
import { FormulaStage } from "./FormulaStage";
import { QuizCard } from "./QuizCard";

type CardOf<T extends Card["type"]> = Extract<Card, { type: T }>;

type CardViewProps = {
  card: Card;
  /** The lesson, for the hook card's object (the same object Today launched it with). */
  lesson?: Lesson;
  /** The lesson's first card: its object may arrive from Today (shared-element move). */
  first?: boolean;
  /** The chosen option of a quiz card, or null while unanswered. Ignored for other cards. */
  quizAnswer: number | null;
  onAnswer: (option: number) => void;
  /** The strip along the bottom of every card (the AI-written label and the flag button). */
  footer: ReactNode;
};

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

/** The first sentence in white, the rest in grey: the two-tone trick that halves the reading load. */
function TwoTone({ text }: { text: string }) {
  const m = /^(.+?[.!?])(\s+)([\s\S]+)$/.exec(text);
  if (!m) return <Bidi text={text} />;
  return (
    <>
      <Bidi text={m[1]} />
      {m[2]}
      <span className="tone-quiet">
        <Bidi text={m[3]} />
      </span>
    </>
  );
}

function HookCard({ card, lesson, first }: { card: CardOf<"hook">; lesson?: Lesson; first: boolean }) {
  const objectRef = useRef<HTMLDivElement>(null);
  const stage = useOffscreen<HTMLDivElement>();
  // Arriving from Today's Start: the object lands already lit, so it skips its own power-on.
  const landing = useLaunchArrival(objectRef, first);
  return (
    <div className="flex min-h-full flex-col gap-6 pb-2">
      <div ref={stage} className="-mx-4 flex flex-1 items-center">
        <div className="relative h-[224px] w-full shrink-0">
          <span aria-hidden="true" className="glow-pool breathe inset-x-[10%] inset-y-[12%] opacity-90" />
          <div ref={objectRef} data-hook-object className="absolute inset-x-3 inset-y-0">
            <Luminous drawing={sectionDrawing(lesson?.section ?? "spark", lesson ?? null)} className="size-full" litClassName={landing ? "" : "power-on"} />
          </div>
        </div>
      </div>
      <p className="text-[clamp(30px,8.8vw,37px)] leading-[1.14] font-bold tracking-[-0.015em] text-balance">
        <WordLight text={card.text} delay={first ? 380 : 140} step={48} />
      </p>
    </div>
  );
}

function IdeaCard({ card }: { card: CardOf<"idea"> }) {
  const title = (
    <h2 className="text-[35px] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance">
      <Bidi text={card.title} />
    </h2>
  );
  // The gloss pair: in a Hebrew lesson the Hebrew term is the one in the sentence and its English name
  // is the gloss (papers, datasheets and interviews use it), set as a left-to-right island after it.
  // When the term is the title itself, only the English name is added. A stored English lesson keeps
  // its old order: the English term, then the Hebrew one.
  const pair = card.hebrew;
  const gloss =
    pair &&
    (isHebrew(card.title) || isHebrew(card.text) ? (
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2.5 text-[17px]">
        {pair.he.trim() !== card.title.trim() && <span className="font-medium text-ink">{pair.he}</span>}
        <span dir="ltr" lang="en" className="text-[16px] text-mute">
          {pair.en}
        </span>
      </p>
    ) : (
      <p className="mt-2 inline-flex items-baseline gap-2 text-[16px]">
        {/* One text node with its colon, so the term often equal to the title is not a second element with the same text. */}
        <span className="text-mute">{`${pair.en}:`}</span>
        <span dir="rtl" lang="he" className="text-[18px] font-medium text-ink">
          {pair.he}
        </span>
      </p>
    ));

  if (card.formula) return <FormulaStage tex={card.formula} text={card.text} title={title} gloss={gloss} />;

  // No formula: the idea as a launch statement, its name large, the sentence in two tones.
  return (
    <div className="flex min-h-full flex-col justify-end gap-4 pb-2">
      <Eyebrow>{he.lesson.eyebrow.idea}</Eyebrow>
      {title}
      {gloss}
      <p className="text-[20px] leading-snug tracking-[-0.01em]">
        <TwoTone text={card.text} />
      </p>
    </div>
  );
}

function AnalogyCard({ card }: { card: CardOf<"analogy"> }) {
  return (
    <div className="flex min-h-full flex-col justify-center gap-8 pb-6">
      {/* "Is like", written the way an engineer writes it: one luminous ≈. */}
      <div aria-hidden="true" className="relative -ms-5 size-[150px]">
        <span className="glow-pool inset-[22%] opacity-70" />
        <Luminous drawing={approxDrawing()} className="size-full" litClassName="power-on" />
      </div>
      <div>
        <Eyebrow>{he.lesson.eyebrow.analogy}</Eyebrow>
        <p className="mt-3 text-[clamp(25px,7.2vw,30px)] leading-[1.2] font-bold tracking-[-0.012em] text-balance">
          <TwoTone text={card.text} />
        </p>
      </div>
    </div>
  );
}

function VisualCard({ card }: { card: CardOf<"visual"> }) {
  const widget = card.visual.kind === "widget";
  return (
    <div className={`flex min-h-full flex-col gap-5 pb-2 ${widget ? "justify-start pt-1" : "justify-center"}`}>
      {!widget && <Eyebrow>{he.lesson.eyebrow.visual}</Eyebrow>}
      <div className={widget ? "" : "-mx-2"}>
        <VisualView visual={card.visual} />
      </div>
      <p className="text-[19px] leading-snug tracking-[-0.01em] text-balance">
        <TwoTone text={statement(card.caption)} />
      </p>
    </div>
  );
}

function RealWorldCard({ card }: { card: CardOf<"realworld"> }) {
  return (
    <div className="relative flex min-h-full flex-col justify-end gap-4 pb-2">
      {/* A horizon of light: the edge of the world the idea lives in. Deliberately unlike an idea card. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[-30%] top-[4%] h-[46%] overflow-hidden">
        <span className="power-on absolute inset-x-0 top-[38%] aspect-square rounded-full shadow-[0_-2px_0_0_color-mix(in_oklab,var(--accent)_70%,white),0_-10px_40px_-6px_var(--accent),inset_0_30px_60px_-30px_color-mix(in_oklab,var(--accent)_35%,transparent)]" />
      </div>
      <Eyebrow>{he.lesson.eyebrow.realworld}</Eyebrow>
      <h2 className="text-[clamp(35px,10vw,42px)] leading-[1.06] font-extrabold tracking-[-0.02em] text-balance">
        <Bidi text={statement(card.title)} />
      </h2>
      <p className="text-[19px] leading-snug tracking-[-0.01em]">
        <TwoTone text={card.text} />
      </p>
    </div>
  );
}

/**
 * Go deeper: the links are the content. Each is a large two-tone line (the title in white, where it
 * goes in grey) with an arrow, ruled off from the next. No heading over them and no second button:
 * the card's one primary action stays the pill.
 */
function DeeperCard({ card }: { card: CardOf<"deeper"> }) {
  const id = useId();
  return (
    <div className="flex min-h-full flex-col justify-center pb-2">
      <Eyebrow>{he.lesson.eyebrow.deeper}</Eyebrow>
      <ul className="mt-5 flex flex-col">
        {card.links.map((link, i) => {
          const where = link.site === "youtube" ? he.lesson.deeper.youtube : he.lesson.deeper.web;
          const hint = he.lesson.deeper.hint(link.site);
          const hintId = `${id}-${i}`;
          return (
            // The link is the title alone (its name is exactly what it says); its ::after stretches over the
            // whole row, so the row is one large target, and the focus ring is drawn around the row.
            <li
              key={i}
              className="press group relative flex items-start gap-4 py-6 shadow-[inset_0_-1px_0_rgb(255_255_255/0.1)]"
            >
              <p className="min-w-0 flex-1 text-[clamp(27px,7.6vw,32px)] leading-[1.14] font-bold tracking-[-0.012em] text-balance">
                <a
                  href={deeperUrl(link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-describedby={hintId}
                  className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--accent)] focus-visible:after:outline-solid"
                >
                  <Bidi text={link.label} />
                </a>{" "}
                <span aria-hidden="true" className="tone-quiet">
                  {where}
                </span>
              </p>
              <span
                aria-hidden="true"
                className="mt-1 grid size-10 shrink-0 place-items-center rounded-full text-[var(--accent)] drop-shadow-[0_0_6px_var(--accent)] transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              >
                <svg viewBox="0 0 24 24" className="size-6 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17L17 7M9 7h8v8" />
                </svg>
              </span>
              <span id={hintId} hidden>
                {hint}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Body({ card, lesson, first = false, quizAnswer, onAnswer }: Omit<CardViewProps, "footer">) {
  switch (card.type) {
    case "hook":
      return <HookCard card={card} lesson={lesson} first={first} />;
    case "idea":
      return <IdeaCard card={card} />;
    case "analogy":
      return <AnalogyCard card={card} />;
    case "visual":
      return <VisualCard card={card} />;
    case "realworld":
      return <RealWorldCard card={card} />;
    case "quiz":
      return <QuizCard card={card} answer={quizAnswer} onAnswer={onAnswer} />;
    case "deeper":
      return <DeeperCard card={card} />;
  }
}

/** One full-height lesson card: full-bleed black, no edges, its scrolling content and the footer strip. */
export function CardView({ card, lesson, first, quizAnswer, onAnswer, footer }: CardViewProps) {
  return (
    <article data-card-type={card.type} className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-4 pb-2">
        <Body card={card} lesson={lesson} first={first} quizAnswer={quizAnswer} onAnswer={onAnswer} />
      </div>
      <div className="flex min-h-11 shrink-0 items-center justify-between gap-3 px-2">{footer}</div>
    </article>
  );
}
