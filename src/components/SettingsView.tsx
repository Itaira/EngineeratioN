"use client";

import { useEffect, useState } from "react";
import type { RebuildResult } from "@/app/actions/settings";
import type { PushSub } from "@/lib/push/service";
import { clearOfflineCaches } from "@/lib/pwa/client";
import type { SectionId } from "@/lib/content/schema";
import type { SectionStatuses } from "@/lib/drop/read";
import { shortDay } from "@/lib/time";
import { MorningNotification } from "./MorningNotification";
import { Panel } from "./Panel";
import { SECTIONS, accentStyle } from "./sections";
import { Slider } from "./widgets/Slider";

/** What Settings reads of a mandatory course; the page sends only these fields. */
export type SettingsCourse = { id: string; name: string; term: number | null; maxUnit: number; topics: { unit: number; title: string }[] };

type SettingsViewProps = {
  /** Mandatory courses, in curriculum order. */
  courses: SettingsCourse[];
  currentCourseIds: string[];
  /** Each current course's marker as the picker sees it (`markerFor`). */
  markers: Record<string, number>;
  /** The day he set each marker he set (course id to date); the rest are estimated from the semester start. */
  markerSetOn: Record<string, string>;
  semesterStart: string;
  spend: { costUsd: number; ceilingUsd: number; onDemandToday: number; dailyCap: number };
  /** Today's drop, section by section; null when there is none yet. */
  dropSections: SectionStatuses | null;
  onSaveCourses: (ids: string[]) => Promise<void>;
  /** A unit sets that course's marker; null goes back to the estimate. */
  onSaveMarkers: (markers: Record<string, number | null>) => Promise<void>;
  onSaveSemesterStart: (date: string) => Promise<void>;
  onRebuild: () => Promise<RebuildResult>;
  /** The server's VAPID public key, or null when notifications are not configured. */
  vapidPublicKey: string | null;
  onSubscribePush: (sub: PushSub) => Promise<void>;
  onUnsubscribePush: (endpoint: string) => Promise<void>;
  logout: () => void | Promise<void>;
};

const TERM_NAMES: Record<number, string> = {
  1: "Year 1 · Semester A",
  2: "Year 1 · Semester B",
  3: "Year 2 · Semester A",
  4: "Year 2 · Semester B",
  5: "Year 3",
};
const DROP_ORDER: SectionId[] = ["spark", "wider", "signal", "founder"];

type SaveState = "idle" | "saving" | "saved" | "failed";

/** One section's Save: "Saved" for a few seconds after it succeeds, a retry line if it fails. */
function useSave(): [SaveState, (job: () => Promise<void>) => Promise<void>] {
  const [state, setState] = useState<SaveState>("idle");
  useEffect(() => {
    if (state !== "saved") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);
  async function run(job: () => Promise<void>) {
    setState("saving");
    try {
      await job();
      setState("saved");
    } catch {
      setState("failed");
    }
  }
  return [state, run];
}

function SaveRow({ state, onSave, disabled = false }: { state: SaveState; onSave: () => void; disabled?: boolean }) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        type="button"
        onClick={onSave}
        disabled={disabled || state === "saving"}
        className="press accent-solid flex min-h-12 items-center gap-2 rounded-full px-6 font-display font-bold disabled:opacity-50 disabled:shadow-none"
      >
        {state === "saving" && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
        Save
      </button>
      <span role="status" className="text-sm font-bold">
        {state === "saved" && (
          <span className="accent-text flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
              <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Saved
          </span>
        )}
      </span>
      {state === "failed" && (
        <span role="alert" className="text-sm font-semibold text-[var(--color-wrong)]">
          Couldn&apos;t save. Try again.
        </span>
      )}
    </div>
  );
}

function CoursesPanel({ courses, currentCourseIds, onSave }: { courses: SettingsCourse[]; currentCourseIds: string[]; onSave: SettingsViewProps["onSaveCourses"] }) {
  const [ticked, setTicked] = useState(() => new Set(currentCourseIds));
  const [state, run] = useSave();
  const terms = [...new Set(courses.map((c) => c.term ?? 0))].sort((a, b) => a - b);

  function toggle(id: string) {
    setTicked((t) => {
      const next = new Set(t);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Panel id="settings-courses" title="My courses" emoji="🎓" accent="var(--color-spark)">
      <p className="text-sm text-ink/60">Tick what you&apos;re taking this semester. Spark draws half its lessons from these.</p>
      {terms.map((term) => (
        <fieldset key={term} className="mt-4">
          <legend className="text-[11px] font-bold tracking-[0.14em] text-ink/50 uppercase">{TERM_NAMES[term] ?? "Other"}</legend>
          <ul className="mt-1.5">
            {courses
              .filter((c) => (c.term ?? 0) === term)
              .map((c) => (
                <li key={c.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-1 text-[15px] hover:bg-white/[0.03]">
                    <input type="checkbox" checked={ticked.has(c.id)} onChange={() => toggle(c.id)} className="size-5 shrink-0 accent-[var(--accent)]" />
                    <span className={ticked.has(c.id) ? "font-semibold" : "text-ink/75"}>{c.name}</span>
                  </label>
                </li>
              ))}
          </ul>
        </fieldset>
      ))}
      <SaveRow state={state} onSave={() => run(() => onSave(courses.filter((c) => ticked.has(c.id)).map((c) => c.id)))} />
    </Panel>
  );
}

function MarkersPanel({
  courses,
  markers,
  markerSetOn,
  onSave,
}: {
  courses: SettingsCourse[];
  markers: Record<string, number>;
  markerSetOn: Record<string, string>;
  onSave: SettingsViewProps["onSaveMarkers"];
}) {
  const [values, setValues] = useState(markers);
  const [moved, setMoved] = useState<Set<string>>(new Set());
  const [state, run] = useSave();

  function backToEstimate(id: string) {
    void run(async () => {
      await onSave({ [id]: null });
      setMoved((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    });
  }

  function save() {
    const changed = Object.fromEntries([...moved].map((id) => [id, values[id]]));
    void run(async () => {
      await onSave(changed);
      setMoved(new Set());
    });
  }

  return (
    <Panel id="settings-markers" title="Where I am" emoji="📍" accent="var(--color-wider)">
      <p className="text-sm text-ink/60">Drag each course to where the lectures are. Spark reinforces what was just taught and never jumps ahead.</p>
      {courses.length === 0 ? (
        <p className="mt-4 text-sm text-ink/60">Tick a course above to place its marker.</p>
      ) : (
        <div className="mt-2 flex flex-col divide-y divide-white/[0.06]">
          {courses.map((c) => {
            const unit = values[c.id] ?? 1;
            const here = c.topics.filter((t) => t.unit === unit);
            const setOn = markerSetOn[c.id];
            return (
              <div key={c.id} role="group" aria-label={c.name} className="py-4">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <h3 className="font-display text-[16px] leading-tight font-bold">{c.name}</h3>
                  {!moved.has(c.id) &&
                    (setOn ? (
                      <span className="chip shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold">Set by you on {shortDay(setOn)}</span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-ink/55">Estimated</span>
                    ))}
                </div>
                <Slider
                  spec={{ label: "I'm about here: ", min: 1, max: c.maxUnit, default: unit, step: 1, unit: "" }}
                  value={unit}
                  format={(v) => `unit ${v}`}
                  onChange={(v) => {
                    setValues((m) => ({ ...m, [c.id]: v }));
                    setMoved((s) => new Set(s).add(c.id));
                  }}
                />
                <ul className="mt-1 flex flex-col gap-1">
                  {here.length === 0 ? (
                    <li className="text-sm text-ink/45">No lesson topic sits at this unit.</li>
                  ) : (
                    here.map((t) => (
                      <li key={t.title} className="flex items-start gap-2 text-sm text-ink/80">
                        <span aria-hidden="true" className="accent-text mt-0.5 text-xs">
                          ●
                        </span>
                        {t.title}
                      </li>
                    ))
                  )}
                </ul>
                {setOn && (
                  <button
                    type="button"
                    onClick={() => backToEstimate(c.id)}
                    disabled={state === "saving"}
                    className="press mt-2 inline-flex min-h-11 items-center rounded-full bg-white/[0.05] px-4 text-sm font-semibold text-ink/80 ring-1 ring-white/10 hover:bg-white/[0.08] disabled:opacity-60"
                  >
                    Use estimate
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <SaveRow state={state} onSave={save} disabled={moved.size === 0} />
    </Panel>
  );
}

function SemesterPanel({ semesterStart, onSave }: { semesterStart: string; onSave: SettingsViewProps["onSaveSemesterStart"] }) {
  const [date, setDate] = useState(semesterStart);
  const [state, run] = useSave();
  return (
    <Panel id="settings-semester" title="Semester start" emoji="🗓️" accent="var(--color-signal)">
      <label className="block">
        <span className="mb-1.5 block text-sm text-ink/60">First day of the semester</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="min-h-12 w-full rounded-2xl bg-white/[0.06] px-4 font-display text-[16px] font-bold text-ink ring-1 ring-white/10 [color-scheme:dark] focus:ring-[var(--accent)] focus:outline-none"
        />
      </label>
      <p className="mt-2 text-xs text-ink/50">Markers you haven&apos;t moved are estimated from this date.</p>
      <SaveRow state={state} onSave={() => run(() => onSave(date))} disabled={!date} />
    </Panel>
  );
}

function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-ink/60">{label}</span>
        <span className="font-display text-[22px] font-bold tabular-nums">{text}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Number(value.toFixed(2))} aria-valuetext={text} className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-[var(--color-wrong)]" : "accent-solid"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function SpendingPanel({ spend }: { spend: SettingsViewProps["spend"] }) {
  return (
    <Panel id="settings-spending" title="Spending" emoji="💸" accent="var(--color-levelup)">
      <div className="flex flex-col gap-5">
        <Meter label="This month" value={spend.costUsd} max={spend.ceilingUsd} text={`$${spend.costUsd.toFixed(2)} of $${spend.ceilingUsd}`} />
        <Meter label="Questions and pushback today" value={spend.onDemandToday} max={spend.dailyCap} text={`${spend.onDemandToday} of ${spend.dailyCap}`} />
      </div>
      <p className="mt-4 text-xs text-ink/50">The daily drop is never paused by questions; they stop first so the drop always has budget.</p>
    </Panel>
  );
}

function DropPanel({ initial, onRebuild }: { initial: SectionStatuses | null; onRebuild: SettingsViewProps["onRebuild"] }) {
  const [sections, setSections] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const failed = sections ? DROP_ORDER.filter((s) => sections[s] === "failed").length : 0;

  async function rebuild() {
    if (pending) return;
    setPending(true);
    setMessage(null);
    try {
      const result = await onRebuild();
      setMessage(result.message);
      if (result.sections) setSections(result.sections);
    } catch {
      setMessage("Couldn't build the drop. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel id="settings-drop" title="Today's drop" emoji="🛰️" accent="var(--color-spark)">
      <ul className="grid grid-cols-2 gap-2">
        {DROP_ORDER.map((s) => {
          const status = sections?.[s];
          return (
            <li key={s} className="flex items-center gap-2.5 rounded-2xl bg-black/20 p-3 ring-1 ring-white/[0.06]" style={accentStyle(SECTIONS[s].accent)}>
              <span aria-hidden="true" className="text-lg">
                {SECTIONS[s].emoji}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{SECTIONS[s].name}</span>
                <span className={`block text-xs font-semibold ${status === "ok" ? "accent-text" : status === "failed" ? "text-[var(--color-wrong)]" : "text-ink/45"}`}>
                  {status === "ok" ? "Ready" : status === "failed" ? "Failed" : "Not built yet"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={rebuild}
        disabled={pending}
        className="press accent-solid mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold disabled:opacity-80"
      >
        {pending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
        {pending ? "Building your drop…" : failed > 0 ? "Repair today's drop" : "Generate today's drop"}
      </button>
      <p role="status" className="mt-2 min-h-5 text-sm text-ink/80">
        {pending ? "This takes a minute or two. Sections that are ready are kept." : message}
      </p>
    </Panel>
  );
}

/** Settings: current courses, lecture markers, semester start, spend, today's drop, the morning notification and log out. Each panel saves on its own button. */
export function SettingsView(props: SettingsViewProps) {
  const current = props.currentCourseIds.map((id) => props.courses.find((c) => c.id === id)).filter((c): c is SettingsCourse => Boolean(c));
  return (
    <div className="flex flex-col gap-4">
      <CoursesPanel courses={props.courses} currentCourseIds={props.currentCourseIds} onSave={props.onSaveCourses} />
      {/* Remounts when the course list or a marker's origin changes, so the sliders show the server's
          values (a newly ticked course, or the estimate after "Use estimate"). */}
      <MarkersPanel
        key={`${props.currentCourseIds.join(",")}|${JSON.stringify(props.markerSetOn)}`}
        courses={current}
        markers={props.markers}
        markerSetOn={props.markerSetOn}
        onSave={props.onSaveMarkers}
      />
      <SemesterPanel semesterStart={props.semesterStart} onSave={props.onSaveSemesterStart} />
      <SpendingPanel spend={props.spend} />
      <DropPanel initial={props.dropSections} onRebuild={props.onRebuild} />
      <MorningNotification vapidPublicKey={props.vapidPublicKey} onSubscribe={props.onSubscribePush} onUnsubscribe={props.onUnsubscribePush} />
      {/* Saved pages hold his data on this device: forget them before the session ends. */}
      <form action={props.logout} onSubmit={() => void clearOfflineCaches()}>
        <button type="submit" className="press flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-white/[0.05] font-display text-[16px] font-bold text-ink/80 ring-1 ring-white/10 hover:bg-white/[0.08]">
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />
          </svg>
          Log out
        </button>
      </form>
    </div>
  );
}
