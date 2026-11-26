"use client";

import Link from "next/link";
import { AnimatePresence, motion, useDragControls, useIsPresent, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { he } from "@/i18n/he";
import type { Lesson } from "@/lib/content/schema";
import { AskBox, type AskGate } from "../AskBox";
import { Luminous } from "../keynote/Luminous";
import { AiLabel } from "../keynote/stage";
import { rewardDrawing } from "../keynote/objects";
import { SECTIONS, accentStyle } from "../sections";
import { CardView } from "./CardView";
import { lessonIsHebrew } from "./direction";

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

/**
 * A finished horizontal drag as a step: 1 next, -1 back, 0 stay. A short fast flick counts too.
 * Cards run right to left, as pages of a Hebrew book do: the next card waits on the left, so the
 * finger moving left to right (a positive offset) pulls it in and goes forward.
 */
export function swipeStep(offsetX: number, velocityX: number): -1 | 0 | 1 {
  const far = Math.abs(offsetX) >= SWIPE_DISTANCE;
  const flick = Math.abs(offsetX) >= SWIPE_FLICK_DISTANCE && Math.abs(velocityX) >= SWIPE_FLICK_SPEED && Math.sign(velocityX) === Math.sign(offsetX);
  if (!far && !flick) return 0;
  return offsetX > 0 ? 1 : -1;
}

/** A tap at `at` (0 the left edge, 1 the right) as a step: the left third goes forward, the right third back. */
export function tapStep(at: number): -1 | 0 | 1 {
  if (at < 1 / 3) return 1;
  if (at > 2 / 3) return -1;
  return 0;
}

/** An arrow key as a step: Left goes forward (the next card is on the left), Right goes back. */
export function keyStep(key: string): -1 | 0 | 1 {
  return key === "ArrowLeft" ? 1 : key === "ArrowRight" ? -1 : 0;
}

const ENCOURAGEMENT = he.lesson.encouragement;

function encouragementFor(date: string): string {
  const n = [...date].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return ENCOURAGEMENT[n % ENCOURAGEMENT.length];
}

// The incoming card slides in from the side you are going to (going forward, from the left: the flow
// runs right to left); the outgoing one drifts back into the dark (a little smaller, fading), so a
// change reads as one slide replacing another on a stage.
const slide = {
  enter: (dir: number) => ({ x: dir >= 0 ? "-100%" : "100%", opacity: 0.4, scale: 1 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({ x: dir >= 0 ? "38%" : "-38%", opacity: 0, scale: 0.94 }),
};
const slideTransition = {
  x: { type: "spring", stiffness: 380, damping: 40, mass: 0.9 },
  scale: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  opacity: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
} as const;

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

  // Tap zones: the left third goes on, the right third goes back, the middle does nothing.
  function onClick(e: MouseEvent<HTMLElement>) {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if ((e.target as Element).closest(CONTROLS)) return;
    if (window.getSelection()?.toString()) return;
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0) return;
    const by = tapStep((e.clientX - box.left) / box.width);
    if (by === 1 && canNext) onStep(1);
    else if (by === -1 && canBack) onStep(-1);
  }

  return (
    <motion.section
      aria-roledescription={he.lesson.card}
      aria-label={he.lesson.cardOf(index + 1, total)}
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
      dragElastic={{ left: canBack ? 0.85 : 0.12, right: canNext ? 0.85 : 0.12 }}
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

function FlagIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

type FlagState = "idle" | "thanks" | "flagged" | "error";

function CardFooter({ flag, onFlag }: { flag: FlagState; onFlag: () => void }) {
  return (
    <>
      <AiLabel />
      <span role="status" className="flex items-center">
        {flag === "thanks" && <span className="text-[12px] text-ink">{he.lesson.flagThanks}</span>}
        {flag === "flagged" && (
          <span className="flex items-center gap-1.5 text-[12px] text-mute">
            <FlagIcon filled />
            {he.lesson.flagged}
          </span>
        )}
        {(flag === "idle" || flag === "error") && (
          <button
            type="button"
            onClick={onFlag}
            aria-label={he.lesson.flagLabel}
            className="press -me-3 flex h-11 items-center gap-1.5 rounded-full px-3 text-[12px] text-mute transition-colors hover:text-ink"
          >
            <FlagIcon filled={false} />
            {flag === "error" ? he.lesson.flagFailed : he.lesson.flag}
          </button>
        )}
      </span>
    </>
  );
}

/**
 * Lesson done: the reward is a component from his own field, an LED, which turns to face him and
 * lights up (Opal's precious object, in EE terms). Then one statement, the streak, one way back.
 */
function Celebration({ streak, date }: { streak: number | null; date: string }) {
  return (
    <motion.div
      role="status"
      aria-label={he.lesson.finished}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="relative mt-2 flex items-center gap-4 overflow-hidden py-3"
      style={accentStyle("var(--color-levelup)")}
    >
      <div aria-hidden="true" className="relative size-[92px] shrink-0 [perspective:400px]">
        <span className="glow-pool flare inset-[6%]" style={{ animationDelay: "380ms" }} />
        <motion.div
          className="size-full"
          initial={{ rotateY: 80, scale: 0.7 }}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        >
          <Luminous drawing={rewardDrawing()} className="size-full" litClassName="power-on" litStyle={{ animationDelay: "300ms" }} />
        </motion.div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[29px] leading-none font-extrabold tracking-[-0.02em]">{he.lesson.finished}.</p>
        {streak !== null && streak > 0 && <p className="mt-2 font-mono text-[13px] tracking-tight text-founder">{he.lesson.streak(streak)}</p>}
        <p className="mt-1.5 text-[13px] leading-snug text-mute">{encouragementFor(date)}</p>
        <Link href="/" className="press mt-2 -ms-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink">
          {he.common.backToToday} <span aria-hidden="true">←</span>
        </Link>
      </div>
    </motion.div>
  );
}

/**
 * The pill from Today, grown into the lesson's controls. It arrives still reading "Start · N min",
 * then turns into the quiet "Next" key, and on the last card it turns solid again and reads "Done".
 * Progress is a thin luminous rail just above the pill (never through its label): lit in the section
 * light up to the current card, with a bright point where it has reached. The rail is the
 * progressbar, a sibling of the button, so the button's name stays exactly its label.
 */
function Pill({
  index,
  total,
  minutes,
  intro,
  disabled,
  onClick,
  label,
  solid,
  busy,
  checked,
}: {
  index: number;
  total: number;
  minutes: number;
  intro: boolean;
  disabled: boolean;
  onClick: () => void;
  label: string;
  solid: boolean;
  busy: boolean;
  checked: boolean;
}) {
  const white = intro || solid;
  const shown = intro ? he.lesson.intro(minutes) : label;
  const share = (index + 1) / total;
  return (
    <div className="relative min-w-0 flex-1">
      <div
        role="progressbar"
        aria-label={he.lesson.progress}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        aria-valuetext={he.lesson.cardOf(index + 1, total)}
        className="absolute inset-x-6 -top-[13px] h-[2px] rounded-full bg-white/[0.12] transition-opacity duration-500 motion-reduce:transition-none"
        style={{ opacity: intro ? 0 : 1 }}
      >
        {/* The rail fills from the right, the way the cards run; its bright point leads to the left. */}
        <span
          aria-hidden="true"
          className="absolute inset-0 origin-right rounded-full bg-[var(--accent)] shadow-[0_0_8px_0_var(--accent)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ transform: `scaleX(${share})` }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${-share * 100}%)` }}
        >
          <span className="absolute top-1/2 right-0 size-[7px] translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_2px_var(--accent)]" />
        </span>
      </div>
      <div className="relative h-[54px] overflow-hidden rounded-full bg-white/[0.09]">
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-ink shadow-[0_0_40px_-6px_var(--accent)] transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ opacity: white ? 1 : 0 }}
        />
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          className="press relative flex size-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold tracking-[-0.01em] enabled:hover:bg-white/[0.07] disabled:cursor-default"
        >
          <span className="sr-only">{label}</span>
          <span aria-hidden="true" className={`flex items-center gap-2 transition-opacity duration-300 ${white ? "text-black" : "text-ink"} ${disabled && !white ? "opacity-35" : ""}`}>
            {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
            {checked && (
              <svg viewBox="0 0 16 16" className="size-4">
                <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {shown}
            {!white && !disabled && (
              <svg viewBox="0 0 16 16" className="size-3.5 opacity-60 rtl:-scale-x-100">
                <path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

type Finish = { state: "idle" } | { state: "saving" } | { state: "done"; streak: number | null } | { state: "error" };

/**
 * The lesson player: one full-screen card at a time, swiped like stories, running right to left as a
 * Hebrew reader expects: left third, a swipe to the right or the Left arrow key for next; right third,
 * a swipe to the left or the Right arrow key for back. A quiz holds "next" until it is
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
      const by = keyStep(e.key);
      if (by === 0) return;
      stepRef.current(by);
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
  // A lesson stored before the app went Hebrew is English: its cards read left to right inside the
  // Hebrew player (the controls around them stay right to left).
  const hebrew = lessonIsHebrew(lesson);
  const done = finish.state === "done";
  const reduce = useReducedMotion();
  // The pill arrives reading "Start · N min" (as it did on Today) and becomes the progress bar.
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setIntro(false), reduce ? 0 : 650);
    return () => window.clearTimeout(t);
  }, [reduce]);
  // Same on server and client (reduced motion only shortens the timer), so hydration matches.
  const showIntro = intro && index === 0;

  return (
    <div className="fixed inset-x-0 top-0 z-30 h-dvh overflow-hidden bg-black" style={accentStyle(section.accent)}>
      {/* The same 16px margin as every other screen: 8px here and 8px inside each row, so a card's
          own scroller still has room to show a focus ring at its edge. */}
      <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col px-2 pt-[max(env(safe-area-inset-top),0.5rem)] pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {/* The top row every screen has: the close control and one eyebrow, at the start (right). */}
        <header className="flex min-h-11 shrink-0 items-center gap-1 px-2">
          <Link
            href="/"
            aria-label={he.lesson.close}
            className="press -ms-3 grid size-11 shrink-0 place-items-center rounded-full text-mute transition-colors hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Link>
          <p className="eyebrow min-w-0 flex-1 truncate">
            <span className="text-ink">{section.name}</span> · <bdi>{lesson.label}</bdi>
          </p>
          <h1 className="sr-only">
            {lesson.title}
          </h1>
          <span dir="ltr" className="shrink-0 font-mono text-[12px] tracking-tight text-mute tabular-nums" aria-hidden="true">
            <span className="text-ink">{String(index + 1).padStart(2, "0")}</span>/{String(total).padStart(2, "0")}
          </span>
        </header>

        <div className="relative mt-2 min-h-0 flex-1" dir={hebrew ? undefined : "ltr"} lang={hebrew ? undefined : "en"}>
          <AnimatePresence initial={false} custom={dir}>
            <SwipeCard key={index} index={index} total={total} dir={dir} canBack={canBack} canNext={canNext} onStep={step}>
              <CardView
                card={card}
                lesson={lesson}
                first={index === 0}
                quizAnswer={answers[index] ?? null}
                onAnswer={(option) => setAnswers((a) => (a[index] === undefined ? { ...a, [index]: option } : a))}
                footer={<CardFooter flag={flags[index] ?? "idle"} onFlag={() => flag(index)} />}
              />
            </SwipeCard>
          </AnimatePresence>
        </div>

        {ask && index === last && !done && (
          <div className="px-2">
            <AskBox date={date} section={ask.section} gate={ask.gate} />
          </div>
        )}

        {done && (
          <div className="px-2">
            <Celebration streak={finish.streak} date={date} />
          </div>
        )}
        {finish.state === "error" && (
          <p role="alert" className="mt-3 px-2 text-center text-sm text-wrong">
            {he.lesson.saveFailed}
          </p>
        )}

        {/* In page order Back comes first, so it sits on the right and the pill reaches to the left,
            toward where the next card waits. */}
        <nav aria-label={he.lesson.nav} className="mt-6 flex shrink-0 gap-3 px-2">
          <button
            type="button"
            aria-label={he.lesson.back}
            onClick={() => step(-1)}
            disabled={!canBack}
            className="press frost grid size-[54px] shrink-0 place-items-center rounded-full text-ink transition-opacity enabled:hover:bg-white/[0.16] disabled:opacity-30"
          >
            <svg viewBox="0 0 24 24" className="size-5 rtl:-scale-x-100" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          {index < last ? (
            <Pill
              index={index}
              total={total}
              minutes={lesson.minutes}
              intro={showIntro}
              disabled={!canNext}
              onClick={() => step(1)}
              label={he.lesson.next}
              solid={false}
              busy={false}
              checked={false}
            />
          ) : (
            <Pill
              index={index}
              total={total}
              minutes={lesson.minutes}
              intro={false}
              disabled={finish.state === "saving" || done}
              onClick={complete}
              label={he.lesson.done}
              solid
              busy={finish.state === "saving"}
              checked={done}
            />
          )}
        </nav>
      </div>
    </div>
  );
}
