"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { StressTestResult } from "@/app/actions/ideas";
import type { Idea } from "@/lib/ideas/service";
import { israelDate, shortDay } from "@/lib/time";
import { Bidi } from "./cards/Bidi";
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
  error: "Couldn't stress-test it just now. Try again.",
};

const day = (iso: string) => shortDay(israelDate(new Date(iso)));

const field =
  "w-full rounded-2xl bg-white/[0.06] px-4 py-3 text-[16px] text-ink ring-1 ring-white/10 placeholder:text-ink/40 focus:ring-[var(--accent)] focus:outline-none";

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
        <span className="mb-1.5 block text-xs font-bold tracking-[0.12em] text-ink/55 uppercase">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={MAX_TITLE} dir="auto" autoFocus={autoFocus} placeholder="A sensor that…" className={`${field} font-display font-bold`} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-bold tracking-[0.12em] text-ink/55 uppercase">A few lines</span>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={MAX_BODY} rows={4} dir="auto" placeholder="Who has the problem, and what would you build?" className={`${field} min-h-28 resize-none`} />
      </label>
    </>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />;
}

function IdeaCard({
  idea,
  onUpdate,
  onDelete,
  onStressTest,
  onFeedback,
}: {
  idea: Idea;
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
      "Couldn't save. Try again.",
    );
  }

  function remove() {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    void run("delete", onDelete, "Couldn't delete. Try again.");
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
    <article aria-label={idea.title} className="tile p-5">
      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-ink/50">
        {idea.source === "founder" ? (
          <span className="chip rounded-full px-2.5 py-1 font-bold">🚀 From Founder Mode</span>
        ) : (
          <span className="chip rounded-full px-2.5 py-1 font-bold">💡 Idea</span>
        )}
        <span>{day(idea.createdAt)}</span>
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-4 flex flex-col gap-3">
          <IdeaFields title={title} body={body} setTitle={setTitle} setBody={setBody} autoFocus />
          <div className="flex gap-2">
            <button type="submit" disabled={!title.trim() || busy !== null} className="press accent-solid flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full font-display font-bold disabled:opacity-50 disabled:shadow-none">
              {busy === "save" && <Spinner />}
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setTitle(idea.title);
                setBody(idea.body);
              }}
              className="press min-h-12 rounded-full bg-white/[0.06] px-5 font-display font-bold ring-1 ring-white/10"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <h2 dir="auto" className="mt-3 font-display text-[22px] leading-tight font-bold tracking-tight">
            <Bidi text={idea.title} />
          </h2>
          {idea.body && (
            <p dir="auto" className="mt-2 text-[15px] leading-snug whitespace-pre-wrap text-ink/80">
              <Bidi text={idea.body} />
            </p>
          )}
        </>
      )}

      {idea.feedback.length > 0 && (
        <ul aria-label="Pushback" className="mt-4 flex flex-col gap-2">
          {idea.feedback.map((f, i) => (
            <li key={i} className="rounded-2xl bg-black/25 p-3.5 ring-1 ring-white/10">
              <p className="accent-text text-[11px] font-bold tracking-[0.14em] uppercase">
                <span aria-hidden="true">🔥 </span>Pushback · {day(f.at)}
              </p>
              <p dir="auto" className="mt-1.5 text-[15px] leading-snug whitespace-pre-wrap">
                <Bidi text={f.text} />
              </p>
            </li>
          ))}
        </ul>
      )}

      {problem && (
        <p role="alert" className="mt-3 text-sm font-semibold text-ink/90">
          {problem}
        </p>
      )}

      {!editing && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={stress} disabled={busy !== null} className="press accent-solid flex min-h-11 items-center gap-2 rounded-full px-4 font-display text-sm font-bold disabled:opacity-60">
            {busy === "stress" ? <Spinner /> : <span aria-hidden="true">🔥</span>}
            {busy === "stress" ? "Thinking…" : "Stress-test"}
          </button>
          <button
            type="button"
            onClick={() => {
              setTitle(idea.title);
              setBody(idea.body);
              setEditing(true);
            }}
            disabled={busy !== null} className="press min-h-11 rounded-full bg-white/[0.06] px-4 font-display text-sm font-bold ring-1 ring-white/10 hover:bg-white/10">
            Edit
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className={`press ml-auto min-h-11 rounded-full px-4 font-display text-sm font-bold ${
              confirming ? "bg-[var(--color-wrong)] text-bg" : "text-ink/55 hover:text-ink"
            }`}
          >
            {busy === "delete" ? "Deleting…" : confirming ? "Tap again to delete" : "Delete"}
          </button>
        </div>
      )}
    </article>
  );
}

/**
 * Ideas: the founder notebook. Newest first, each idea with its pushback beneath it; add, edit, delete
 * (a second tap on the same button confirms) and "Stress-test", which asks the model for pushback.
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

  const addFeedback = (id: string, text: string) =>
    setList((l) => l.map((i) => (i.id === id ? { ...i, feedback: [...i.feedback, { at: new Date().toISOString(), text }] } : i)));

  return (
    <div className="flex flex-col gap-4" style={accentStyle(SECTIONS.founder.accent)}>
      <header className="tile p-5">
        <p className="accent-text text-[11px] font-bold tracking-[0.16em] uppercase">Founder notebook</p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <h1 className="font-display text-[40px] leading-none font-bold tracking-tight">Ideas</h1>
          <span aria-hidden="true" className="accent-badge grid size-14 place-items-center rounded-2xl text-3xl">
            💡
          </span>
        </div>
        <p className="mt-3 text-sm text-ink/65">
          {list.length === 0 ? "Every startup starts as a line in a notebook." : `${list.length} ${list.length === 1 ? "idea" : "ideas"}. Stress-test the one you like most.`}
        </p>
      </header>

      {composing ? (
        <form onSubmit={create} aria-label="New idea" className="tile flex flex-col gap-3 p-5">
          <IdeaFields title={title} body={body} setTitle={setTitle} setBody={setBody} autoFocus />
          {failed && (
            <p role="alert" className="text-sm font-semibold text-[var(--color-wrong)]">
              Couldn&apos;t save. Try again.
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={!title.trim() || saving} className="press accent-solid flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full font-display font-bold disabled:opacity-50 disabled:shadow-none">
              {saving && <Spinner />}
              Save idea
            </button>
            <button type="button" onClick={() => setComposing(false)} className="press min-h-12 rounded-full bg-white/[0.06] px-5 font-display font-bold ring-1 ring-white/10">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setComposing(true)} className="press accent-solid flex min-h-13 items-center justify-center gap-2 rounded-full font-display text-[16px] font-bold">
          <span aria-hidden="true" className="text-xl leading-none">
            +
          </span>
          New idea
        </button>
      )}

      {list.length === 0 && !composing ? (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span aria-hidden="true" className="text-4xl">
            📓
          </span>
          <p className="font-display text-xl font-bold">No ideas yet</p>
          <p className="text-sm text-ink/60">Jot one down, even a half-baked one. Then stress-test it.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((idea) => (
            <li key={idea.id}>
              <IdeaCard
                idea={idea}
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
  );
}
