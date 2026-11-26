"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Quest } from "@/lib/content/schema";
import type { QuestStatus } from "@/lib/quests/service";
import { logicDrawing } from "./keynote/geometry";
import { IconBriefcase, IconCheck, IconChevronDown, IconCopy, IconFlag, IconFolder, IconGlint, IconTool, IconChip } from "./keynote/icons";
import { Luminous } from "./keynote/Luminous";
import { RollingNumber } from "./keynote/RollingNumber";
import { PILL_FROST, ScreenTop } from "./keynote/stage";
import { SECTIONS, accentStyle } from "./sections";

type QuestItem = Quest & { status: QuestStatus };

type QuestListProps = {
  /** AI quests first, then seed quests, each with its stored status. */
  quests: QuestItem[];
  /** The page passes the Server Action. A rejection puts the status back. */
  onSetStatus: (id: string, status: QuestStatus) => Promise<void>;
};

const STATUS: Record<QuestStatus, { label: string; next: QuestStatus }> = {
  todo: { label: "To do", next: "doing" },
  doing: { label: "Doing", next: "done" },
  done: { label: "Done", next: "todo" },
};
const FILTERS: QuestStatus[] = ["todo", "doing", "done"];

const CATEGORY: Record<Quest["category"], { icon: ReactNode; label: string }> = {
  tool: { icon: <IconTool className="size-4" />, label: "Tool" },
  project: { icon: <IconChip className="size-4" />, label: "Mini-project" },
  competition: { icon: <IconFlag className="size-4" />, label: "Competition" },
  portfolio: { icon: <IconFolder className="size-4" />, label: "Portfolio" },
  career: { icon: <IconBriefcase className="size-4" />, label: "Career" },
};

/** A quest's state as an LED: dark ring, half lit, fully lit. */
function Led({ status }: { status: QuestStatus }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block size-3 rounded-full ${
        status === "done"
          ? "bg-levelup shadow-[0_0_10px_2px_var(--color-levelup)]"
          : status === "doing"
            ? "bg-[linear-gradient(90deg,var(--color-levelup)_50%,transparent_50%)] shadow-[inset_0_0_0_1.5px_var(--color-levelup),0_0_8px_0_var(--color-levelup)]"
            : "shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.45)]"
      }`}
    />
  );
}

function QuestCard({ quest, status, justDone, onCycle }: { quest: QuestItem; status: QuestStatus; justDone: boolean; onCycle: () => void }) {
  const [open, setOpen] = useState(false);
  const category = CATEGORY[quest.category];
  const stepsId = `steps-${quest.id.replace(/[^a-z0-9-]/gi, "-")}`;
  const done = status === "done";

  return (
    <article aria-label={quest.title} className={`relative py-7 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)] ${justDone ? "quest-pop" : ""}`}>
      <p className="flex items-center gap-2 text-[13px] text-mute">
        {category.icon}
        {category.label}
        {quest.source === "ai" && (
          <>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5 text-ink">
              <IconGlint className="size-3.5 text-levelup" />
              Made for you
            </span>
          </>
        )}
      </p>
      <h2 dir="auto" className={`mt-2.5 text-[clamp(22px,6.2vw,26px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance ${done ? "text-ink/70" : ""}`}>
        {quest.title}
      </h2>

      {open && (
        <div id={stepsId} className="mt-5">
          <p dir="auto" className="text-[16px] leading-snug text-mute">
            {quest.why}
          </p>
          <ol className="mt-5 flex flex-col gap-3.5">
            {quest.steps.map((step, i) => (
              <li key={i} className="flex gap-4 text-[16px] leading-snug">
                <span aria-hidden="true" className="w-5 shrink-0 pt-[3px] font-mono text-[12px] tracking-tight text-levelup">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span dir="auto">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[15px] leading-snug">
            <span className="mr-2 font-mono text-[12px] tracking-tight text-levelup">On your CV:</span>
            <span dir="auto" className="text-ink/90">
              {quest.resumeBullet}
            </span>
          </p>
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? stepsId : undefined}
          onClick={() => setOpen((o) => !o)}
          className="press -ml-2 flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] text-mute transition-colors hover:text-ink"
        >
          {open ? "Hide the steps" : `${quest.steps.length} ${quest.steps.length === 1 ? "step" : "steps"} · CV line`}
          <IconChevronDown className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
        <span className="relative">
          {justDone && <span aria-hidden="true" className="glow-pool flare -inset-6" />}
          <button
            type="button"
            onClick={onCycle}
            aria-label={`Status: ${STATUS[status].label}. Tap to move to ${STATUS[STATUS[status].next].label}`}
            className={`press relative flex min-h-11 items-center gap-2.5 rounded-full px-4 text-[15px] font-medium tracking-[-0.01em] transition-colors ${
              done ? "bg-ink text-black shadow-[0_0_28px_-6px_var(--color-levelup)]" : "frost text-ink hover:bg-white/[0.16]"
            }`}
          >
            {done ? <IconCheck className="size-4" strokeWidth={2} /> : <Led status={status} />}
            {STATUS[status].label}
          </button>
        </span>
      </div>
    </article>
  );
}

function ResumePanel({ lines }: { lines: string[] }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copy !== "copied") return;
    const t = setTimeout(() => setCopy("idle"), 2500);
    return () => clearTimeout(t);
  }, [copy]);

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(lines.map((l) => `• ${l}`).join("\n"));
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <section aria-label="Resume lines" className="relative">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-baseline gap-2.5 text-[20px] font-semibold tracking-[-0.025em]">
          Resume lines
          {lines.length > 0 && <span className="font-mono text-[12px] tracking-tight text-levelup tabular-nums">{lines.length}</span>}
        </h2>
        {lines.length > 0 && (
          <button type="button" onClick={copyAll} className={PILL_FROST}>
            <IconCopy className="size-4" />
            Copy all
          </button>
        )}
      </div>
      {lines.length === 0 ? (
        <p className="mt-2 max-w-[34ch] text-[15px] leading-snug text-mute">Finish a quest and its resume line lands here, ready to paste into your CV.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5 text-[16px] leading-snug select-text">
          {lines.map((line, i) => (
            <li
              key={i}
              dir="auto"
              className="relative pl-5 before:absolute before:top-[0.55em] before:left-0.5 before:size-1.5 before:rounded-full before:bg-levelup before:shadow-[0_0_8px_1px_var(--color-levelup)]"
            >
              {line}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 min-h-5 text-[14px]">
        {copy === "copied" && <span className="text-levelup">Copied</span>}
        {copy === "failed" && <span className="text-ink/80">Couldn&apos;t copy. Press and hold the lines to select them instead.</span>}
      </p>
    </section>
  );
}

/**
 * Quests, in green light: a logic analyser whose capture lights one step per quest finished, the count, the resume
 * lines, then each quest as a short chapter (tap its status to move it on: to do, doing, done, back
 * to to do) under three filters. A quest whose status changes stays in view until the filter changes,
 * so it never vanishes under his finger. Finishing one flares its light and drops a toast.
 */
export function QuestList({ quests, onSetStatus }: QuestListProps) {
  const [statuses, setStatuses] = useState<Record<string, QuestStatus>>(() => Object.fromEntries(quests.map((q) => [q.id, q.status])));
  const [filter, setFilter] = useState<QuestStatus>("todo");
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [justDone, setJustDone] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!justDone) return;
    const t = setTimeout(() => setJustDone(null), 3500);
    return () => clearTimeout(t);
  }, [justDone]);

  const statusOf = (q: QuestItem) => statuses[q.id] ?? q.status;
  const count = (s: QuestStatus) => quests.filter((q) => statusOf(q) === s).length;
  const shown = quests.filter((q) => statusOf(q) === filter || kept.has(q.id));
  const lines = quests.filter((q) => statusOf(q) === "done").map((q) => q.resumeBullet);
  const done = count("done");
  const capture = useMemo(() => logicDrawing(done, quests.length), [done, quests.length]);

  function choose(s: QuestStatus) {
    setFilter(s);
    setKept(new Set());
  }

  async function cycle(q: QuestItem) {
    const prev = statusOf(q);
    const next = STATUS[prev].next;
    setFailed(false);
    setStatuses((m) => ({ ...m, [q.id]: next }));
    setKept((k) => new Set(k).add(q.id));
    setJustDone(next === "done" ? q.id : null);
    try {
      await onSetStatus(q.id, next);
    } catch {
      setStatuses((m) => (m[q.id] === next ? { ...m, [q.id]: prev } : m));
      setJustDone(null);
      setFailed(true);
    }
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-x-24" style={accentStyle(SECTIONS.levelup.accent)}>
      <header className="lg:sticky lg:top-10">
        <ScreenTop>
          <span className="text-ink">Level Up</span> · Quests
        </ScreenTop>
        <h1 className="sr-only">Quests</h1>
        {/* A logic analyser's capture: one step of the trace per quest, lit up to the ones done, swept in
            step by step when the screen opens. */}
        <div aria-hidden="true" className="relative -mx-2 mt-3 h-[150px] lg:h-[190px]">
          <span className="glow-pool breathe inset-x-[6%] inset-y-[18%] opacity-50" />
          <div className="absolute -inset-6">
            <div className="capture-window size-full overflow-hidden">
              <div className="capture-content size-full p-6">
                <Luminous drawing={capture} className="size-full" />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-end gap-4">
          <p aria-hidden="true" className="text-[72px] leading-[0.8] font-medium tracking-[-0.05em] text-ink lg:text-[88px]">
            {done > 0 ? <RollingNumber value={done} pad={1} delay={0.2} /> : <span className="font-mono tabular-nums">0</span>}
          </p>
          <p aria-hidden="true" className="pb-1 text-[20px] leading-[1.05] font-semibold tracking-[-0.03em]">
            of {quests.length}
            <br />
            <span className="text-mute">done</span>
          </p>
          <p className="sr-only">{`${done} of ${quests.length} quests done`}</p>
        </div>
        <p className="mt-5 max-w-[32ch] text-[17px] leading-snug text-mute">
          <span className="text-ink">Build it, then put it on your CV.</span> Each finished quest adds its line below.
        </p>
        <div className="mt-9">
          <ResumePanel lines={lines} />
        </div>
      </header>

      <div className="mt-8 lg:mt-0">
        <div role="group" aria-label="Show quests" className="sticky top-0 z-10 -mx-4 grid grid-cols-3 bg-black/80 px-4 py-1 backdrop-blur-xl lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
          {FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filter === s}
              onClick={() => choose(s)}
              className={`press relative flex min-h-12 items-center justify-center gap-1.5 rounded-full text-[15px] tracking-[-0.01em] transition-colors ${filter === s ? "font-semibold text-ink" : "text-mute hover:text-ink"}`}
            >
              {STATUS[s].label}
              <span className={`font-mono text-[12px] tabular-nums ${filter === s ? "text-levelup" : "text-mute"}`}>{count(s)}</span>
              <span
                aria-hidden="true"
                className={`absolute bottom-1 size-1 rounded-full bg-[var(--accent)] shadow-[0_0_8px_2px_var(--accent)] transition-opacity duration-300 ${filter === s ? "opacity-100" : "opacity-0"}`}
              />
            </button>
          ))}
        </div>

        {failed && (
          <p role="alert" className="mt-3 text-[14px] text-wrong">
            Couldn&apos;t save that. Try again.
          </p>
        )}

        {shown.length === 0 ? (
          <p className="py-14 text-center text-[17px] leading-snug text-mute">
            {filter === "done" ? "Nothing finished yet. Your first one is a tap away." : filter === "doing" ? "Nothing in progress. Start one from To do." : "Everything is under way. Nice."}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col">
            {shown.map((q) => (
              <li key={q.id}>
                <QuestCard quest={q} status={statusOf(q)} justDone={justDone === q.id} onCycle={() => cycle(q)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Docked 16px above the tab bar (64px plus the home indicator), or above the floating pill on a wide screen. */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 lg:bottom-24">
        {justDone && (
          <p className="rise flex items-center gap-3 rounded-full bg-ink py-3 pr-5 pl-4 text-[15px] font-semibold tracking-[-0.01em] text-black shadow-[0_10px_40px_-8px_var(--color-levelup)]">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-levelup shadow-[0_0_10px_2px_var(--color-levelup)]" />
            Quest done. Its line is in your resume.
          </p>
        )}
      </div>
    </div>
  );
}
