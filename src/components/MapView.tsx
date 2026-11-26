"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Course, Topic } from "@/lib/curriculum/types";
import type { Progress } from "@/lib/progress/types";
import { IconChevronDown, IconClose, Spinner } from "./keynote/icons";
import { RollingNumber } from "./keynote/RollingNumber";
import { PILL_INK, ScreenTop } from "./keynote/stage";
import { SKY_H, SKY_W, constellationShape, skyLayout } from "./keynote/starfield";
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

export type MapGroup = { key: string; name: string; accent: string; courses: MapCourse[] };

/**
 * The Map's one light. A topic is lit by finishing its Spark, so every lit star burns in Spark gold,
 * whichever group it belongs to; the groups are told apart by name and place, not by hue (the
 * section hues belong to their sections).
 */
const MAP_LIGHT = "var(--color-spark)";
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
    { key: "now", name: "This semester", accent: MAP_LIGHT, courses: courses.filter((c) => current.has(c.id)) },
    { key: "past", name: "Year 1", accent: MAP_LIGHT, courses: rest.filter((c) => c.kind === "mandatory" && (c.term ?? 0) < highest) },
    { key: "next", name: "Coming up", accent: MAP_LIGHT, courses: rest.filter((c) => c.kind === "mandatory" && (c.term ?? 0) >= highest) },
    { key: "tracks", name: "Tracks", accent: MAP_LIGHT, courses: rest.filter((c) => c.kind === "track") },
    { key: "extras", name: "Industry skills", accent: MAP_LIGHT, courses: rest.filter((c) => c.kind === "extra") },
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

/** Topics per constellation row: one 44px tap cell each. */
const COLUMNS = 6;

function Star({ state }: { state: NodeState }) {
  return <span aria-hidden="true" className={`map-star map-star-${state}`} />;
}

type Selected = { topic: MapTopic; course: MapCourse; accent: string; trigger: HTMLElement };

/** How bright the line between two neighbouring topics is: lit when both are, faint when one is. */
function linkTone(a: NodeState, b: NodeState): "lit" | "half" | "dark" {
  const on = (s: NodeState) => s === "lit" || s === "half";
  if (a === "lit" && b === "lit") return "lit";
  if (on(a) || on(b)) return "half";
  return "dark";
}

/**
 * One course as a constellation: its topics in teaching order as a path through 44px tap cells, in a
 * shape of its own (`constellationShape`, seeded by the course id), each star nudged off its cell's
 * centre and joined to the next by a line of light. Lit and started stars open their lesson; any other
 * opens the sheet.
 */
function Constellation({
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
  const shape = useMemo(() => constellationShape(course.id, total, COLUMNS), [course.id, total]);
  const rows = shape.rows;
  const points = shape.stars.map((s) => ({ x: s.col + 0.5 + s.fx, y: s.row + 0.5 + s.dy / 44 }));

  return (
    <section aria-label={course.name} className="py-5">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] leading-tight font-semibold tracking-[-0.02em]">{course.name}</h3>
          <p dir="rtl" lang="he" className="mt-1 text-left text-[13px] leading-snug text-mute">
            {course.nameHe}
          </p>
        </div>
        <span className={`shrink-0 pb-0.5 font-mono text-[12px] tracking-tight tabular-nums ${done > 0 ? "text-[var(--accent)]" : "text-mute"}`}>{`${done} / ${total}`}</span>
      </div>
      <ol className="relative mt-2 grid" style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(44px, 1fr))`, gridTemplateRows: `repeat(${rows}, 44px)` }}>
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${COLUMNS} ${rows}`} preserveAspectRatio="none">
          {points.slice(1).map((p, i) => {
            const tone = linkTone(states[i], states[i + 1]);
            const q = points[i];
            return (
              <line
                key={i}
                x1={q.x}
                y1={q.y}
                x2={p.x}
                y2={p.y}
                vectorEffect="non-scaling-stroke"
                strokeWidth={tone === "lit" ? 1.6 : 1}
                stroke={tone === "dark" ? "rgb(255 255 255 / 0.11)" : "var(--accent)"}
                strokeOpacity={tone === "half" ? 0.45 : 1}
                className={tone === "lit" ? "map-line-lit" : undefined}
              />
            );
          })}
        </svg>
        {course.topics.map((topic, i) => {
          const state = states[i];
          const { row, col, fx, dy } = shape.stars[i];
          const label = `${topic.title}, ${STATE_TEXT[state]}`;
          const served = topics[topic.id];
          // The whole cell is the target (at least 44px each way); the star sits where its shape puts it.
          const cell = "press relative z-10 block h-11 w-full rounded-full outline-offset-0";
          const star = (
            <span aria-hidden="true" className="absolute grid size-4 -translate-1/2 place-items-center" style={{ left: `${(0.5 + fx) * 100}%`, top: `calc(50% + ${dy}px)` }}>
              <Star state={state} />
            </span>
          );
          return (
            <li key={topic.id} className="relative h-11" style={{ gridRow: row + 1, gridColumn: col + 1 }}>
              {served ? (
                <Link href={`/lesson/${served.dropDate}/spark`} aria-label={label} title={topic.title} data-state={state} className={cell}>
                  {star}
                </Link>
              ) : (
                <button type="button" aria-label={label} title={topic.title} data-state={state} onClick={(e) => onPick(topic, course, e.currentTarget)} className={`${cell} map-star-target`}>
                  {star}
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
  const pct = total ? (lit / total) * 100 : 0;

  return (
    <div style={accentStyle(group.accent)} className="shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]">
      {/* The toggle is the group's heading, so the course names inside (h3) sit under an h2. */}
      <h2>
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)} className="press group flex w-full items-center gap-4 py-5 text-left">
        <span aria-hidden="true" className="relative grid size-3 shrink-0 place-items-center">
          <span className="size-2 rounded-full bg-[var(--accent)] shadow-[0_0_10px_2px_var(--accent)]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-[24px] leading-none font-semibold tracking-[-0.035em]">{group.name}</span>
            <span className="shrink-0 font-mono text-[12px] tracking-tight text-mute tabular-nums">
              {lit} of {total} lit
            </span>
          </span>
          <span className="mt-2 block text-[13px] text-mute">
            {group.courses.length} {group.courses.length === 1 ? "course" : "courses"}
          </span>
          <span aria-hidden="true" className="relative mt-3 block h-[3px] overflow-hidden rounded-full bg-white/[0.08]">
            <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]" style={{ width: `${pct}%` }} />
          </span>
        </span>
        <IconChevronDown className={`size-5 shrink-0 text-mute transition-transform duration-300 group-hover:text-ink motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      {open && (
        <div id={bodyId} className="pb-4">
          {group.courses.map((course) => (
            <Constellation key={course.id} course={course} topics={topics} requested={requested} onPick={(t, c, el) => onPick(t, c, el, group.accent)} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The whole degree as a night sky: every course a constellation, every topic a star in its group's
 * light (bright when lit, half when started), this semester at the heart. Decoration only; the
 * groups below are what he taps. The sky powers on group by group when the Map opens.
 */
function Sky({ groups, topics, requested }: { groups: MapGroup[]; topics: Progress["topics"]; requested: string | null }) {
  const layout = useMemo(() => {
    const courses = groups.flatMap((g) => g.courses.map((c) => ({ ...c, accent: g.accent, group: g.key })));
    const constellations = skyLayout(courses);
    return courses.map((c, i) => ({ course: c, stars: constellations[i].stars }));
  }, [groups]);

  return (
    <svg aria-hidden="true" viewBox={`0 0 ${SKY_W} ${SKY_H}`} className="block h-auto w-full overflow-visible">
      <defs>
        <filter id="sky-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <radialGradient id="sky-heart">
          <stop offset="0" stopColor="#ffd60a" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffd60a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* The light of this semester, at the heart of the sky. */}
      <circle cx={SKY_W / 2} cy={SKY_H / 2} r={260} fill="url(#sky-heart)" />
      {groups.map((g, gi) => (
        <g key={g.key} className="power-on" style={{ animationDelay: `${120 + gi * 160}ms`, "--accent": g.accent } as CSSProperties}>
          {layout
            .filter((l) => l.course.group === g.key)
            .map(({ course, stars }) => {
              const states = stars.map((s) => stateOf(s.id, topics, requested));
              const now = g.key === "now";
              return (
                <g key={course.id}>
                  <polyline
                    points={stars.map((s) => `${s.x},${s.y}`).join(" ")}
                    fill="none"
                    stroke={states.some((s) => s === "lit") ? "var(--accent)" : "#fff"}
                    strokeOpacity={states.some((s) => s === "lit") ? 0.45 : now ? 0.18 : 0.1}
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                  {stars.map((s, k) => {
                    const st = states[k];
                    if (st === "lit") {
                      return (
                        <g key={s.id}>
                          <circle cx={s.x} cy={s.y} r={13} fill="var(--accent)" opacity="0.55" filter="url(#sky-glow)" />
                          <circle cx={s.x} cy={s.y} r={5} fill="var(--accent)" />
                          <circle cx={s.x} cy={s.y} r={2.2} fill="#fff" />
                        </g>
                      );
                    }
                    if (st === "half") return <circle key={s.id} cx={s.x} cy={s.y} r={4} fill="var(--accent)" opacity="0.75" />;
                    if (st === "requested") return <circle key={s.id} cx={s.x} cy={s.y} r={6} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="3 2.4" />;
                    // Unlit: a 3px point of mid grey (never fainter than #6E6E73), a little brighter at the heart.
                    return <circle key={s.id} cx={s.x} cy={s.y} r={3.3 + s.glint * 0.9} fill={now ? "#98989D" : "#6E6E73"} />;
                  })}
                </g>
              );
            })}
        </g>
      ))}
    </svg>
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
  const dialogRef = useRef<HTMLDivElement>(null);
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
      // aria-modal: Tab cycles inside the sheet instead of wandering onto the map behind it.
      if (e.key === "Tab" && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")];
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const at = document.activeElement;
        if (e.shiftKey && (at === first || !dialogRef.current.contains(at))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (at === last || !dialogRef.current.contains(at))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    // Scroll lock: the map behind holds still while the sheet is up (wheel, touch and keys alike).
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = before;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center overscroll-contain lg:items-center">
      <div aria-hidden="true" onClick={onClose} className="sheet-backdrop absolute inset-0 bg-black/70 backdrop-blur-[3px]" />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-sheet-title"
        style={accentStyle(accent)}
        className="rise relative w-full max-w-[430px] overflow-hidden rounded-t-[30px] bg-[#0b0b0c] px-6 pt-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] lg:max-w-[480px] lg:rounded-[30px] lg:pb-8"
      >
        {/* The star being asked about, lit at the top of the sheet. */}
        <span aria-hidden="true" className="glow-pool -top-16 left-1/2 h-40 w-64 -translate-x-1/2 opacity-60" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 pt-2">
            <p className="eyebrow">
              <span className="text-ink">{course.name}</span>
            </p>
            <p className="mt-1.5 font-mono text-[12px] tracking-tight text-mute">
              Unit {topic.unit} · topic {position} of {course.topics.length}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="press -mr-3 grid size-11 shrink-0 place-items-center rounded-full text-mute hover:text-ink">
            <IconClose className="size-[18px]" strokeWidth={1.8} />
          </button>
        </div>
        <h2 id="map-sheet-title" className="relative mt-4 text-[30px] leading-[1.02] font-bold tracking-[-0.04em] text-balance">
          {topic.title}
        </h2>

        {isRequested ? (
          <p role="status" className="relative mt-6 flex items-center gap-3.5 text-[17px] leading-snug">
            <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center">
              <span className="map-star map-star-requested" />
            </span>
            <span>
              Requested. <span className="tone-quiet">It will be your next Spark.</span>
            </span>
          </p>
        ) : (
          <>
            <p className="relative mt-3 text-[17px] leading-snug text-mute">
              Not lit yet. <span className="text-ink">Want it as your next Spark?</span>
            </p>
            {otherTitle && <p className="relative mt-2 text-[14px] text-mute">This replaces your request for “{otherTitle}”.</p>}
            {other && !otherTitle && <p className="relative mt-2 text-[14px] text-mute">This replaces the topic you requested before.</p>}
            <button type="button" onClick={onRequest} disabled={status === "sending"} className={`${PILL_INK} relative mt-7 w-full`}>
              {status === "sending" && <Spinner />}
              Teach me this tomorrow
            </button>
            {status === "failed" && (
              <p role="alert" className="relative mt-3 text-[14px] text-wrong">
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
 * The Map: the degree as a starfield. Above, the whole sky and how many of its 395 stars are lit;
 * below, the five groups, each opening into its courses as constellations. Lit (done) and half-lit
 * (served, not done) stars open their lesson; a dim one opens a sheet offering "Teach me this
 * tomorrow". Presentational: the page passes the courses, progress and the request action.
 */
export function MapView({ courses, topics, currentCourseIds, requestedTopicId = null, onRequest }: MapViewProps) {
  const groups = useMemo(() => mapGroups(courses, currentCourseIds), [courses, currentCourseIds]);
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
    <div className="lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:gap-x-20">
      <header className="lg:sticky lg:top-10" style={accentStyle("var(--color-spark)")}>
        <ScreenTop>
          <span className="text-ink">Map</span> · Your degree
        </ScreenTop>
        <h1 className="sr-only">Map</h1>
        <div className="mt-5 flex items-end gap-4">
          <p aria-hidden="true" className="text-[clamp(76px,23vw,104px)] leading-[0.8] font-medium tracking-[-0.05em] text-ink">
            {lit > 0 ? <RollingNumber value={lit} pad={1} delay={0.2} /> : <span className="font-mono tabular-nums">0</span>}
          </p>
          <p aria-hidden="true" className="pb-1 text-[20px] leading-[1.05] font-semibold tracking-[-0.03em]">
            of {total}
            <br />
            <span className="text-mute">lit</span>
          </p>
          <p className="sr-only">{`${lit} of ${total} topics lit`}</p>
        </div>
        <p className="mt-4 max-w-[30ch] text-[15px] leading-snug text-mute">
          {lit === 0 && started === 0
            ? "Every star is a topic of your degree. Finish a Spark and its star lights up."
            : started > 0
              ? `${started} more started. Finish the lesson to light it.`
              : "Every star is a topic of your degree. This semester burns at the centre."}
        </p>
        <div className="relative -mx-4 -my-2 lg:mx-auto lg:my-0 lg:w-[min(100%,calc(100svh-22rem))]">
          <Sky groups={groups} topics={topics} requested={requested} />
        </div>
        <ul aria-label="Legend" className="mt-2 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] tracking-tight text-mute">
          {(["lit", "half", "requested", "dim"] as const).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className="grid size-4 place-items-center">
                <Star state={s} />
              </span>
              {s === "lit" ? "Done" : s === "half" ? "Started" : s === "requested" ? "Requested" : "Not yet"}
            </li>
          ))}
        </ul>
      </header>

      <div className="mt-10 lg:mt-14">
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
      </div>

      {selected && <Sheet selected={selected} requested={requested} status={status} onClose={close} onRequest={request} />}
    </div>
  );
}
