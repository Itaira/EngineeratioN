"use client";

import { useEffect, useState } from "react";
import type { Quest } from "@/lib/content/schema";
import type { QuestStatus } from "@/lib/quests/service";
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

const CATEGORY: Record<Quest["category"], { emoji: string; label: string }> = {
  tool: { emoji: "🧰", label: "Tool" },
  project: { emoji: "🔧", label: "Mini-project" },
  competition: { emoji: "🏆", label: "Competition" },
  portfolio: { emoji: "📂", label: "Portfolio" },
  career: { emoji: "💼", label: "Career" },
};

function StatusIcon({ status }: { status: QuestStatus }) {
  if (status === "done") {
    return (
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
        <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
      {status === "doing" && <path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" />}
    </svg>
  );
}

function QuestCard({
  quest,
  status,
  justDone,
  onCycle,
}: {
  quest: QuestItem;
  status: QuestStatus;
  justDone: boolean;
  onCycle: () => void;
}) {
  const [open, setOpen] = useState(false);
  const category = CATEGORY[quest.category];
  const stepsId = `steps-${quest.id.replace(/[^a-z0-9-]/gi, "-")}`;
  const pill =
    status === "done"
      ? "accent-solid"
      : status === "doing"
        ? "chip ring-2 ring-[var(--accent)]"
        : "bg-white/[0.06] text-ink/75 ring-1 ring-white/15";

  return (
    <article aria-label={quest.title} className={`tile p-4 ${justDone ? "quest-pop" : ""}`}>
      <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] uppercase">
        <span className="chip rounded-full px-2.5 py-1">
          <span aria-hidden="true">{category.emoji} </span>
          {category.label}
        </span>
        {quest.source === "ai" && <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-ink/70">✨ Made for you</span>}
      </div>
      <h2 dir="auto" className={`mt-3 font-display text-[20px] leading-snug font-bold ${status === "done" ? "text-ink/80" : ""}`}>
        {quest.title}
      </h2>

      {open && (
        <div id={stepsId} className="mt-3 space-y-3">
          <p dir="auto" className="text-[15px] leading-snug text-ink/75">
            {quest.why}
          </p>
          <ol className="space-y-2">
            {quest.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-[15px] leading-snug">
                <span aria-hidden="true" className="accent-badge grid size-6 shrink-0 place-items-center rounded-full font-display text-xs font-bold">
                  {i + 1}
                </span>
                <span dir="auto">{step}</span>
              </li>
            ))}
          </ol>
          <p className="rounded-2xl bg-black/25 p-3 text-sm ring-1 ring-white/10">
            <span className="accent-text font-bold">On your CV: </span>
            <span dir="auto" className="text-ink/80">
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
          className="press -ml-2 flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-ink/65 hover:text-ink"
        >
          {open ? "Hide the steps" : `Show the steps (${quest.steps.length})`}
          <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onCycle}
          aria-label={`Status: ${STATUS[status].label}. Tap to move to ${STATUS[STATUS[status].next].label}`}
          className={`press flex min-h-11 items-center gap-2 rounded-full px-4 font-display text-[15px] font-bold ${pill}`}
        >
          <StatusIcon status={status} />
          {STATUS[status].label}
        </button>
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
    <section aria-label="Resume lines" className="tile p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-[20px] font-bold">
          <span aria-hidden="true">📄</span> Resume lines
          {lines.length > 0 && <span className="chip rounded-full px-2 py-0.5 text-xs tabular-nums">{lines.length}</span>}
        </h2>
        {lines.length > 0 && (
          <button type="button" onClick={copyAll} className="press accent-solid min-h-11 shrink-0 rounded-full px-4 font-display text-sm font-bold">
            Copy all
          </button>
        )}
      </div>
      {lines.length === 0 ? (
        <p className="mt-2 text-sm text-ink/60">Finish a quest and its resume line lands here, ready to paste into your CV.</p>
      ) : (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-snug select-text marker:text-[var(--accent)]">
          {lines.map((line, i) => (
            <li key={i} dir="auto">
              {line}
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-2 min-h-5 text-sm font-semibold">
        {copy === "copied" && <span className="accent-text">Copied</span>}
        {copy === "failed" && <span className="text-ink/80">Couldn&apos;t copy. Press and hold the lines to select them instead.</span>}
      </p>
    </section>
  );
}

/**
 * Quests: three status filters, one card per quest (tap its status to move it on: to do, doing, done,
 * back to to do), and the resume lines of every finished quest with "Copy all". A quest whose status
 * changes stays in view until the filter changes, so it never vanishes under his finger.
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
    <div className="flex flex-col gap-4" style={accentStyle(SECTIONS.levelup.accent)}>
      <header className="tile p-5">
        <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Level up</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h1 className="font-display text-[40px] leading-none font-bold tracking-tight">Quests</h1>
          <span aria-hidden="true" className="accent-badge grid size-14 place-items-center rounded-2xl text-3xl">
            🏆
          </span>
        </div>
        <p className="mt-4 font-display text-[20px] font-bold">
          <span className="accent-text text-[30px] tabular-nums">{done}</span> of {quests.length} done
        </p>
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="accent-solid h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${quests.length ? (done / quests.length) * 100 : 0}%` }} />
        </div>
      </header>

      <ResumePanel lines={lines} />

      <div role="group" aria-label="Show quests" className="grid grid-cols-3 gap-2 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/10">
        {FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter === s}
            onClick={() => choose(s)}
            className={`press flex min-h-11 items-center justify-center gap-1.5 rounded-full font-display text-sm font-bold ${filter === s ? "accent-solid" : "text-ink/65 hover:text-ink"}`}
          >
            {STATUS[s].label}
            <span className={`tabular-nums ${filter === s ? "opacity-70" : "text-ink/45"}`}>{count(s)}</span>
          </button>
        ))}
      </div>

      {failed && (
        <p role="alert" className="text-sm font-semibold text-[var(--color-wrong)]">
          Couldn&apos;t save that. Try again.
        </p>
      )}

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink/55">
          {filter === "done" ? "Nothing finished yet. Your first one is a tap away." : filter === "doing" ? "Nothing in progress. Start one from To do." : "Everything is under way. Nice."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((q) => (
            <li key={q.id}>
              <QuestCard quest={q} status={statusOf(q)} justDone={justDone === q.id} onCycle={() => cycle(q)} />
            </li>
          ))}
        </ul>
      )}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4">
        {justDone && (
          <p className="rise accent-solid flex items-center gap-2 rounded-full px-5 py-3 font-display text-[15px] font-bold">
            <span aria-hidden="true" className="text-lg">
              🎉
            </span>
            Quest done! Its line is in your resume.
          </p>
        )}
      </div>
    </div>
  );
}
