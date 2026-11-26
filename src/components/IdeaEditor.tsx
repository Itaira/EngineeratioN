"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { StressTestResult } from "@/app/actions/ideas";
import { he } from "@/i18n/he";
import type { Idea } from "@/lib/ideas/service";
import { israelDate, shortDay } from "@/lib/time";
import { Bidi, dirOf } from "./cards/Bidi";
import { opAmpDrawing } from "./keynote/geometry";
import { IconEdit, IconGauge, IconPlus, Spinner } from "./keynote/icons";
import { RollingNumber } from "./keynote/RollingNumber";
import { Luminous } from "./keynote/Luminous";
import { AiLabel, FIELD, PILL_FROST, PILL_INK, ScreenTop, TEXT_BUTTON } from "./keynote/stage";
import { WordLight } from "./keynote/WordLight";
import { PAUSE_MESSAGES } from "./pause-messages";
import { SECTIONS, accentStyle } from "./sections";

type IdeaEditorProps = {
  /** Newest first. */
  ideas: Idea[];
  /** Each change returns the stored list, newest first. The page passes the Server Actions. */
  onCreate: (title: string, body: string) => Promise<Idea[]>;
  onUpdate: (id: string, title: string, body: string) => Promise<Idea[]>;
  onDelete: (id: string) => Promise<Idea[]>;
  onStressTest: (id: string) => Promise<StressTestResult>;
};

const MAX_TITLE = 120;
const MAX_BODY = 4000;
const CONFIRM_MS = 4000;

const STRESS_FAILURE: Record<Extract<StressTestResult, { ok: false }>["reason"], string> = {
  ...PAUSE_MESSAGES,
  error: he.ideas.stressFailed,
};

const day = (iso: string) => shortDay(israelDate(new Date(iso)));

function IdeaFields({
  title,
  body,
  setTitle,
  setBody,
  autoFocus = false,
}: {
  title: string;
  body: string;
  setTitle: (s: string) => void;
  setBody: (s: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <>
      <label className="block">
        <span className="mb-2 block text-[13px] text-mute">{he.ideas.titleLabel}</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={MAX_TITLE}
          dir="auto"
          autoFocus={autoFocus}
          placeholder={he.ideas.titlePlaceholder}
          className={`${FIELD} text-[19px] font-semibold`}
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-[13px] text-mute">{he.ideas.bodyLabel}</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX_BODY}
          rows={4}
          dir="auto"
          placeholder={he.ideas.bodyPlaceholder}
          className={`${FIELD} min-h-32 resize-none leading-snug`}
        />
      </label>
    </>
  );
}

function IdeaCard({
  idea,
  fresh,
  onUpdate,
  onDelete,
  onStressTest,
  onFeedback,
}: {
  idea: Idea;
  /** Pushback that arrived on this screen just now: it lights word by word. */
  fresh: string | null;
  onUpdate: (title: string, body: string) => Promise<void>;
  onDelete: () => Promise<void>;
  onStressTest: () => Promise<StressTestResult>;
  onFeedback: (text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(idea.title);
  const [body, setBody] = useState(idea.body);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<"save" | "delete" | "stress" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => clearTimeout(t);
  }, [confirming]);

  async function run(kind: "save" | "delete" | "stress", job: () => Promise<void>, failure: string) {
    if (busy) return;
    setBusy(kind);
    setProblem(null);
    try {
      await job();
    } catch {
      setProblem(failure);
    } finally {
      setBusy(null);
    }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    void run(
      "save",
      async () => {
        await onUpdate(title, body);
        setEditing(false);
      },
      he.common.saveFailed,
    );
  }

  function remove() {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    void run("delete", onDelete, he.ideas.deleteFailed);
  }

  function stress() {
    void run(
      "stress",
      async () => {
        const result = await onStressTest();
        if (result.ok) onFeedback(result.text);
        else setProblem(STRESS_FAILURE[result.reason]);
      },
      STRESS_FAILURE.error,
    );
  }

  return (
    <article aria-label={idea.title} className="relative py-8 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]">
      <p className="flex items-center gap-2 text-[13px] text-mute">
        {idea.source === "founder" ? (
          <span className="flex items-center gap-2 text-ink">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-founder shadow-[0_0_8px_1px_var(--color-founder)]" />
            {he.ideas.fromFounder}
          </span>
        ) : (
          <span className="text-ink">{he.ideas.idea}</span>
        )}
        <span aria-hidden="true">·</span>
        <span className="font-mono text-[12px] tracking-tight">{day(idea.createdAt)}</span>
      </p>

      {editing ? (
        <form onSubmit={save} className="mt-5 flex flex-col gap-4">
          <IdeaFields title={title} body={body} setTitle={setTitle} setBody={setBody} autoFocus />
          <div className="flex items-center gap-2">
            <button type="submit" disabled={!title.trim() || busy !== null} className={PILL_INK}>
              {busy === "save" && <Spinner />}
              {he.common.save}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setTitle(idea.title);
                setBody(idea.body);
              }}
              className={`${TEXT_BUTTON} px-4`}
            >
              {he.common.cancel}
            </button>
          </div>
        </form>
      ) : (
        <>
          <h2 dir={dirOf(idea.title)} className="mt-2.5 text-[clamp(24px,7.2vw,31px)] leading-[1.12] font-bold tracking-[-0.012em] text-balance">
            <Bidi text={idea.title} />
          </h2>
          {idea.body && (
            <p dir={dirOf(idea.body)} className="mt-3 text-[17px] leading-snug whitespace-pre-wrap text-mute">
              <Bidi text={idea.body} />
            </p>
          )}
        </>
      )}

      {idea.feedback.length > 0 && (
        <ul aria-label={he.ideas.pushback} className="mt-6 flex flex-col gap-6">
          {idea.feedback.map((f, i) => (
            <li key={i} className="relative ps-5">
              {/* The ember filament: pushback is the arc that jumps the gap. */}
              <span aria-hidden="true" className="absolute top-1 bottom-1 start-0 w-px bg-founder shadow-[0_0_10px_1px_var(--color-founder)]" />
              <p className="flex items-center gap-3 text-[13px] font-medium text-founder">
                <span>{he.ideas.pushbackOn(day(f.at))}</span>
                <AiLabel />
              </p>
              <p dir={dirOf(f.text)} className="mt-2 text-[17px] leading-[1.55] whitespace-pre-wrap">
                {fresh !== null && f.text === fresh && i === idea.feedback.length - 1 ? <WordLight text={f.text} step={32} /> : <Bidi text={f.text} />}
              </p>
            </li>
          ))}
        </ul>
      )}

      {problem && (
        <p role="alert" className="mt-4 text-[15px] text-ink">
          {problem}
        </p>
      )}

      {!editing && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button type="button" onClick={stress} disabled={busy !== null} className={PILL_FROST}>
            {busy === "stress" ? <Spinner /> : <IconGauge className="size-[18px] text-founder" />}
            {busy === "stress" ? he.common.thinking : he.ideas.stress}
          </button>
          <button
            type="button"
            onClick={() => {
              setTitle(idea.title);
              setBody(idea.body);
              setEditing(true);
            }}
            disabled={busy !== null}
            className={`${TEXT_BUTTON} px-3`}
          >
            <IconEdit className="size-4" />
            {he.ideas.edit}
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className={`press ms-auto min-h-11 rounded-full px-4 text-[15px] transition-colors ${
              confirming ? "bg-wrong font-semibold text-black shadow-[0_0_24px_-4px_var(--color-wrong)]" : "text-mute hover:text-ink"
            }`}
          >
            {busy === "delete" ? he.ideas.deleting : confirming ? he.ideas.confirmDelete : he.ideas.delete}
          </button>
        </div>
      )}
    </article>
  );
}

/**
 * Ideas: the founder notebook, in ember light. An op-amp that is lit once there is an idea in it, the
 * count, New idea; then each idea newest first with its pushback beneath it on an ember filament.
 * Add, edit, delete (a second tap on the same button confirms) and "Stress-test", whose answer lights
 * up word by word when it arrives.
 */
export function IdeaEditor({ ideas, onCreate, onUpdate, onDelete, onStressTest }: IdeaEditorProps) {
  const [list, setList] = useState(ideas);
  // A server re-render brings a new list; adopt it (React's "adjust state when a prop changes").
  const [seen, setSeen] = useState(ideas);
  if (ideas !== seen) {
    setSeen(ideas);
    setList(ideas);
  }
  const [composing, setComposing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fresh, setFresh] = useState<Record<string, string>>({});
  const amp = useMemo(() => opAmpDrawing(), []);
  const empty = list.length === 0;

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      setList(await onCreate(title, body));
      setTitle("");
      setBody("");
      setComposing(false);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  function addFeedback(id: string, text: string) {
    setList((l) => l.map((i) => (i.id === id ? { ...i, feedback: [...i.feedback, { at: new Date().toISOString(), text }] } : i)));
    setFresh((f) => ({ ...f, [id]: text }));
  }

  return (
    // On a wide screen the notebook sits beside its stage; an empty one is a single, centred launch slide.
    <div
      className={empty && !composing ? "lg:mx-auto lg:max-w-[620px] lg:pt-12" : "lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start lg:gap-x-24"}
      style={accentStyle(SECTIONS.founder.accent)}
    >
      <header className="lg:sticky lg:top-10">
        <ScreenTop>
          <span className="text-ink">{he.ideas.screen}</span> · {he.ideas.eyebrow}
        </ScreenTop>
        {/* An op-amp with its feedback loop: a small wave in, a large one out, part of it fed back.
            The notebook amplifies an idea; the stress-test is the feedback. Unlit while it is empty. */}
        <div aria-hidden="true" className="relative -mx-2 mt-3 h-[150px] lg:h-[190px]">
          {!empty && <span className="glow-pool breathe inset-x-[20%] inset-y-[14%] opacity-70" />}
          <Luminous drawing={amp} className="size-full" litClassName={empty ? "" : "power-on"} litStyle={empty ? { opacity: 0 } : undefined} />
        </div>
        <h1 className="sr-only">{he.ideas.screen}</h1>
        <div className="mt-4 flex items-end gap-4">
          <p aria-hidden="true" dir="ltr" className="text-[72px] leading-[0.8] font-medium tracking-[-0.05em] text-ink lg:text-[88px]">
            {empty ? <span className="font-mono tabular-nums">0</span> : <RollingNumber value={list.length} pad={1} delay={0.2} />}
          </p>
          <p aria-hidden="true" className="pb-1 text-[21px] leading-[1.1] font-bold">
            {he.ideas.count(list.length)}
            <br />
            <span className="text-mute">{he.ideas.inNotebook}</span>
          </p>
          <p className="sr-only">{he.ideas.countSpoken(list.length)}</p>
        </div>
        <p className="mt-5 max-w-[32ch] text-[17px] leading-snug text-mute">
          {empty ? (
            <>
              <span className="text-ink">{he.ideas.emptyInk}</span> {he.ideas.emptyQuiet}
            </>
          ) : (
            <>
              <span className="text-ink">{he.ideas.someInk}</span> {he.ideas.someQuiet}
            </>
          )}
        </p>
        {!composing && (
          <button type="button" onClick={() => setComposing(true)} className={`${PILL_INK} mt-7`}>
            <IconPlus className="size-[18px]" strokeWidth={2} />
            {he.ideas.newIdea}
          </button>
        )}
      </header>

      <div className="mt-8 lg:mt-0">
        {composing && (
          <form onSubmit={create} aria-label={he.ideas.newIdea} className="rise flex flex-col gap-4 pb-8">
            <IdeaFields title={title} body={body} setTitle={setTitle} setBody={setBody} autoFocus />
            {failed && (
              <p role="alert" className="text-[14px] text-wrong">
                {he.common.saveFailed}
              </p>
            )}
            <div className="flex items-center gap-2">
              <button type="submit" disabled={!title.trim() || saving} className={PILL_INK}>
                {saving && <Spinner />}
                {he.ideas.saveIdea}
              </button>
              <button type="button" onClick={() => setComposing(false)} className={`${TEXT_BUTTON} px-4`}>
                {he.common.cancel}
              </button>
            </div>
          </form>
        )}

        {!empty && (
          <ul className="flex flex-col">
            {list.map((idea) => (
              <li key={idea.id}>
                <IdeaCard
                  idea={idea}
                  fresh={fresh[idea.id] ?? null}
                  onUpdate={async (t, b) => setList(await onUpdate(idea.id, t, b))}
                  onDelete={async () => setList(await onDelete(idea.id))}
                  onStressTest={() => onStressTest(idea.id)}
                  onFeedback={(text) => addFeedback(idea.id, text)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
