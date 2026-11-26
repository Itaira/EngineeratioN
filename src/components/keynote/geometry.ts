import type { Lesson, Visual } from "@/lib/content/schema";
import { fourierPartial, type Wave } from "@/lib/widgets/math";

/**
 * Line drawings for the Keynote objects: each is a set of SVG paths in a 360 × 200 box, drawn as
 * light (see Luminous). `strength` 1 is the filament, lower values are fainter threads behind it.
 * Pure geometry, no React, so it is easy to test and shared by Today and the lesson's hook card.
 */
export type Stroke = { d: string; strength: number };
export type Drawing = { strokes: Stroke[]; viewBox: string; dots?: { x: number; y: number; r: number }[] };

export const BOX_W = 360;
export const BOX_H = 200;

const f1 = (n: number) => n.toFixed(1);

/** A polyline path through `[x, y]` points already in box coordinates. */
export function pathOf(points: [number, number][]): string {
  return points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${f1(x)} ${f1(y)}`).join("");
}

/** Samples `fn` over [t0, t1] into the box, with `amp` px per unit around the middle line. */
function trace(fn: (t: number) => number, t0: number, t1: number, amp: number, mid = BOX_H / 2, n = 260, x0 = 0, x1 = BOX_W): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / n;
    return [x0 + ((x1 - x0) * i) / n, mid - fn(t) * amp];
  });
}

/**
 * Today's concept as a filament. For a Fourier lesson: the partial sum as the bright core, with each
 * harmonic it is built from as a fainter thread behind it ("a stack of sines"). For a lesson with a
 * plot: that plot's own points. Otherwise one plain sine.
 */
export function sparkDrawing(lesson: Lesson | null): Drawing {
  const visuals = (lesson?.cards ?? []).flatMap((c) => (c.type === "visual" ? [c.visual] : []));
  const fourier = visuals.find((v): v is Extract<Visual, { kind: "widget" }> => v.kind === "widget" && v.widgetId === "fourier-series");
  if (fourier) {
    const waveParam = fourier.params.find((p) => p.name === "wave")?.value ?? 0;
    const wave = Math.min(2, Math.max(0, Math.round(waveParam))) as Wave;
    const terms = 4;
    const t0 = -Math.PI * 0.5;
    const t1 = Math.PI * 3.5;
    const amp = 58;
    const strokes: Stroke[] = [];
    for (let k = 1; k <= terms; k++) {
      const term = (t: number) => fourierPartial(wave, k, t) - fourierPartial(wave, k - 1, t);
      strokes.push({ d: pathOf(trace(term, t0, t1, amp)), strength: 0.42 - k * 0.06 });
    }
    strokes.push({ d: pathOf(trace((t) => fourierPartial(wave, terms, t), t0, t1, amp)), strength: 1 });
    return { strokes, viewBox: `0 0 ${BOX_W} ${BOX_H}` };
  }

  const plot = visuals.find((v): v is Extract<Visual, { kind: "plot" }> => v.kind === "plot" && Array.isArray(v.points) && v.points.length > 1);
  if (plot?.points) {
    const pts = plot.points.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
    if (pts.length > 1) {
      const xs = pts.map((p) => p[0]);
      const ys = pts.map((p) => p[1]);
      const [xa, xb] = [Math.min(...xs), Math.max(...xs)];
      const [ya, yb] = [Math.min(...ys), Math.max(...ys)];
      const sx = (x: number) => (xb > xa ? ((x - xa) / (xb - xa)) * BOX_W : BOX_W / 2);
      const sy = (y: number) => (yb > ya ? 34 + (1 - (y - ya) / (yb - ya)) * (BOX_H - 68) : BOX_H / 2);
      return { strokes: [{ d: pathOf(pts.map(([x, y]) => [sx(x), sy(y)])), strength: 1 }], viewBox: `0 0 ${BOX_W} ${BOX_H}` };
    }
  }

  return { strokes: [{ d: pathOf(trace(Math.sin, 0, Math.PI * 4, 54)), strength: 1 }], viewBox: `0 0 ${BOX_W} ${BOX_H}` };
}

/** An ellipse as a path (SVG <ellipse> cannot share the stroke pipeline as neatly). */
function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0`;
}

/** Wider World: a globe of field lines, meridians and parallels, slightly tilted. */
export function globeDrawing(): Drawing {
  const cx = 100;
  const cy = 100;
  const r = 78;
  const strokes: Stroke[] = [{ d: ellipse(cx, cy, r, r), strength: 1 }];
  for (const k of [0.25, 0.6, 0.9]) strokes.push({ d: ellipse(cx, cy, r * k, r), strength: 0.7 });
  for (const lat of [-0.62, -0.3, 0.3, 0.62]) {
    const y = cy + lat * r;
    const rx = r * Math.sqrt(1 - lat * lat);
    strokes.push({ d: ellipse(cx, y, rx, rx * 0.16), strength: 0.55 });
  }
  strokes.push({ d: ellipse(cx, cy, r, r * 0.16), strength: 0.8 });
  return { strokes, viewBox: "0 0 200 200" };
}

/** Signal: a mast with radio arcs opening to the upper right. */
export function radioDrawing(): Drawing {
  const ox = 54;
  const oy = 128;
  const strokes: Stroke[] = [
    { d: `M${ox} ${oy}L${ox - 18} 186M${ox} ${oy}L${ox + 18} 186M${ox - 12} 168L${ox + 12} 168`, strength: 0.8 },
  ];
  [26, 50, 76, 104].forEach((r, i) => {
    const a0 = -Math.PI * 0.42;
    const a1 = Math.PI * 0.08;
    const p = (a: number) => `${f1(ox + r * Math.cos(a))} ${f1(oy + r * Math.sin(a))}`;
    strokes.push({ d: `M${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}`, strength: 1 - i * 0.17 });
  });
  return { strokes, viewBox: "0 0 200 200", dots: [{ x: ox, y: oy, r: 4 }] };
}

/** Founder: a spark gap, two electrodes with an arc jumping between them. */
export function sparkGapDrawing(): Drawing {
  const strokes: Stroke[] = [
    { d: `M10 100H56${ellipse(68, 100, 12, 12)}`, strength: 0.7 },
    { d: `M190 100H144${ellipse(132, 100, 12, 12)}`, strength: 0.7 },
    { d: "M81 100l5-13 5 25 6-30 5 27 6-20 5 15 4-4", strength: 1 },
  ];
  return { strokes, viewBox: "0 0 200 200", dots: [{ x: 100, y: 100, r: 3 }] };
}

/** The reward: a light-emitting diode, its legs, and two arrows of light leaving it. */
export function ledDrawing(): Drawing {
  const strokes: Stroke[] = [
    { d: "M76 126V84a24 24 0 0 1 48 0v42M68 126h64", strength: 1 },
    { d: "M88 126v52M112 126v40", strength: 0.6 },
    { d: "M138 70l22-14M150 56l10 0-4 9M142 92l24-6M156 82l10 4-7 7", strength: 0.85 },
  ];
  return { strokes, viewBox: "0 0 200 200" };
}

/** "Is like", as an engineer writes it: ≈, two short waves of light. */
export function approxDrawing(): Drawing {
  const wave = (mid: number) => pathOf(trace((t) => Math.sin(t), -Math.PI * 0.85, Math.PI * 0.85, 13, mid, 80, 30, 170));
  return { strokes: [{ d: wave(84), strength: 1 }, { d: wave(116), strength: 1 }], viewBox: "0 0 200 200" };
}

/**
 * A smooth curve through `[x, y]` points already in box coordinates, for drawing stored samples as a
 * filament instead of a jagged polyline. Points whose x only increases get a monotone cubic
 * (Fritsch–Carlson): it passes through every point and never overshoots between two of them, so a
 * plateau stays flat and a peak stays where the data put it. Anything else gets a Catmull–Rom spline.
 * View only: the stored points are not changed.
 */
export function smoothPath(points: [number, number][]): string {
  const n = points.length;
  if (n < 3) return pathOf(points);
  let d = `M${f1(points[0][0])} ${f1(points[0][1])}`;
  const rising = points.every((p, i) => i === 0 || p[0] > points[i - 1][0]);
  if (rising) {
    const dx = points.slice(1).map((p, i) => p[0] - points[i][0]);
    const slope = points.slice(1).map((p, i) => (p[1] - points[i][1]) / dx[i]);
    const m = points.map((_, i) => (i === 0 ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2));
    for (let i = 0; i < n - 1; i++) {
      if (slope[i] === 0) {
        m[i] = 0;
        m[i + 1] = 0;
        continue;
      }
      const a = m[i] / slope[i];
      const b = m[i + 1] / slope[i];
      const h = a * a + b * b;
      if (h > 9) {
        const t = 3 / Math.sqrt(h);
        m[i] = t * a * slope[i];
        m[i + 1] = t * b * slope[i];
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const third = dx[i] / 3;
      d += `C${f1(x0 + third)} ${f1(y0 + m[i] * third)} ${f1(x1 - third)} ${f1(y1 - m[i + 1] * third)} ${f1(x1)} ${f1(y1)}`;
    }
    return d;
  }
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const [p1, p2] = [points[i], points[i + 1]];
    const p3 = points[Math.min(n - 1, i + 2)];
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}

/** The logic analyser's three channels: a clock and two data lines, as bits per step. */
const LOGIC_LANES = [
  { y: 46, bits: "1100110011001100110011001100110011001100110011001100" },
  { y: 104, bits: "0011100110001111001101100011100110110001110011011000" },
  { y: 162, bits: "0110011100110001101110011000111011001110001100111001" },
];

/**
 * Quests: a logic analyser's capture. Three digital channels (a clock and two data lines) run across
 * the screen in `steps` equal steps. The first `lit` steps are captured and burn bright (one step per
 * quest done); the rest of the trace waits faint, still visible, so the screen always shows the whole
 * run. A trigger cursor stands at the edge of what has been captured.
 */
export function logicDrawing(lit: number, steps: number): Drawing {
  const total = Math.max(1, Math.round(steps));
  const done = Math.min(total, Math.max(0, Math.round(lit)));
  const x0 = 8;
  const w = (BOX_W - 16) / total;
  const hi = 17;
  const lane = (bits: string, y: number, from: number, to: number) => {
    if (to <= from) return "";
    const level = (i: number) => (bits[i % bits.length] === "1" ? y - hi : y + hi);
    let d = `M${f1(x0 + from * w)} ${f1(level(from))}`;
    for (let i = from; i < to; i++) {
      const x = x0 + i * w;
      if (i > from && level(i) !== level(i - 1)) d += `L${f1(x)} ${f1(level(i))}`;
      d += `L${f1(x + w)} ${f1(level(i))}`;
    }
    return d;
  };
  const strokes: Stroke[] = [];
  // Still to capture: the clock a little brighter than the data lines, all of it faint.
  const clock = lane(LOGIC_LANES[0].bits, LOGIC_LANES[0].y, done, total);
  if (clock) strokes.push({ d: clock, strength: 0.36 });
  const waiting = LOGIC_LANES.slice(1).map((l) => lane(l.bits, l.y, done, total)).join("");
  if (waiting) strokes.push({ d: waiting, strength: 0.24 });
  const captured = LOGIC_LANES.map((l) => lane(l.bits, l.y, 0, done)).join("");
  if (captured) strokes.push({ d: captured, strength: 1 });
  const cx = x0 + done * w;
  strokes.push({ d: `M${f1(cx)} 14V${BOX_H - 14}`, strength: 0.5 });
  return { strokes, viewBox: `0 0 ${BOX_W} ${BOX_H}`, dots: [{ x: cx, y: 14, r: 3.2 }] };
}

/**
 * Ideas: an op-amp with a feedback loop. A small wave goes in, a large one comes out, and a resistor
 * carries part of the output back to the input: the notebook amplifies an idea and the stress-test is
 * the negative feedback that keeps it honest.
 */
export function opAmpDrawing(): Drawing {
  const wave = (x0: number, x1: number, mid: number, amp: number, turns: number) =>
    pathOf(trace((t) => Math.sin(t), 0, Math.PI * 2 * turns, amp, mid, 60, x0, x1));
  // A resistor as a zigzag on the feedback path.
  const zig = Array.from({ length: 6 }, (_, i) => `L${f1(205 - i * 10)} ${i % 2 === 0 ? 31 : 49}`).join("");
  const strokes: Stroke[] = [
    // The triangle and its two inputs (− on top, + below).
    { d: "M122 60L122 140L208 100Z", strength: 1 },
    { d: "M132 78h10M132 122h10M137 117v10", strength: 0.7 },
    { d: "M106 78H122M86 122H122M208 100H256", strength: 0.7 },
    // Feedback: from the output back over the top to the inverting input, through a resistor.
    { d: `M236 100V40H210${zig}L150 40H106V78`, strength: 0.6 },
    // A small wave in, a large wave out.
    { d: wave(30, 86, 122, 7, 1.5), strength: 0.75 },
    { d: wave(262, 336, 100, 30, 1.5), strength: 1 },
  ];
  return { strokes, viewBox: `0 0 ${BOX_W} ${BOX_H}`, dots: [{ x: 236, y: 100, r: 3 }, { x: 106, y: 78, r: 2.6 }] };
}
