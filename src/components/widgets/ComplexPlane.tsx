"use client";

import { useId, useState, type PointerEvent } from "react";
import { he } from "@/i18n/he";
import { decimalsOf, sig, superscript } from "@/lib/widgets/format";
import { complexPower } from "@/lib/widgets/math";
import { WIDGETS } from "@/lib/widgets/registry";
import { Controls, ParamSlider, Readout, type WidgetProps } from "./parts";

const W = 320;
const H = 250;
const CX = W / 2;
const CY = H / 2;
const RADIUS_PX = H / 2 - 14; // the extent's distance from the origin, in viewBox units
const SPEC = WIDGETS["complex-plane"].params;

/** The smallest of 1.5, 2, 3, 5 × 10ᵏ at or above `v`: the plane's half-height. */
export function niceExtent(v: number): number {
  const mag = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.5, 2, 3, 5, 10]) if (m * mag >= v) return m * mag;
  return 10 * mag;
}

function polar(re: number, im: number): string {
  const r = Math.hypot(re, im);
  if (r < 1e-9) return "0";
  let deg = Math.round((Math.atan2(im, re) * 180) / Math.PI);
  if (deg === -180) deg = 180;
  return `${sig(r)}∠${deg === 0 ? 0 : sig(deg)}°`;
}

const round = (v: number, step: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number((Math.round(v / step) * step).toFixed(decimalsOf(step)))));

/**
 * z and z^power as arrows on the complex plane with the unit circle and the powers in between. Drag
 * on the plane to move z (the sliders do the same). The scale fits every power; it holds still while
 * dragging, so z stays under the finger, and refits on release.
 */
export function ComplexPlane(props: WidgetProps) {
  const { re, im, power } = props.values;
  const ids = useId();
  const [heldExtent, setHeldExtent] = useState<number | null>(null);

  const powers = Array.from({ length: power }, (_, i) => complexPower(re, im, i + 1));
  const w = powers[power - 1];
  const fitted = niceExtent(Math.max(1.2, ...powers.map((p) => Math.hypot(p.re, p.im) * 1.08)));
  const extent = heldExtent ?? fitted;
  const k = RADIUS_PX / extent;
  const px = (x: number) => CX + x * k;
  const py = (y: number) => CY - y * k;

  function moveTo(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    const vx = ((e.clientX - box.left) / box.width) * W;
    const vy = ((e.clientY - box.top) / box.height) * H;
    props.set("re", round((vx - CX) / k, SPEC.re.step, SPEC.re.min, SPEC.re.max));
    props.set("im", round(-(vy - CY) / k, SPEC.im.step, SPEC.im.min, SPEC.im.max));
  }

  function onPointerDown(e: PointerEvent<SVGSVGElement>) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHeldExtent(extent);
    moveTo(e);
  }

  function release() {
    setHeldExtent(null);
  }

  const zLabel = "z";
  const wLabel = power === 1 ? "z" : `z${superscript(power)}`;
  const arrowInk = `${ids}-ink`;
  const arrowAccent = `${ids}-accent`;
  const tip = (p: { re: number; im: number }) => ({ x: px(p.re), y: py(p.im) });
  const zTip = tip({ re, im });
  const wTip = tip(w);
  const spiral = [{ re: 1, im: 0 }, ...powers].map((p) => `${px(p.re).toFixed(1)},${py(p.im).toFixed(1)}`).join(" ");

  return (
    <>
      <div data-no-swipe>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={he.widgets.complexChart(polar(re, im), wLabel, polar(w.re, w.im))}
          className="block h-auto w-full cursor-crosshair touch-none overflow-hidden select-none"
          onPointerDown={onPointerDown}
          onPointerMove={(e) => heldExtent !== null && moveTo(e)}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <defs>
            <marker id={arrowInk} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--color-ink)" />
            </marker>
            <marker id={arrowAccent} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
            </marker>
          </defs>
          <rect x="0" y="0" width={W} height={H} fill="transparent" />
          <g stroke="currentColor" strokeWidth="1" className="text-ink/25">
            <line x1="0" y1={CY} x2={W} y2={CY} />
            <line x1={CX} y1="0" x2={CX} y2={H} />
          </g>
          <circle cx={CX} cy={CY} r={k} fill="none" stroke="currentColor" strokeDasharray="3 4" className="text-ink/35" />
          <polyline points={spiral} fill="none" stroke="currentColor" strokeDasharray="2 4" className="text-ink/30" />
          {powers.slice(0, -1).map((p, i) => (
            <circle key={i} cx={px(p.re)} cy={py(p.im)} r="3" fill="currentColor" className="text-ink/40" />
          ))}
          <line x1={CX} y1={CY} x2={wTip.x} y2={wTip.y} stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" markerEnd={`url(#${arrowAccent})`} style={{ filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--accent) 55%, transparent))" }} />
          <line x1={CX} y1={CY} x2={zTip.x} y2={zTip.y} stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" markerEnd={`url(#${arrowInk})`} />
          <circle cx={zTip.x} cy={zTip.y} r="9" fill="var(--color-ink)" fillOpacity="0.12" stroke="var(--color-ink)" strokeOpacity="0.6" />
          <g fontSize="12" fontWeight="700">
            <text x={zTip.x + 10} y={zTip.y - 8} fill="var(--color-ink)">
              {zLabel}
            </text>
            <text x={wTip.x + 10} y={wTip.y + 16} fill="var(--accent)">
              {wLabel}
            </text>
          </g>
          <g fill="currentColor" className="text-ink/50" fontSize="10">
            <text x={W - 4} y={CY - 5} textAnchor="end">
              Re
            </text>
            <text x={CX + 5} y="11">
              Im
            </text>
            <text x={px(extent)} y={CY + 13} textAnchor="middle">
              {sig(extent)}
            </text>
            <text x={CX - 5} y={py(extent) + 3.5} textAnchor="end">
              {`${sig(extent)}i`}
            </text>
          </g>
        </svg>
      </div>
      <Readout>
        z = {polar(re, im)} · {wLabel} = {polar(w.re, w.im)}
      </Readout>
      <Controls>
        <ParamSlider widget="complex-plane" name="re" {...props} />
        <ParamSlider widget="complex-plane" name="im" {...props} />
        <ParamSlider widget="complex-plane" name="power" {...props} />
      </Controls>
    </>
  );
}
