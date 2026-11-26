import Link from "next/link";
import type { ReactNode } from "react";
import { he } from "@/i18n/he";
import { Bidi } from "../cards/Bidi";
import { IconBack } from "./icons";

/**
 * Shared pieces of the Keynote screens beyond Today, so every screen speaks the same way:
 * the same back control, one small grey eyebrow, a statement set large and tight with its full stop,
 * the white pill (Today's Start pill) and the quiet frosted one (the lesson's Back key).
 */

/** The white pill: Today's "Start · 4 min". The section light glows under it through `--accent`. */
export const PILL_INK =
  "press inline-flex h-[54px] items-center justify-center gap-2.5 rounded-full bg-ink px-6 text-[16px] font-semibold tracking-[-0.01em] text-black shadow-[0_10px_40px_-8px_color-mix(in_oklab,var(--accent,#ffd60a)_55%,transparent),0_0_0_1px_rgb(255_255_255/0.2)] hover:bg-white disabled:opacity-50 disabled:hover:bg-ink disabled:shadow-none";

/** The quiet pill: frosted, like the lesson's Back key. */
export const PILL_FROST =
  "press frost inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium tracking-[-0.01em] text-ink transition-colors hover:bg-white/[0.16] disabled:opacity-50";

/** A text control: grey, brightens on hover; at least 44px tall. */
export const TEXT_BUTTON = "press inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] text-mute transition-colors hover:text-ink";

/** A borderless dark field, lit by the section light while focused. */
export const FIELD =
  "w-full rounded-2xl bg-white/[0.05] px-4 py-3.5 text-[17px] text-ink transition-shadow placeholder:text-mute focus:bg-white/[0.07] focus:shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_70%,transparent),0_0_28px_-8px_var(--accent)] focus:outline-none";

/** The "AI-written" label ("נכתב ב-AI"): under every lesson card and every answer or pushback the model wrote. */
export function AiLabel({ className = "" }: { className?: string }) {
  return (
    // dir="rtl": a Hebrew label, kept right to left even on an English (LTR) card.
    <span dir="rtl" className={`flex items-center gap-1.5 text-[12px] text-mute ${className}`}>
      <span aria-hidden="true" className="size-1 rounded-full bg-mute" />
      {he.common.aiWritten}
    </span>
  );
}

/** The round back control at the top start (right, in Hebrew) of every screen that Today opens (the lesson's close button's twin). */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="press -ms-3 grid size-11 shrink-0 place-items-center rounded-full text-mute transition-colors hover:text-ink">
      <IconBack className="size-[20px]" strokeWidth={1.8} />
    </Link>
  );
}

/** The top row of a screen: the back control (when there is one) and its one grey eyebrow. */
export function ScreenTop({ back, children, right }: { back?: { href: string; label: string }; children?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center gap-1">
      {back && <BackLink {...back} />}
      <p className="eyebrow min-w-0 flex-1 truncate">{children}</p>
      {right}
    </div>
  );
}

/** Ends with a full stop, launch-slide style, unless it already ends in punctuation. */
const needsStop = (t: string) => !/[.!?…:״"]$/.test(t.trim());

/**
 * A statement: the text in its own span (so it reads and is found exactly as written) and the launch
 * full stop beside it, hidden from assistive tech.
 */
export function Stated({ text }: { text: string }) {
  return (
    <>
      <span>
        <Bidi text={text.trim()} />
      </span>
      {needsStop(text) && <span aria-hidden="true">.</span>}
    </>
  );
}

/** The first sentence in white, the rest in grey: the two-tone sentence (as on the lesson cards). */
export function TwoTone({ text }: { text: string }) {
  const m = /^(.+?[.!?])(\s+)([\s\S]+)$/.exec(text);
  if (!m) return <Bidi text={text} />;
  return (
    <>
      <Bidi text={m[1]} />
      {m[2]}
      <span className="tone-quiet">
        <Bidi text={m[3]} />
      </span>
    </>
  );
}

/**
 * A luminous rail (the widgets' slider track, read-only): a hairline lit in the section light up to
 * the value, with a bright point at the end. Exposed as a progressbar.
 */
export function Rail({
  label,
  value,
  max,
  text,
  warn = false,
  className = "",
}: {
  label: string;
  value: number;
  max: number;
  text: string;
  /** Near the limit: the light turns to the warning colour. */
  warn?: boolean;
  className?: string;
}) {
  const pct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
  const light = warn ? "var(--color-wrong)" : "var(--accent)";
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={text}
      className={`relative h-5 ${className}`}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/[0.12]" />
      {/* Fills from the start: right to left, as a Hebrew reader expects a meter to fill. */}
      <span aria-hidden="true" className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${pct}%` }}>
        <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full" style={{ background: light, boxShadow: `0 0 10px 1px ${light}` }} />
      </span>
      {pct > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-white ltr:-translate-x-1/2"
          style={{ insetInlineStart: `${pct}%`, boxShadow: `0 0 10px 2px ${light}` }}
        />
      )}
    </div>
  );
}
