import type { CSSProperties } from "react";
import { Bidi } from "../cards/Bidi";

const HEBREW_RUN = /[֐-׿יִ-ﭏ]+(?:[\s'"\-־׳״]+[֐-׿יִ-ﭏ]+)*/g;

type Unit = { text: string; he: boolean };

/** Words in reading order; a Hebrew run stays one unit so it keeps reading right to left (see Bidi). */
export function wordUnits(text: string): Unit[] {
  const units: Unit[] = [];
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
  // Assistive tech (and text search) get the sentence whole; the lit words are only its picture.
  return (
    <>
      <span className="sr-only">
        <Bidi text={after ? text + after : text} />
      </span>
      <span aria-hidden="true">
        {units.map((u, i) => {
          const style = { animationDelay: `${delay + i * step}ms` } as CSSProperties;
          const word = u.he ? (
            <bdi lang="he" className="word-light inline-block" style={style}>
              {u.text}
            </bdi>
          ) : (
            <span className="word-light inline-block" style={style}>
              {u.text}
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
  return /[.!?…:]$/.test(t) ? t : `${t}.`;
}
