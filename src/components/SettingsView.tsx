"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { RebuildResult } from "@/app/actions/settings";
import { he } from "@/i18n/he";
import type { PushSub } from "@/lib/push/service";
import { clearOfflineCaches } from "@/lib/pwa/client";
import type { SectionId } from "@/lib/content/schema";
import type { SectionStatuses } from "@/lib/drop/read";
import { shortDay } from "@/lib/time";
import { IconCheck, IconLogout, Spinner } from "./keynote/icons";
import { RollingNumber } from "./keynote/RollingNumber";
import { FIELD, PILL_FROST, PILL_INK, Rail } from "./keynote/stage";
import { MorningNotification } from "./MorningNotification";
import { Panel } from "./Panel";
import { SECTIONS, accentStyle } from "./sections";
import { Slider } from "./widgets/Slider";

/** What Settings reads of a mandatory course; the page sends only these fields. */
export type SettingsCourse = { id: string; name: string; term: number | null; maxUnit: number; topics: { unit: number; title: string }[] };
// `name` and each topic's `title` are the Hebrew ones (`nameHe`, `titleHe`); the page picks them.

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
  /** "Rewrite today's drop": every section rebuilt, even the ready ones (asks for a second tap first). */
  onRewrite: () => Promise<RebuildResult>;
  /** The server's VAPID public key, or null when notifications are not configured. */
  vapidPublicKey: string | null;
  onSubscribePush: (sub: PushSub) => Promise<void>;
  onUnsubscribePush: (endpoint: string) => Promise<void>;
  logout: () => void | Promise<void>;
};

const TERM_NAMES: Record<number, string> = he.settings.terms;
/** How long the rewrite's "tap again" waits for the second tap. */
const CONFIRM_MS = 4000;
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
    <div className="mt-5 flex min-h-11 items-center gap-4">
      <button type="button" onClick={onSave} disabled={disabled || state === "saving"} className={`${PILL_FROST} px-6`}>
        {state === "saving" && <Spinner />}
        {he.common.save}
      </button>
      <span role="status" className="text-[14px]">
        {state === "saved" && (
          <span className="flex items-center gap-1.5 text-[var(--accent)]">
            <IconCheck className="size-4" strokeWidth={2} />
            {he.common.saved}
          </span>
        )}
      </span>
      {state === "failed" && (
        <span role="alert" className="text-[14px] text-wrong">
          {he.common.saveFailed}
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
    <Panel id="settings-courses" title={he.settings.courses} accent="var(--color-spark)">
      <p className="max-w-[40ch] text-[15px] leading-snug text-mute">{he.settings.coursesHint}</p>
      {terms.map((term) => (
        <fieldset key={term} className="mt-6">
          <legend className="text-[13px] text-mute">{TERM_NAMES[term] ?? he.settings.otherTerm}</legend>
          <ul className="mt-1">
            {courses
              .filter((c) => (c.term ?? 0) === term)
              .map((c) => (
                <li key={c.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3.5 text-[16px] tracking-[-0.01em]">
                    <input type="checkbox" checked={ticked.has(c.id)} onChange={() => toggle(c.id)} className="led-check" />
                    <span className={ticked.has(c.id) ? "text-ink" : "text-mute"}>{c.name}</span>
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
  save: [state, run],
}: {
  courses: SettingsCourse[];
  markers: Record<string, number>;
  markerSetOn: Record<string, string>;
  onSave: SettingsViewProps["onSaveMarkers"];
  /** Owned by SettingsView: a save changes `markerSetOn`, which remounts this panel, and "Saved" must survive that. */
  save: ReturnType<typeof useSave>;
}) {
  const [values, setValues] = useState(markers);
  const [moved, setMoved] = useState<Set<string>>(new Set());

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
    <Panel id="settings-markers" title={he.settings.markers} accent="var(--color-spark)">
      <p className="max-w-[40ch] text-[15px] leading-snug text-mute">{he.settings.markersHint}</p>
      {courses.length === 0 ? (
        <p className="mt-4 text-[15px] text-mute">{he.settings.markersEmpty}</p>
      ) : (
        <div className="mt-3 flex flex-col">
          {courses.map((c) => {
            const unit = values[c.id] ?? 1;
            const here = c.topics.filter((t) => t.unit === unit);
            const setOn = markerSetOn[c.id];
            return (
              <div key={c.id} role="group" aria-label={c.name} className="py-5">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 className="text-[17px] leading-tight font-bold">{c.name}</h3>
                  {!moved.has(c.id) &&
                    (setOn ? (
                      <span className="shrink-0 text-[12px] text-[var(--accent)]">{he.settings.setByYou(shortDay(setOn))}</span>
                    ) : (
                      <span className="shrink-0 text-[12px] text-mute">{he.settings.estimated}</span>
                    ))}
                </div>
                <Slider
                  spec={{ label: he.settings.about, min: 1, max: c.maxUnit, default: unit, step: 1, unit: "" }}
                  value={unit}
                  format={he.settings.unit}
                  onChange={(v) => {
                    setValues((m) => ({ ...m, [c.id]: v }));
                    setMoved((s) => new Set(s).add(c.id));
                  }}
                />
                <ul className="mt-1.5 flex flex-col gap-1">
                  {here.length === 0 ? (
                    <li className="text-[14px] text-mute">{he.settings.noTopic}</li>
                  ) : (
                    here.map((t) => (
                      <li key={t.title} className="flex items-start gap-2.5 text-[14px] leading-snug text-ink/90">
                        <span aria-hidden="true" className="mt-[0.45em] size-1.5 shrink-0 rounded-full bg-[var(--accent)] shadow-[0_0_6px_var(--accent)]" />
                        {t.title}
                      </li>
                    ))
                  )}
                </ul>
                {setOn && (
                  <button type="button" onClick={() => backToEstimate(c.id)} disabled={state === "saving"} className={`${PILL_FROST} mt-3`}>
                    {he.settings.useEstimate}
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
    <Panel id="settings-semester" title={he.settings.semester} accent="var(--color-spark)">
      <label className="block">
        <span className="mb-2 block text-[15px] text-mute">{he.settings.semesterLabel}</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${FIELD} min-h-12 font-mono text-[16px] tracking-tight [color-scheme:dark] sm:max-w-[260px]`} />
      </label>
      <p className="mt-2 text-[13px] text-mute">{he.settings.semesterHint}</p>
      <SaveRow state={state} onSave={() => run(() => onSave(date))} disabled={!date} />
    </Panel>
  );
}

/** A big number that rolls into place, its limit in grey ("מתוך 15$"), and the luminous rail under it. */
function Meter({ label, value, max, text, limit, figure, small = false }: { label: string; value: number; max: number; text: string; limit: string; figure: ReactNode; small?: boolean }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <p className="text-[14px] text-mute">{label}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span aria-hidden="true" dir="ltr" className={`leading-none font-medium tracking-[-0.05em] ${small ? "text-[36px]" : "text-[60px]"} ${value > 0 ? "text-ink" : "text-ink/45"}`}>
          {figure}
        </span>
        <span aria-hidden="true" className="text-[13px] text-mute">
          {limit}
        </span>
        <span className="sr-only">{text}</span>
      </p>
      <Rail label={label} value={value} max={max} text={text} warn={pct >= 90} className="mt-2" />
    </div>
  );
}

function SpendingPanel({ spend }: { spend: SettingsViewProps["spend"] }) {
  const cents = Math.round(spend.costUsd * 100);
  return (
    <Panel id="settings-spending" title={he.settings.spending} accent="var(--color-spark)">
      <div className="mt-2 flex flex-col gap-7">
        <Meter
          label={he.settings.thisMonth}
          value={spend.costUsd}
          max={spend.ceilingUsd}
          text={he.settings.of(`$${spend.costUsd.toFixed(2)}`, `$${spend.ceilingUsd}`)}
          limit={he.settings.of("", `$${spend.ceilingUsd}`).trim()}
          figure={
            <span className="inline-flex items-baseline">
              <span className="me-0.5 text-[0.55em] text-mute">$</span>
              <RollingNumber value={Math.floor(cents / 100)} />
              <span>.</span>
              <RollingNumber value={cents % 100} pad={2} delay={0.1} />
            </span>
          }
        />
        <Meter
          small
          label={he.settings.onDemand}
          value={spend.onDemandToday}
          max={spend.dailyCap}
          text={he.settings.of(String(spend.onDemandToday), String(spend.dailyCap))}
          limit={he.settings.of("", String(spend.dailyCap)).trim()}
          figure={<RollingNumber value={spend.onDemandToday} />}
        />
      </div>
      <p className="mt-5 max-w-[42ch] text-[13px] leading-snug text-mute">{he.settings.spendingNote}</p>
    </Panel>
  );
}

/**
 * Today's drop: each section's light and status, "Generate" (or "Repair") which keeps the sections
 * that are ready, and "Rewrite", which rebuilds every section (so an English drop from before the app
 * went Hebrew can be replaced the same day). Rewrite discards ready work, so it asks for a second tap
 * within a few seconds. Both share one pending state and one message line.
 */
function DropPanel({ initial, onRebuild, onRewrite }: { initial: SectionStatuses | null; onRebuild: SettingsViewProps["onRebuild"]; onRewrite: SettingsViewProps["onRewrite"] }) {
  const [sections, setSections] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"build" | "rewrite" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const failed = sections ? DROP_ORDER.filter((s) => sections[s] === "failed").length : 0;

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [confirming]);

  async function run(kind: "build" | "rewrite", job: () => Promise<RebuildResult>) {
    if (pending) return;
    setPending(kind);
    setMessage(null);
    try {
      const result = await job();
      setMessage(result.message);
      if (result.sections) setSections(result.sections);
    } catch {
      setMessage(he.settings.buildFailed);
    } finally {
      setPending(null);
    }
  }

  function rewrite() {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    void run("rewrite", onRewrite);
  }

  return (
    <Panel id="settings-drop" title={he.settings.drop} accent="var(--color-spark)">
      <ul className="mt-1 flex flex-col">
        {DROP_ORDER.map((s) => {
          const status = sections?.[s];
          return (
            <li key={s} className="flex min-h-11 items-center justify-between gap-3" style={accentStyle(SECTIONS[s].accent)}>
              <span className="flex items-center gap-3 text-[16px]">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${
                    status === "ok"
                      ? "bg-[var(--accent)] shadow-[0_0_10px_2px_var(--accent)]"
                      : status === "failed"
                        ? "bg-wrong shadow-[0_0_10px_2px_var(--color-wrong)]"
                        : "shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.4)]"
                  }`}
                />
                <span>{SECTIONS[s].name}</span>
              </span>
              {/* A failed section says only that it was not built; why stays in the server log. */}
              <span className={`text-[13px] ${status === "failed" ? "text-wrong" : status === "ok" ? "text-ink" : "text-mute"}`}>
                {status === "ok" ? he.settings.dropStatus.ok : status === "failed" ? he.settings.dropStatus.failed : he.settings.dropStatus.none}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void run("build", onRebuild)} disabled={pending !== null} className={PILL_INK}>
          {pending === "build" && <Spinner />}
          {pending === "build" ? he.common.building : failed > 0 ? he.settings.repair : he.settings.generate}
        </button>
        <button
          type="button"
          onClick={rewrite}
          disabled={pending !== null}
          aria-describedby="settings-rewrite-hint"
          className={
            confirming
              ? "press inline-flex min-h-11 items-center gap-2 rounded-full bg-wrong px-5 text-[15px] font-semibold text-black shadow-[0_0_24px_-4px_var(--color-wrong)] disabled:opacity-50"
              : `${PILL_FROST} px-5`
          }
        >
          {pending === "rewrite" && <Spinner />}
          {pending === "rewrite" ? he.settings.rewriting : confirming ? he.settings.rewriteConfirm : he.settings.rewrite}
        </button>
      </div>
      <p id="settings-rewrite-hint" className="mt-3 max-w-[44ch] text-[13px] leading-snug text-mute">
        {he.settings.rewriteHint}
      </p>
      <p role="status" className="mt-3 min-h-5 text-[14px] text-mute">
        {pending === "build" ? he.settings.pendingNote : pending === "rewrite" ? he.settings.rewriteNote : message}
      </p>
    </Panel>
  );
}

/** Settings: current courses, lecture markers, semester start, spend, today's drop, the morning notification and log out. Each panel saves on its own button. */
export function SettingsView(props: SettingsViewProps) {
  const current = props.currentCourseIds.map((id) => props.courses.find((c) => c.id === id)).filter((c): c is SettingsCourse => Boolean(c));
  const markersSave = useSave();
  return (
    <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-20">
      <div>
        {/* Remounts when the course list or a marker's origin changes, so the sliders show the server's
            values (a newly ticked course, or the estimate after "Use estimate"). */}
        <MarkersPanel
          key={`${props.currentCourseIds.join(",")}|${JSON.stringify(props.markerSetOn)}`}
          courses={current}
          markers={props.markers}
          markerSetOn={props.markerSetOn}
          onSave={props.onSaveMarkers}
          save={markersSave}
        />
        <CoursesPanel courses={props.courses} currentCourseIds={props.currentCourseIds} onSave={props.onSaveCourses} />
      </div>
      <div>
        <SpendingPanel spend={props.spend} />
        <DropPanel initial={props.dropSections} onRebuild={props.onRebuild} onRewrite={props.onRewrite} />
        <SemesterPanel semesterStart={props.semesterStart} onSave={props.onSaveSemesterStart} />
        <MorningNotification vapidPublicKey={props.vapidPublicKey} onSubscribe={props.onSubscribePush} onUnsubscribe={props.onUnsubscribePush} />
        {/* Saved pages hold his data on this device: forget them before the session ends. */}
        <form action={props.logout} onSubmit={() => void clearOfflineCaches()} className="py-8 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]">
          <button type="submit" className={`${PILL_FROST} h-[54px] px-6`}>
            <IconLogout className="size-[18px]" />
            {he.settings.logout}
          </button>
        </form>
      </div>
    </div>
  );
}
