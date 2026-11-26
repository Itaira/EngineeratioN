"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";

/** True once the element has been half in view (at once where IntersectionObserver is missing). */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const t = window.setTimeout(() => setSeen(true), 0);
      return () => window.clearTimeout(t);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A number whose digits roll up into place when it comes into view (Opal, Family): each digit is a
 * column of 0–9 moved with `transform` only. Visual only (aria-hidden); give the real value to
 * assistive tech next to it. Fixed-width digits, so nothing shifts. With reduced motion the
 * MotionConfig in the shell jumps straight to the value.
 */
export function RollingNumber({ value, pad = 1, delay = 0, className = "" }: { value: number; pad?: number; delay?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useSeen(ref);
  const text = String(Math.max(0, Math.round(value))).padStart(pad, "0");
  return (
    <span ref={ref} aria-hidden="true" className={`inline-flex font-mono tabular-nums ${className}`} style={{ lineHeight: 1 }}>
      {[...text].map((ch, i) => {
        const d = Number(ch);
        return (
          <span key={`${text.length}-${i}`} className="relative inline-block h-[1em] w-[0.6em] overflow-hidden">
            <motion.span
              className="absolute inset-x-0 top-0 flex flex-col items-center"
              initial={false}
              animate={{ y: seen ? `${-d * 10}%` : "0%" }}
              transition={{ duration: 0.9 + i * 0.15, delay: delay + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            >
              {DIGITS.map((g) => (
                <span key={g} className="block h-[1em] leading-none">
                  {g}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
