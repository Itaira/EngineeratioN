"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent, type RefObject } from "react";
import type { Drawing } from "./geometry";
import { Luminous } from "./Luminous";

/**
 * The launch: tapping Start on Today carries the Spark object into the lesson's first card.
 *
 * It no longer depends on a recorded box and a time window. Tapping Start hands the object to the
 * `LaunchLayer`, which lives in the signed-in layout and so survives the route change: a copy of the
 * object is held on a fixed layer exactly where it was, while Today dims to black behind it ("the
 * house lights go down"). However long the lesson takes to load, the copy waits. When the hook card
 * mounts it reports where its own object sits; the copy flies there (one transform), the lesson's
 * controls come up around it, and the real object takes over. The handover is driven by the card
 * arriving, not by a clock, so it plays every time Start is tapped.
 *
 * Opened any other way (a reload, a link from the Map, the archive), there is no launch in flight and
 * the hook card powers its object on as usual. A launch that never lands (navigation abandoned) fades
 * away after a few seconds. Under reduced motion nothing travels: the object cross-fades in place.
 */

export type Box = { x: number; y: number; w: number; h: number };

type Launch = {
  id: number;
  from: Box;
  drawing: Drawing;
  accent: string;
  reduce: boolean;
  /** Set when the hook card has mounted: where to land, and how to hand over to the real object. */
  target: Box | null;
  reveal: (() => void) | null;
};

let current: Launch | null = null;
let seq = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const getLaunch = () => current;

/** A plain click (not one that opens a new tab or window). */
function plainClick(e?: MouseEvent) {
  return !e || (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey);
}

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/** Starts a launch from `el` (Today's Spark object). Call from the Start pill's or the hero's click. */
export function beginLaunch(el: Element | null, drawing: Drawing, accent: string, e?: MouseEvent) {
  if (!el || !plainClick(e)) return;
  const from = boxOf(el);
  if (from.w <= 0 || from.h <= 0) return;
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  current = { id: ++seq, from, drawing, accent, reduce, target: null, reveal: null };
  emit();
}

/** Ends the launch in flight (it landed, or was abandoned). */
export function endLaunch(id?: number) {
  if (!current || (id !== undefined && current.id !== id)) return;
  current = null;
  emit();
}

/** True while a launch waits for its card (read once by the hook card when it mounts). */
export function launchPending(): boolean {
  return current !== null && current.target === null;
}

/**
 * The hook card's side. On mount, if a launch is waiting, it hides its own object, reports where that
 * object sits, and shows it again when the copy has landed. Returns whether this card is the landing
 * place, so the card can skip its own power-on (the object arrives already lit).
 */
export function useLaunchArrival(ref: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  // Read once, at the card's first render: a later launch never re-targets a card already on screen.
  const [landing] = useState(() => enabled && launchPending());
  useLayoutEffect(() => {
    const el = ref.current;
    const launch = current;
    if (!landing || !el || !launch || launch.target !== null) return;
    const target = boxOf(el);
    if (target.w <= 0 || target.h <= 0) {
      endLaunch(launch.id);
      return;
    }
    if (launch.reduce) {
      el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      endLaunch(launch.id);
      return;
    }
    el.style.opacity = "0";
    current = { ...launch, target, reveal: () => (el.style.opacity = "") };
    emit();
  }, [landing, ref]);
  return landing;
}

/** How long a copy may wait for its card before it gives up and fades. */
const ABANDON_MS = 12000;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * The fixed layer that carries the object across the route change. Mounted once in the signed-in
 * layout; renders nothing unless a launch is in flight.
 */
export function LaunchLayer() {
  const launch = useSyncExternalStore(subscribe, getLaunch, () => null);
  const pathname = usePathname();
  const copyRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);

  // Abandoned: he went somewhere other than the lesson, or it never arrived.
  useEffect(() => {
    if (!launch || launch.target) return;
    if (pathname !== "/" && !pathname.startsWith("/lesson/")) {
      endLaunch(launch.id);
      return;
    }
    const t = window.setTimeout(() => {
      const fade = copyRef.current?.parentElement?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      if (fade) fade.onfinish = () => endLaunch(launch.id);
      else endLaunch(launch.id);
    }, ABANDON_MS);
    return () => window.clearTimeout(t);
  }, [launch, pathname]);

  // The flight: from where it was on Today to where the card holds it.
  useLayoutEffect(() => {
    const copy = copyRef.current;
    if (!launch?.target || !copy) return;
    const { from, target } = launch;
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const sx = target.w / from.w;
    const sy = target.h / from.h;
    if (typeof copy.animate !== "function") {
      launch.reveal?.();
      endLaunch(launch.id);
      return;
    }
    curtainRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 120, easing: "ease-out", fill: "forwards" });
    const flight = copy.animate(
      [
        { transform: "translate(0px, 0px) scale(1, 1)" },
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      ],
      { duration: 700, easing: EASE, fill: "forwards" },
    );
    flight.onfinish = () => {
      launch.reveal?.();
      endLaunch(launch.id);
    };
    return () => {
      flight.onfinish = null;
    };
  }, [launch]);

  if (!launch || launch.reduce) return null;
  const { from, drawing, accent } = launch;
  const style = { left: from.x, top: from.y, width: from.w, height: from.h, transformOrigin: "0 0", "--accent": accent } as CSSProperties;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45]">
      {/* The house lights go down: Today dims to black behind the object. */}
      <div ref={curtainRef} className="launch-curtain absolute inset-0 bg-black" />
      <div ref={copyRef} className="fixed" style={style}>
        <span className="glow-pool breathe inset-x-[6%] inset-y-[10%] opacity-90" />
        <Luminous drawing={drawing} className="size-full" />
      </div>
    </div>
  );
}
