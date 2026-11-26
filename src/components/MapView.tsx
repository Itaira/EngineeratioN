"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Course, Topic } from "@/lib/curriculum/types";
import type { Progress } from "@/lib/progress/types";
import { accentStyle } from "./sections";

/** What the Map reads of a course; a full `Course` fits. The page sends only these fields to the client. */
export type MapCourse = Pick<Course, "id" | "name" | "nameHe" | "kind" | "term"> & { topics: MapTopic[] };
type MapTopic = Pick<Topic, "id" | "title" | "unit">;

type MapViewProps = {
  courses: MapCourse[];
  topics: Progress["topics"];
  currentCourseIds: string[];
  /** The topic already requested from the Map (`progress.requestedTopicId`), shown as requested. */
  requestedTopicId?: string | null;
  /** "Teach me this tomorrow": the page passes the Server Action. A rejection shows a retry line. */
  onRequest: (topicId: string) => void | Promise<unknown>;
};

export type MapGroup = { key: string; name: string; emoji: string; accent: string; courses: MapCourse[] };
type NodeState = "lit" | "half" | "requested" | "dim";

/**
 * The degree in five groups. "Year 1" is the mandatory courses below the highest current term,
 * "Coming up" the mandatory ones not taken now at that term or later (so a same-term course he is not
 * taking, such as Physics Lab, lands there). With no current course every mandatory course is coming up.
 */
export function mapGroups(courses: MapCourse[], currentCourseIds: string[]): MapGroup[] {
  const current = new Set(currentCourseIds);
  const terms = courses.filter((c) => current.has(c.id) && c.term !== null).map((c) => c.term as number);
  const highest = terms.length > 0 ? Math.max(...terms) : 0;
  const rest = courses.filter((c) => !current.has(c.id));
  return [
    { key: "now", name: "This semester", emoji: "📍", accent: "var(--color-spark)", courses: courses.filter((c) => current.has(c.id)) },
    {
      key: "past",
      name: "Year 1",
      emoji: "🏁",
      accent: "var(--color-wider)",
      courses: rest.filter((c) => c.kind === "mandatory" && (c.term ?? 0) < highest),
    },
    {
      key: "next",
      name: "Coming up",
      emoji: "🧭",
      accent: "var(--color-signal)",
      courses: rest.filter((c) => c.kind === "mandatory" && (c.term ?? 0) >= highest),
    },
    { key: "tracks", name: "Tracks", emoji: "🛰️", accent: "var(--color-founder)", courses: rest.filter((c) => c.kind === "track") },
    { key: "extras", name: "Industry skills", emoji: "🛠️", accent: "var(--color-levelup)", courses: rest.filter((c) => c.kind === "extra") },
  ];
}

function stateOf(topicId: string, topics: Progress["topics"], requested: string | null): NodeState {
  const t = topics[topicId];
  if (t?.done) return "lit";
  if (t) return "half";
  return topicId === requested ? "requested" : "dim";
}

const STATE_TEXT: Record<NodeState, string> = {
  lit: "lit",
  half: "started",
  requested: "requested for your next Spark",
  dim: "not lit yet",
};

const doneCount = (course: MapCourse, topics: Progress["topics"]) => course.topics.filter((t) => topics[t.id]?.done).length;

/** A row of the map's constellation: one 44px cell per topic, a 28px star in each, joined in teaching order. */
const COLUMNS = 6;

function Star({ state }: { state: NodeState }) {
  return <span aria-hidden="true" className={`map-star map-star-${state}`} />;
}

type Selected = { topic: MapTopic; course: MapCourse; accent: string; trigger: HTMLElement };

function Cluster({
  course,
  topics,
  requested,
  onPick,
}: {
  course: MapCourse;
  topics: Progress["topics"];
  requested: string | null;
  onPick: (topic: MapTopic, course: MapCourse, trigger: HTMLElement) => void;
}) {
  const done = doneCount(course, topics);
  const total = course.topics.length;
  const states = course.topics.map((t) => stateOf(t.id, topics, requested));

  return (
    <section aria-label={course.name} className="tile p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[17px] leading-tight font-bold">{course.name}</h3>
          <p dir="rtl" lang="he" className="mt-0.5 truncate text-left text-xs text-ink/45">
            {course.nameHe}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 font-display text-sm font-bold tabular-nums ${done > 0 ? "chip" : "bg-white/5 text-ink/50"}`}>
          {done} / {total}
        </span>
      </div>
      <ol className="mt-3 grid" style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(44px, 1fr))` }}>
        {course.topics.map((topic, i) => {
          const state = states[i];
          const joined = i % COLUMNS !== COLUMNS - 1 && i < total - 1;
          const litLink = joined && state === "lit" && states[i + 1] === "lit";
          const label = `${topic.title}, ${STATE_TEXT[state]}`;
          const served = topics[topic.id];
          const cell = "relative z-10 grid size-11 place-items-center justify-self-center rounded-full outline-offset-0";
          return (
            <li key={topic.id} className="relative grid h-11 place-items-center">
              {joined && <span aria-hidden="true" className={`map-link ${litLink ? "map-link-lit" : ""}`} />}
              {served ? (
                <Link href={`/lesson/${served.dropDate}/spark`} aria-label={label} title={topic.title} data-state={state} className={`press ${cell}`}>
                  <Star state={state} />
                </Link>
              ) : (
                <button
                  type="button"
                  aria-label={label}
                  title={topic.title}
                  data-state={state}
                  onClick={(e) => onPick(topic, course, e.currentTarget)}
                  className={`press ${cell}`}
                >
                  <Star state={state} />
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Group({
  group,
  topics,
  requested,
  initiallyOpen,
  onPick,
}: {
  group: MapGroup;
  topics: Progress["topics"];
  requested: string | null;
  initiallyOpen: boolean;
  onPick: (topic: MapTopic, course: MapCourse, trigger: HTMLElement, accent: string) => void;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const total = group.courses.reduce((n, c) => n + c.topics.length, 0);
  const lit = group.courses.reduce((n, c) => n + doneCount(c, topics), 0);
  const bodyId = `map-group-${group.key}`;
  if (group.courses.length === 0) return null;

  return (
    <div style={accentStyle(group.accent)} className="flex flex-col gap-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="press tile flex items-center gap-3 p-4 text-left"
      >
        <span aria-hidden="true" className="accent-badge grid size-11 shrink-0 place-items-center rounded-2xl text-[22px]">
          {group.emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[20px] leading-tight font-bold">{group.name}</span>
          <span className="mt-1 block text-xs font-semibold text-ink/55">
            {group.courses.length} {group.courses.length === 1 ? "course" : "courses"} · <span className="accent-text tabular-nums">{lit}</span> of {total} lit
          </span>
          <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10">
            <span className="accent-solid block h-full rounded-full" style={{ width: `${total ? (lit / total) * 100 : 0}%` }} />
          </span>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-5 shrink-0 text-ink/50 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div id={bodyId} className="flex flex-col gap-3">
          {group.courses.map((course) => (
            <Cluster key={course.id} course={course} topics={topics} requested={requested} onPick={(t, c, el) => onPick(t, c, el, group.accent)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The whole degree as a field of tiny stars, one per topic, in each group's colour. Decoration only. */
function Sky({ groups, topics }: { groups: MapGroup[]; topics: Progress["topics"] }) {
  return (
    <div aria-hidden="true" className="mt-4 flex flex-wrap gap-[3px]">
      {groups.flatMap((g) =>
        g.courses.flatMap((c) =>
          c.topics.map((t) => {
            const s = topics[t.id];
            const cls = s?.done ? "sky-lit" : s ? "sky-half" : "sky-dim";
            return <span key={t.id} className={`sky-star ${cls}`} style={{ "--accent": g.accent } as CSSProperties} />;
          }),
        ),
      )}
    </div>
  );
}

function Sheet({
  selected,
  requested,
  status,
  onClose,
  onRequest,
}: {
  selected: Selected;
  requested: string | null;
  status: "idle" | "sending" | "failed";
  onClose: () => void;
  onRequest: () => void;
}) {
  const { topic, course, accent } = selected;
  const closeRef = useRef<HTMLButtonElement>(null);
  const isRequested = requested === topic.id;
  const other = requested && !isRequested ? requested : null;
  const otherTitle = other ? course.topics.find((t) => t.id === other)?.title : undefined;
  const position = course.topics.indexOf(topic) + 1;

  // The latest onClose, so the focus and Escape effect below runs once per opening, not on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-sheet-title"
        style={accentStyle(accent)}
        className="tile rise relative w-full max-w-[430px] rounded-b-none px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">{course.name}</p>
            <p className="mt-1 text-xs font-semibold text-ink/50">
              Unit {topic.unit} · topic {position} of {course.topics.length}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="press -mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink/60 hover:bg-white/5 hover:text-ink">
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <h2 id="map-sheet-title" className="mt-3 font-display text-[26px] leading-tight font-bold tracking-tight text-balance">
          {topic.title}
        </h2>

        {isRequested ? (
          <p role="status" className="mt-5 flex items-center gap-3 rounded-2xl bg-black/25 p-4 text-[15px] font-semibold ring-1 ring-white/10">
            <span aria-hidden="true" className="text-2xl">
              ✨
            </span>
            <span>Requested. It will be your next Spark.</span>
          </p>
        ) : (
          <>
            <p className="mt-2 text-[15px] text-ink/70">Not lit yet. Want it as your next Spark?</p>
            {otherTitle && <p className="mt-1 text-sm text-ink/50">This replaces your request for “{otherTitle}”.</p>}
            {other && !otherTitle && <p className="mt-1 text-sm text-ink/50">This replaces the topic you requested before.</p>}
            <button
              type="button"
              onClick={onRequest}
              disabled={status === "sending"}
              className="press accent-solid mt-5 flex min-h-13 w-full items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold disabled:opacity-60"
            >
              {status === "sending" && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
              Teach me this tomorrow
            </button>
            {status === "failed" && (
              <p role="alert" className="mt-3 text-sm font-semibold text-[var(--color-wrong)]">
                Couldn&apos;t request it. Try again.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The Map: every course as a cluster of topic stars. Lit (done) and half-lit (served, not done) stars
 * open their lesson; a dim one opens a sheet offering "Teach me this tomorrow". Presentational: the
 * page passes the courses, progress and the request action.
 */
export function MapView({ courses, topics, currentCourseIds, requestedTopicId = null, onRequest }: MapViewProps) {
  const groups = mapGroups(courses, currentCourseIds);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [localRequest, setLocalRequest] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "failed">("idle");
  const requested = localRequest ?? requestedTopicId;

  const total = courses.reduce((n, c) => n + c.topics.length, 0);
  const lit = courses.reduce((n, c) => n + doneCount(c, topics), 0);
  const started = Object.values(topics).filter((t) => !t.done).length;
  const firstOpen = groups.find((g) => g.courses.length > 0)?.key;

  function close() {
    selected?.trigger.focus();
    setSelected(null);
    setStatus("idle");
  }

  async function request() {
    if (!selected || status === "sending") return;
    setStatus("sending");
    try {
      await onRequest(selected.topic.id);
      setLocalRequest(selected.topic.id);
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header style={accentStyle("var(--color-wider)")} className="tile p-5">
        <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Your degree</p>
        <h1 className="mt-1 font-display text-[40px] leading-none font-bold tracking-tight">Map</h1>
        <p className="mt-4 font-display text-[22px] leading-tight font-bold">
          <span className="accent-text text-[34px] tabular-nums">{lit}</span> of {total} topics lit
        </p>
        {started > 0 && <p className="mt-1 text-sm text-ink/60">{started} more started. Finish the lesson to light it.</p>}
        <Sky groups={groups} topics={topics} />
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-ink/60">
          {(["lit", "half", "requested", "dim"] as const).map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="inline-flex scale-[0.6]">
                <Star state={s} />
              </span>
              {s === "lit" ? "Done" : s === "half" ? "Started" : s === "requested" ? "Requested" : "Not yet"}
            </li>
          ))}
        </ul>
      </header>

      {groups.map((g) => (
        <Group
          key={g.key}
          group={g}
          topics={topics}
          requested={requested}
          initiallyOpen={g.key === firstOpen}
          onPick={(topic, course, trigger, accent) => {
            setStatus("idle");
            setSelected({ topic, course, trigger, accent });
          }}
        />
      ))}

      {selected && <Sheet selected={selected} requested={requested} status={status} onClose={close} onRequest={request} />}
    </div>
  );
}
