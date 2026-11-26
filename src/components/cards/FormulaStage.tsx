"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { he } from "@/i18n/he";
import { Bidi } from "./Bidi";
import { Formula } from "./Formula";
import { planSteps, splitFormula, splitPieces, type Step } from "./formula-steps";

const BASE = 30; // px: the formula's size when it fits
const MIN = 15;
/** Below this size on one line, the left-hand side moves to its own line instead. */
const ONE_LINE_MIN = 21;
/** The space kept clear on each side of the formula, so it never crowds an edge. */
const SIDE = 12;

function render(tex: string): string | null {
  try {
    const html = katex.renderToString(`\\displaystyle ${tex}`, { throwOnError: false, displayMode: false });
    return html.includes('class="katex-error"') ? null : html;
  } catch {
    return null;
  }
}

/** A caption with the word that names the lit term set in white, the rest in grey (two-tone). */
function Caption({ step }: { step: Step }) {
  if (!step.cue) return <Bidi text={step.caption} />;
  const at = step.caption.indexOf(step.cue);
  return (
    <>
      <Bidi text={step.caption.slice(0, at)} />
      <span className="text-ink">{step.cue}</span>
      <Bidi text={step.caption.slice(at + step.cue.length)} />
    </>
  );
}

/** Bracket at `y` (ticks toward the term), leader to the caption edge at `cy`; `up` when the caption sits above. */
function CaptionLine({ step, on }: { step: Step; on: boolean }) {
  return (
    <p
      className={`col-start-1 row-start-1 text-[19px] leading-snug tracking-[-0.01em] text-balance text-mute transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${on ? "" : "translate-y-2"}`}
      style={{ opacity: on ? 1 : 0 }}
    >
      <Caption step={step} />
    </p>
  );
}

type Geometry = { x0: number; x1: number; y: number; cy: number; mid: number; up: boolean; glow: { left: number; top: number; width: number; height: number } };

/**
 * The idea card's signature moment: the formula as a hero object. It first stands alone, large and
 * centred. Each tap dims the rest and lights one term, with a short grey caption on a hairline
 * leader; the captions are the card's own sentence, piece by piece. The last step lights the whole
 * formula and brings up the idea's name and its Hebrew gloss. Tap again to replay.
 *
 * The stage is a plain tappable div rather than a <button>, so a horizontal swipe that starts on the
 * formula still turns the card; its click does not bubble into the card's tap zones. It is not a
 * `role="button"`: a button's content is presentational, which would hide the formula and the
 * captions from a screen reader. The keyboard and assistive-tech control is the hint under it
 * ("Tap the formula", "2 of 5", "Tap to replay"), a real button that steps the same way.
 */
export function FormulaStage({ tex, text, title, gloss }: { tex: string; text: string; title: ReactNode; gloss: ReactNode }) {
  const parts = useMemo(() => {
    const split = splitFormula(tex);
    const html = split.map((p) => render(p.tex));
    return html.every((h) => h !== null) ? split.map((p, i) => ({ ...p, html: html[i]! })) : null;
  }, [tex]);
  const steps = useMemo(() => (parts ? planSteps(parts, splitPieces(text)) : splitPieces(text).map((caption) => ({ caption, lit: [], cue: null }))), [parts, text]);
  const relAt = parts ? parts.findIndex((p) => p.op && p.tex === "=") : -1;

  const [step, setStep] = useState(0); // 0: the formula alone; k: steps[k - 1]
  const [fit, setFit] = useState<{ font: number; split: boolean; ready: boolean }>({ font: BASE, split: false, ready: false });
  const [geo, setGeo] = useState<Geometry | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const formulaRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const aboveRef = useRef<HTMLDivElement>(null);
  const partRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const down = useRef<{ x: number; y: number } | null>(null);

  const total = steps.length;
  // With the left-hand side on its own top line, a caption about it goes above the formula, so its
  // leader never crosses the line below.
  const above = useCallback((st: Step | null) => Boolean(st && fit.split && st.lit.length > 0 && st.lit.every((i) => i < relAt)), [fit.split, relAt]);
  const current = step > 0 ? steps[step - 1] : null;
  const final = step === total;
  const litSet = new Set(current?.lit ?? []);
  const wholeLit = current !== null && current.lit.length === 0;

  /** Where the bracket, leader and glow go for a step, from the parts' boxes. Layout reads only. */
  const measure = useCallback(
    (s: number): Geometry | null => {
      const stage = stageRef.current;
      const st = s > 0 ? steps[s - 1] : null;
      const up = above(st);
      const cap = up ? aboveRef.current : captionRef.current;
      if (!stage || !cap || !st || st.lit.length === 0) return null;
      const base = stage.getBoundingClientRect();
      const boxes = st.lit.map((i) => partRefs.current[i]?.getBoundingClientRect()).filter((b): b is DOMRect => Boolean(b));
      if (boxes.length === 0) return null;
      const x0 = Math.min(...boxes.map((b) => b.left)) - base.left;
      const x1 = Math.max(...boxes.map((b) => b.right)) - base.left;
      const top = Math.min(...boxes.map((b) => b.top)) - base.top;
      const bottom = Math.max(...boxes.map((b) => b.bottom)) - base.top;
      const box = cap.getBoundingClientRect();
      const cy = up ? box.bottom - base.top + 8 : box.top - base.top - 8;
      return { x0, x1, y: up ? top - 8 : bottom + 8, cy, mid: base.width / 2, up, glow: { left: x0 - 18, top: top - 14, width: x1 - x0 + 36, height: bottom - top + 28 } };
    },
    [steps, above],
  );

  // Fit the formula to the width, with the same margin on both sides: one line at up to 30px, or,
  // only when one line would be smaller than 21px, the left-hand side on its own line above the rest. Measured in a layout effect, so the fitted size is
  // committed before the browser paints (no first-frame jump); until then the formula is invisible.
  // Re-measured when the card resizes.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const row = formulaRef.current;
    if (!stage || !row || !parts) return;
    const compute = () => {
      const avail = stage.clientWidth - 2 * SIDE;
      const font = parseFloat(getComputedStyle(row).fontSize) || BASE;
      const widths = partRefs.current.map((el) => (el ? el.getBoundingClientRect().width : 0) * (BASE / font));
      const gap = 0.3 * BASE * (parts.length - 1);
      const all = widths.reduce((a, b) => a + b, 0) + gap;
      const rhs = relAt > 0 ? widths.slice(relAt + 1).reduce((a, b) => a + b, 0) + 0.3 * BASE * (parts.length - relAt - 2) : all;
      if (avail <= 0 || all <= 0) return { font: BASE, split: false, ready: true };
      const one = Math.min(BASE, (BASE * avail) / all);
      const two = Math.min(BASE, (BASE * avail) / rhs);
      const split = relAt > 0 && one < ONE_LINE_MIN && two > one * 1.15;
      return { font: Math.max(MIN, split ? two : one), split, ready: true };
    };
    setFit(compute());
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setFit(compute()));
    ro.observe(stage);
    return () => ro.disconnect();
  }, [parts, relAt]);

  // Re-measure the leader whenever the fit or the step changes (the layout itself never animates).
  useLayoutEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => setGeo(measure(step)));
    ro.observe(stage);
    return () => ro.disconnect();
  }, [measure, step, fit]);

  function advance() {
    const next = step >= total ? 0 : step + 1;
    setGeo(measure(next));
    setStep(next);
  }

  function onClick(e: MouseEvent<HTMLDivElement>) {
    e.stopPropagation(); // never a tap zone of the card
    const d = down.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; // that was a swipe
    advance();
  }

  const partView = (i: number) => {
    const p = parts![i];
    const on = step === 0 || wholeLit || litSet.has(i);
    return (
      <span
        key={i}
        ref={(el) => {
          partRefs.current[i] = el;
        }}
        className={`inline-block transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${p.op ? "mx-[0.3em]" : ""}`}
        style={{ opacity: on ? 1 : 0.2 }}
        dangerouslySetInnerHTML={{ __html: p.html }}
      />
    );
  };

  const rows = parts ? (fit.split ? [parts.slice(0, relAt + 1).map((_, i) => i), parts.slice(relAt + 1).map((_, i) => i + relAt + 1)] : [parts.map((_, i) => i)]) : [];

  return (
    <div className="flex min-h-full flex-col">
      <p className="eyebrow">{he.lesson.eyebrow.idea}</p>

      <div
        ref={stageRef}
        data-formula-stage
        onClick={onClick}
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => (down.current = { x: e.clientX, y: e.clientY })}
        className="relative flex flex-1 cursor-pointer flex-col items-center justify-center rounded-3xl pt-4 pb-2 outline-offset-2 select-none"
      >
        {/* The light the formula sits in, and a brighter pool behind the lit term. */}
        <span aria-hidden="true" className="glow-pool breathe top-[18%] left-[12%] h-[34%] w-[76%] opacity-40" />
        {geo && (
          <span
            aria-hidden="true"
            key={`g${step}`}
            className="glow-pool flare"
            style={{ left: geo.glow.left, top: geo.glow.top, width: geo.glow.width, height: geo.glow.height }}
          />
        )}

        {steps.some(above) && (
          <div ref={aboveRef} className="relative mb-14 grid w-full px-4 text-center">
            {steps.map((s, k) => (above(s) ? <CaptionLine key={k} step={s} on={step === k + 1} /> : null))}
          </div>
        )}

        <div
          ref={formulaRef}
          dir="ltr"
          className="relative flex flex-col items-center gap-[0.35em] text-ink"
          style={{ fontSize: fit.font, visibility: parts && !fit.ready ? "hidden" : undefined }}
        >
          {parts ? (
            rows.map((row, r) => (
              <div key={r} className="flex items-baseline justify-center whitespace-nowrap">
                {row.map(partView)}
              </div>
            ))
          ) : (
            <div className="max-w-full overflow-x-auto" data-no-swipe>
              <Formula tex={tex} />
            </div>
          )}
        </div>

        {geo && (
          <svg aria-hidden="true" key={`l${step}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <g className="leader-in" stroke="var(--color-mute)" strokeWidth="1" fill="none">
              <path d={`M${geo.x0} ${geo.y + (geo.up ? 5 : -5)}V${geo.y}H${geo.x1}V${geo.y + (geo.up ? 5 : -5)}`} />
              <path d={`M${(geo.x0 + geo.x1) / 2} ${geo.y}V${(geo.y + geo.cy) / 2}H${geo.mid}V${geo.cy}`} />
            </g>
            <circle className="leader-in" cx={geo.mid} cy={geo.cy} r="2" fill="var(--color-ink)" />
          </svg>
        )}

        {/* Every piece is in the page once, in reading order (a screen reader reads the whole sentence); only the current one shows. */}
        <div ref={captionRef} className="relative mt-14 grid w-full px-4 text-center">
          {steps.map((s, k) => (above(s) ? null : <CaptionLine key={k} step={s} on={step === k + 1} />))}
        </div>
      </div>

      {/* The idea's name and its Hebrew gloss arrive with the last step. */}
      <div
        className={`mt-3 transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${final ? "" : "translate-y-3"}`}
        style={{ opacity: final ? 1 : 0 }}
      >
        {title}
        {gloss}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        {/* The stage's keyboard control: its visible text starts its name (Tab, then Enter or Space). 44px tall, laid out as the 11px line it reads as. */}
        <button
          type="button"
          onClick={advance}
          className="press -mx-2 -my-3.5 min-h-11 rounded-full px-2 text-start text-[12px] text-mute transition-colors hover:text-ink"
        >
          {step === 0 ? he.lesson.formula.tap : final ? he.lesson.formula.replay : he.lesson.formula.step(step, total)}
          <span className="sr-only">{final ? he.lesson.formula.srReplay : step === 0 ? he.lesson.formula.srFirst : he.lesson.formula.srNext}</span>
        </button>
        <span aria-hidden="true" className="flex gap-1.5">
          {steps.map((_, k) => (
            <span key={k} className={`size-1.5 rounded-full transition-colors duration-300 ${k < step ? "bg-[var(--accent)] shadow-[0_0_6px_var(--accent)]" : "bg-dim"}`} />
          ))}
        </span>
      </div>
    </div>
  );
}
