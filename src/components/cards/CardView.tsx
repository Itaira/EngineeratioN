import { useId, type ReactNode } from "react";
import { deeperUrl } from "@/lib/content/links";
import type { Card } from "@/lib/content/schema";
import { VisualView } from "../visuals/VisualView";
import { Bidi } from "./Bidi";
import { Formula } from "./Formula";
import { QuizCard } from "./QuizCard";

type CardOf<T extends Card["type"]> = Extract<Card, { type: T }>;

type CardViewProps = {
  card: Card;
  /** The chosen option of a quiz card, or null while unanswered. Ignored for other cards. */
  quizAnswer: number | null;
  onAnswer: (option: number) => void;
  /** The strip along the bottom of every card (the AI-written label and the flag button). */
  footer: ReactNode;
};

function Kicker({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <p className="accent-text flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] uppercase">
      <span aria-hidden="true" className="text-sm tracking-normal">
        {icon}
      </span>
      {children}
    </p>
  );
}

function HookCard({ card }: { card: CardOf<"hook"> }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center py-6 text-center">
      <span aria-hidden="true" className="accent-badge grid size-32 place-items-center rounded-full text-[72px] leading-none">
        {card.emoji}
      </span>
      <p dir="auto" className="mt-8 font-display text-[30px] leading-[1.15] font-bold tracking-tight text-balance">
        <Bidi text={card.text} />
      </p>
    </div>
  );
}

function IdeaCard({ card }: { card: CardOf<"idea"> }) {
  return (
    <div className="flex min-h-full flex-col justify-center py-2">
      <Kicker icon="💡">The idea</Kicker>
      <h2 dir="auto" className="mt-3 font-display text-[28px] leading-[1.1] font-bold tracking-tight text-balance">
        <Bidi text={card.title} />
      </h2>
      {card.hebrew && (
        <p className="chip mt-3 inline-flex items-center gap-2 self-start rounded-full px-3.5 py-1.5 text-sm font-semibold">
          {/* One text node with its colon, so the term often equal to the title is not a second element with the same text. */}
          <span>{`${card.hebrew.en}:`}</span>
          <span dir="rtl" lang="he">
            {card.hebrew.he}
          </span>
        </p>
      )}
      <p dir="auto" className="mt-4 text-[18px] leading-relaxed text-ink/85">
        <Bidi text={card.text} />
      </p>
      {card.formula && (
        // A formula wider than the card scrolls sideways on its own; data-no-swipe keeps that from dragging the card.
        <div data-no-swipe className="mt-5 overflow-x-auto overscroll-x-contain rounded-2xl bg-black/25 px-4 py-4 ring-1 ring-white/10">
          <Formula tex={card.formula} />
        </div>
      )}
    </div>
  );
}

function AnalogyCard({ card }: { card: CardOf<"analogy"> }) {
  return (
    <div className="flex min-h-full flex-col justify-center py-4">
      <Kicker icon="🔁">Think of it like</Kicker>
      <span aria-hidden="true" className="accent-badge mt-6 grid size-24 place-items-center rounded-3xl text-[56px] leading-none">
        {card.emoji}
      </span>
      <p dir="auto" className="mt-6 font-display text-[23px] leading-snug font-semibold tracking-tight text-balance">
        <Bidi text={card.text} />
      </p>
    </div>
  );
}

function VisualCard({ card }: { card: CardOf<"visual"> }) {
  return (
    <div className="flex min-h-full flex-col justify-center py-2">
      <Kicker icon="👀">See it</Kicker>
      <div className="mt-5">
        <VisualView visual={card.visual} />
      </div>
      <p dir="auto" className="mt-5 text-[17px] leading-snug text-ink/80">
        <Bidi text={card.caption} />
      </p>
    </div>
  );
}

function RealWorldCard({ card }: { card: CardOf<"realworld"> }) {
  return (
    <div className="flex min-h-full flex-col justify-end py-2">
      <p className="chip inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-[11px] font-bold tracking-[0.16em] uppercase">
        <span aria-hidden="true" className="text-sm tracking-normal">
          🏭
        </span>
        In the real world
      </p>
      <h2 dir="auto" className="mt-4 font-display text-[28px] leading-[1.1] font-bold tracking-tight text-balance">
        <Bidi text={card.title} />
      </h2>
      <p dir="auto" className="mt-4 border-l-2 border-[var(--accent)] pl-4 text-[18px] leading-relaxed text-ink/85">
        <Bidi text={card.text} />
      </p>
    </div>
  );
}

function DeeperCard({ card }: { card: CardOf<"deeper"> }) {
  const id = useId();
  return (
    <div className="flex min-h-full flex-col justify-center py-2">
      <Kicker icon="🧭">Go deeper</Kicker>
      <h2 className="mt-3 font-display text-[28px] leading-[1.1] font-bold tracking-tight">Keep pulling the thread</h2>
      <ul className="mt-6 flex flex-col gap-3">
        {card.links.map((link, i) => {
          const hint = `${link.site === "youtube" ? "YouTube" : "Web"} search, opens in a new tab`;
          const hintId = `${id}-${i}`;
          return (
            <li key={i}>
              <a
                href={deeperUrl(link)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                aria-describedby={hintId}
                className="press flex min-h-16 items-center gap-4 rounded-2xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10 transition-colors hover:bg-white/[0.1]"
              >
                <span aria-hidden="true" className="accent-badge grid size-10 shrink-0 place-items-center rounded-xl text-lg">
                  {link.site === "youtube" ? "▶" : "🔎"}
                </span>
                <span aria-hidden="true" className="min-w-0 flex-1">
                  <span dir="auto" className="block font-display text-[16px] leading-tight font-bold">
                    <Bidi text={link.label} />
                  </span>
                  <span className="mt-0.5 block text-xs text-ink/55">{link.site === "youtube" ? "YouTube search" : "Web search"}</span>
                </span>
                <span aria-hidden="true" className="text-ink/45">
                  ↗
                </span>
                <span id={hintId} hidden>
                  {hint}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Body({ card, quizAnswer, onAnswer }: Omit<CardViewProps, "footer">) {
  switch (card.type) {
    case "hook":
      return <HookCard card={card} />;
    case "idea":
      return <IdeaCard card={card} />;
    case "analogy":
      return <AnalogyCard card={card} />;
    case "visual":
      return <VisualCard card={card} />;
    case "realworld":
      return <RealWorldCard card={card} />;
    case "quiz":
      return (
        <div className="flex min-h-full flex-col justify-center py-2">
          <Kicker icon="❓">Quick check</Kicker>
          <div className="mt-3">
            <QuizCard card={card} answer={quizAnswer} onAnswer={onAnswer} />
          </div>
        </div>
      );
    case "deeper":
      return <DeeperCard card={card} />;
  }
}

/** One full-height lesson card: the section-coloured tile, its scrolling content, and the footer strip. */
export function CardView({ card, quizAnswer, onAnswer, footer }: CardViewProps) {
  return (
    <article data-card-type={card.type} className={`tile flex h-full flex-col ${card.type === "realworld" ? "tile-field" : ""}`}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-3">
        <Body card={card} quizAnswer={quizAnswer} onAnswer={onAnswer} />
      </div>
      <div className="flex min-h-12 shrink-0 items-center justify-between gap-3 px-5 pb-2">{footer}</div>
    </article>
  );
}
