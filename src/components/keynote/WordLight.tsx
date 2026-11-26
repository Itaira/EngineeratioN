import type { CSSProperties } from "react";
import { Bidi, HEBREW_RUN, isHebrew } from "../cards/Bidi";

type Unit = { text: string; he: boolean };

const HAS_HEBREW = /[\u0590-\u05FF]/;
const HAS_LATIN = /[A-Za-z]/;
const BARE_NUMBER = /^[-−+±]?[0-9]+(?:[.,][0-9]+)*$/;

/**
 * Words in reading order. Each word lights on its own, but a run of the other script stays one unit so
 * it keeps its own direction (each lit word is an inline-block, which the bidi algorithm treats as a
 * neutral and lays out in the paragraph's direction). In Hebrew text consecutive Latin words ("sigrok
 * PulseView") form one unit; in a stored English lesson a Hebrew run does.
 */
export function wordUnits(text: string): Unit[] {
  const units: Unit[] = [];
  if (isHebrew(text)) {
    const latinOnly = (w: string) => HAS_LATIN.test(w) && !HAS_HEBREW.test(w);
    for (const w of text.split(/\s+/)) {
      if (!w) continue;
      const prev = units[units.length - 1];
      // A number stays with the unit after it ("50 Hz"), or the two would swap sides.
      if (prev && latinOnly(w) && ((!prev.he && latinOnly(prev.text)) || BARE_NUMBER.test(prev.text))) {
        prev.text += ` ${w}`;
        prev.he = false;
      } else units.push({ text: w, he: !latinOnly(w) });
    }
    return units;
  }
  const pushWords = (s: string) => {
    for (const w of s.split(/\s+/)) if (w) units.push({ text: w, he: false });
  };
  let last = 0;
  for (const m of text.matchAll(HEBREW_RUN)) {
    const at = m.index;
    if (at > last) pushWords(text.slice(last, at));
    units.push({ text: m[0], he: true });
    last = at + m[0].length;
  }
  if (last < text.length) pushWords(text.slice(last));
  return units;
}

/**
 * A sentence that lights up word by word, from 30% to full brightness (Opal). Pure CSS with a
 * per-word delay, so the words are in the HTML and readable before any script runs; with reduced
 * motion they are simply at full brightness. Put `dir="auto"` on the element that holds it.
 */
export function WordLight({ text, delay = 0, step = 55, after }: { text: string; delay?: number; step?: number; after?: string }) {
  const units = wordUnits(text);
  // In a Hebrew sentence each lit word is still Hebrew text: "1/k." keeps its order and its full stop.
  const base = isHebrew(text) ? "rtl" : undefined;
  // Assistive tech (and text search) get the sentence whole; the lit words are only its picture.
  return (
    <>
      <span className="sr-only">
        <Bidi text={after ? text + after : text} />
      </span>
      <span aria-hidden="true">
        {units.map((u, i) => {
          const style = { animationDelay: `${delay + i * step}ms` } as CSSProperties;
          const word = (
            <span className="word-light inline-block" style={style}>
              {base ? <Bidi text={u.text} base={base} /> : u.text}
              {i === units.length - 1 && after ? after : null}
            </span>
          );
          return (
            <span key={i}>
              {word}
              {i < units.length - 1 ? " " : null}
            </span>
          );
        })}
      </span>
    </>
  );
}

/** Ends a statement with a full stop, launch-slide style, unless it already ends in punctuation. */
export function statement(text: string): string {
  const t = text.trim();
  return /[.!?…:״"]$/.test(t) ? t : `${t}.`;
}
