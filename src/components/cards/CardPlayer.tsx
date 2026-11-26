"use client";

import Link from "next/link";
import { AnimatePresence, motion, useDragControls, useIsPresent, type PanInfo } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import type { Lesson } from "@/lib/content/schema";
import { AskBox, type AskGate } from "../AskBox";
import { SECTIONS, accentStyle } from "../sections";
import { CardView } from "./CardView";

type CardPlayerProps = {
  lesson: Lesson;
  date: string;
  /** Marks the lesson done. May resolve with the new streak, which the celebration shows. Called at most once per success. */
  onComplete: () => Promise<{ streak: number } | void>;
  /** Reports one card as wrong or broken. */
  onFlag: (cardIndex: number) => Promise<void>;
  /** When given, the last card offers "Ask about this" for this lesson. `gate` is the on-demand budget at render time. */
  ask?: { section: "spark" | "wider" | "founder"; gate: AskGate };
};

/** Pointer-downs on these start no swipe and taps on them do not turn the card. */
const CONTROLS = 'a, button, input, select, textarea, label, summary, [role="slider"], [contenteditable="true"], [data-no-swipe]';

const SWIPE_DISTANCE = 80;
const SWIPE_FLICK_DISTANCE = 24;
const SWIPE_FLICK_SPEED = 500;

/** A finished horizontal drag as a step: 1 next, -1 back, 0 stay. A short fast flick counts too. */
export function swipeStep(offsetX: number, velocityX: number): -1 | 0 | 1 {
  const far = Math.abs(offsetX) >= SWIPE_DISTANCE;
  const flick = Math.abs(offsetX) >= SWIPE_FLICK_DISTANCE && Math.abs(velocityX) >= SWIPE_FLICK_SPEED && Math.sign(velocityX) === Math.sign(offsetX);
  if (!far && !flick) return 0;
  return offsetX < 0 ? 1 : -1;
}

const ENCOURAGEMENT = [
  "One more idea you could now explain to a friend.",
  "Small daily sparks make a big engineer.",
  "That's how intuition gets built: one card at a time.",
  "Your future self in the lab says thanks.",
  "Tomorrow's drop builds on this one.",
];

function encouragementFor(date: string): string {
  const n = [...date].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return ENCOURAGEMENT[n % ENCOURAGEMENT.length];
}

const slide = {
  enter: (dir: number) => ({ x: dir >= 0 ? "105%" : "-105%", opacity: 0.6 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? "-105%" : "105%", opacity: 0.6 }),
};
const slideTransition = { x: { type: "spring", stiffness: 420, damping: 40, mass: 0.9 }, opacity: { duration: 0.2 } } as const;

/**
 * One card on the stage. It owns its drag controls, so a drag never moves the card sliding out, and
 * it goes inert and aria-hidden while it slides out.
 */
function SwipeCard({
  index,
  total,
  dir,
  canBack,
  canNext,
  onStep,
  children,
}: {
  index: number;
  total: number;
  /** 1 when this card came in going forward, -1 going back; picks the side it slides in from. */
  dir: number;
  canBack: boolean;
  canNext: boolean;
  onStep: (step: -1 | 1) => void;
  children: ReactNode;
}) {
  const present = useIsPresent();
  const controls = useDragControls();
  const dragged = useRef(false);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if ((e.target as Element).closest(CONTROLS)) return;
    dragged.current = false;
    controls.start(e);
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    const step = swipeStep(info.offset.x, info.velocity.x);
    if (step === 1 && canNext) onStep(1);
    if (step === -1 && canBack) onStep(-1);
  }

  // Tap zones: the left third goes back, the right third goes on, the middle does nothing.
  function onClick(e: MouseEvent<HTMLElement>) {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if ((e.target as Element).closest(CONTROLS)) return;
    if (window.getSelection()?.toString()) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0) return;
    const at = (e.clientX - box.left) / box.width;
    if (at < 1 / 3 && canBack) onStep(-1);
    else if (at > 2 / 3 && canNext) onStep(1);
  }

  return (
    <motion.section
      aria-roledescription="card"
      aria-label={`Card ${index + 1} of ${total}`}
      aria-hidden={present ? undefined : true}
      inert={!present}
      custom={dir}
      variants={slide}
      initial="enter"
      animate="center"
      exit="exit"
      transition={slideTransition}
      drag="x"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: canNext ? 0.85 : 0.12, right: canBack ? 0.85 : 0.12 }}
      dragDirectionLock
      onDragStart={() => (dragged.current = true)}
      onDragEnd={onDragEnd}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className={`absolute inset-0 cursor-grab select-none active:cursor-grabbing ${present ? "" : "pointer-events-none"}`}
      style={{ touchAction: "pan-y" }}
    >
      {children}
    </motion.section>
  );
}

function Progress({ index, total }: { index: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Lesson progress"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={index + 1}
      aria-valuetext={`Card ${index + 1} of ${total}`}
      className="flex gap-1"
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
          <span
            className={`block h-full rounded-full bg-[var(--accent)] transition-transform duration-300 ease-out motion-reduce:transition-none ${i <= index ? "translate-x-0" : "-translate-x-full"}`}
          />
        </span>
      ))}
    </div>
  );
}

function FlagIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

type FlagState = "idle" | "thanks" | "flagged" | "error";

function CardFooter({ flag, onFlag }: { flag: FlagState; onFlag: () => void }) {
  return (
    <>
      <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink/40 uppercase">
        <span aria-hidden="true">✦</span>
        AI-written
      </span>
      <span role="status" className="flex items-center">
        {flag === "thanks" && <span className="chip rounded-full px-3 py-1.5 text-xs font-semibold">Thanks, flagged</span>}
        {flag === "flagged" && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink/45">
            <FlagIcon filled />
            Flagged
          </span>
        )}
        {(flag === "idle" || flag === "error") && (
          <button
            type="button"
            onClick={onFlag}
            aria-label="Flag this card"
            className="press -mr-2 flex h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink/50 transition-colors hover:bg-white/5 hover:text-ink/80"
          >
            <FlagIcon filled={false} />
            {flag === "error" ? "Couldn't flag. Retry" : "Flag"}
          </button>
        )}
      </span>
    </>
  );
}

function Celebration({ streak, date }: { streak: number | null; date: string }) {
  return (
    <motion.div
      role="status"
      aria-label="Lesson done"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="tile mt-3 p-5 text-center"
    >
      <motion.span
        aria-hidden="true"
        className="inline-block text-5xl"
        initial={{ scale: 0.4, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.08 }}
      >
        🎉
      </motion.span>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight">Lesson done!</p>
      {streak !== null && streak > 0 && (
        <p className="chip mx-auto mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-display text-[15px] font-bold" style={accentStyle("var(--color-founder)")}>
          <span aria-hidden="true">🔥</span>
          {`${streak}-day streak`}
        </p>
      )}
      <p className="mt-3 text-sm text-ink/70">{encouragementFor(date)}</p>
      <Link href="/" className="press accent-solid mt-4 flex min-h-13 items-center justify-center rounded-full font-display text-[16px] font-bold">
        Back to Today
      </Link>
    </motion.div>
  );
}

type Finish = { state: "idle" } | { state: "saving" } | { state: "done"; streak: number | null } | { state: "error" };

/**
 * The lesson player: one full-screen card at a time, swiped like stories. Right third or swipe left
 * for next, left third or swipe right for back, arrow keys on desktop. A quiz holds "next" until it is
 * answered. The last card's Done completes the lesson once and shows a short celebration.
 */
export function CardPlayer({ lesson, date, onComplete, onFlag, ask }: CardPlayerProps) {
  const total = lesson.cards.length;
  const last = total - 1;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flags, setFlags] = useState<Record<number, FlagState>>({});
  const [finish, setFinish] = useState<Finish>({ state: "idle" });
  const completing = useRef(false);
  const thanksTimers = useRef<number[]>([]);

  const card = lesson.cards[index];
  const canBack = index > 0;
  const canNext = index < last && (card.type !== "quiz" || answers[index] !== undefined);

  function step(by: -1 | 1) {
    if (by === 1 && !canNext) return;
    if (by === -1 && !canBack) return;
    setDir(by);
    setIndex(index + by);
  }

  // Latest `step` for the window key listener, so the listener is added once.
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [role="slider"], [data-no-swipe]') || t.isContentEditable)) return;
      if (e.key === "ArrowRight") stepRef.current(1);
      else if (e.key === "ArrowLeft") stepRef.current(-1);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const timers = thanksTimers.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  async function complete() {
    if (completing.current) return;
    completing.current = true;
    setFinish({ state: "saving" });
    try {
      const result = await onComplete();
      setFinish({ state: "done", streak: result ? result.streak : null });
    } catch {
      completing.current = false;
      setFinish({ state: "error" });
    }
  }

  async function flag(i: number) {
    setFlags((f) => ({ ...f, [i]: "thanks" }));
    try {
      await onFlag(i);
      thanksTimers.current.push(window.setTimeout(() => setFlags((f) => ({ ...f, [i]: "flagged" })), 2200));
    } catch {
      setFlags((f) => ({ ...f, [i]: "error" }));
    }
  }

  const section = SECTIONS[lesson.section];
  const done = finish.state === "done";

  return (
    <div className="fixed inset-x-0 top-0 z-30 h-dvh overflow-hidden bg-bg" style={accentStyle(section.accent)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_24rem_at_100%_0%,color-mix(in_oklab,var(--accent)_14%,transparent),transparent_70%)]"
      />
      <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        <header className="shrink-0">
          <Progress index={index} total={total} />
          <div className="mt-2 flex items-center gap-2">
            <Link
              href="/"
              aria-label="Close lesson"
              className="press -ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink/70 transition-colors hover:bg-white/5 hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </Link>
            <div className="min-w-0 flex-1 text-center">
              <p className="truncate text-[11px] leading-none">
                <span className="accent-text font-bold tracking-[0.16em] uppercase">
                  <span aria-hidden="true">{section.emoji} </span>
                  {section.name}
                </span>
                <span className="text-ink/40"> · </span>
                <span className="font-semibold tracking-[0.12em] text-ink/60 uppercase">{lesson.label}</span>
              </p>
              <h1 dir="auto" className="mt-1 truncate font-display text-[15px] leading-tight font-bold">
                {lesson.title}
              </h1>
            </div>
            <span className="w-11 shrink-0 text-right font-display text-xs font-bold text-ink/50 tabular-nums" aria-hidden="true">
              {index + 1}/{total}
            </span>
          </div>
        </header>

        <div className="relative mt-3 min-h-0 flex-1">
          <AnimatePresence initial={false} custom={dir}>
            <SwipeCard key={index} index={index} total={total} dir={dir} canBack={canBack} canNext={canNext} onStep={step}>
              <CardView
                card={card}
                quizAnswer={answers[index] ?? null}
                onAnswer={(option) => setAnswers((a) => (a[index] === undefined ? { ...a, [index]: option } : a))}
                footer={<CardFooter flag={flags[index] ?? "idle"} onFlag={() => flag(index)} />}
              />
            </SwipeCard>
          </AnimatePresence>
        </div>

        {ask && index === last && !done && <AskBox date={date} section={ask.section} gate={ask.gate} />}

        {done && <Celebration streak={finish.streak} date={date} />}
        {finish.state === "error" && (
          <p role="alert" className="mt-3 text-center text-sm text-[var(--color-wrong)]">
            Couldn&apos;t save. Check your connection and press Done again.
          </p>
        )}

        <nav aria-label="Lesson" className="mt-3 flex shrink-0 gap-3">
          <button
            type="button"
            aria-label="Back"
            onClick={() => step(-1)}
            disabled={!canBack}
            className="press grid size-13 shrink-0 place-items-center rounded-full bg-white/[0.06] text-ink/80 ring-1 ring-white/10 transition-opacity disabled:opacity-35"
          >
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          {index < last ? (
            <button
              type="button"
              onClick={() => step(1)}
              disabled={!canNext}
              className="press accent-solid flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold transition-opacity disabled:opacity-40 disabled:shadow-none"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={complete}
              disabled={finish.state === "saving" || done}
              className="press accent-solid flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold transition-opacity disabled:opacity-70"
            >
              {finish.state === "saving" && (
                <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
              )}
              {done && <span aria-hidden="true">✓</span>}
              Done
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}
