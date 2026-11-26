import type { ReactNode } from "react";

/** A run of Hebrew words (letters, and the spaces, quotes, hyphens and geresh between them). */
export const HEBREW_RUN = /[֐-׿יִ-ﭏ]+(?:[\s'"\-־׳״]+[֐-׿יִ-ﭏ]+)*/g;
/** Letters that read left to right in a Hebrew lesson: Latin, Greek (π, ω, Ω), the micro and ohm signs. */
const LTR_LETTERS = "A-Za-z\u0391-\u03A9\u03B1-\u03C9\u00B5\u2126";
const NUMBER = "[0-9]+(?:[.,][0-9]+)*";
const WORD = `[${LTR_LETTERS}][${LTR_LETTERS}0-9_]*`;
/** A word, a number, or a number with its unit attached ("10kΩ", "50%"). */
const TOKEN = `(?:${NUMBER}[%°]?(?:${WORD})?|${WORD})`;
/** What joins tokens into one run: a maths operator (spaced or not), or a space, dot, colon, apostrophe or hyphen. */
const JOIN = "(?: ?[=+×*^<>≈≤≥−/·] ?|[ .:'’-])";
/**
 * A left-to-right run inside Hebrew: Latin words, and numbers tied to them ("50 Hz", "1/k",
 * "f = 1/T", "-3 dB"), with a trailing "+" or "#" ("C++"). Without isolation the bidi algorithm sets
 * "1/k" as "k/1" and "50 Hz" as "Hz 50". A sign is taken only at the start of a word, so the hyphen
 * of a Hebrew prefix ("ב-5 V") stays with the prefix. A sentence's own full stop is left out, so it
 * stays at the Hebrew end of the line. Not every match needs isolating: see `needsIsolation`.
 */
export const LATIN_RUN = new RegExp(`(?:(?<![^\\s(\\[])[-−+±])?${TOKEN}(?:${JOIN}${TOKEN})*[+#]*`, "g");

const HAS_LTR_LETTER = new RegExp(`[${LTR_LETTERS}]`);
const HAS_MATHS = /^[-−+±]|[/=^<>≈≤≥×*+]/;
/** A bare number ("1,000", "12:30", "5") is set correctly by the browser; a run with a letter or an operator is not. */
export function needsIsolation(run: string): boolean {
  return HAS_LTR_LETTER.test(run) || HAS_MATHS.test(run);
}

const HEBREW_LETTER = /[\u05D0-\u05EA]/;
const LATIN_LETTER = /[A-Za-z]/;

/**
 * True when the text is mostly Hebrew (the app's content), false for a stored English lesson. Counted
 * in words, not letters, so long Latin names ("sigrok PulseView") cannot outweigh a Hebrew sentence; a
 * word with a Hebrew prefix ("ב-LTspice") counts as Hebrew.
 */
export function isHebrew(text: string): boolean {
  let h = 0;
  let l = 0;
  for (const w of text.split(/\s+/)) {
    if (HEBREW_LETTER.test(w)) h++;
    else if (LATIN_LETTER.test(w)) l++;
  }
  return h > 0 && h >= l;
}

/**
 * The direction of a block of content, by its dominant script: Hebrew text is rtl even when it starts
 * with a Latin name ("Intel מכריזה…", where `dir="auto"` would wrongly pick ltr from the first letter);
 * an English text (a drop stored before the app went Hebrew) is ltr; text with no letters inherits.
 */
export function dirOf(text: string): "rtl" | "ltr" | undefined {
  if (isHebrew(text)) return "rtl";
  return /[A-Za-z]/.test(text) ? "ltr" : undefined;
}

/**
 * Mixed-direction text. Lessons are Hebrew with Latin terms, units and product names inline; lessons
 * stored before the app went Hebrew are English with the odd Hebrew term. Each run of the minority
 * script is isolated in a `<bdi>`, so it keeps its own direction and never drags the punctuation or
 * the words around it across: in Hebrew text "C++" stays "C++", in English text "(עכבה)" keeps its
 * brackets. Give the block that holds it `dir={dirOf(text)}` (or let it inherit the page's rtl).
 * `base` forces the reading: a single word of a Hebrew sentence ("1/k.") is still Hebrew text.
 */
export function Bidi({ text, base }: { text: string; base?: "rtl" | "ltr" }): ReactNode {
  const hebrew = base ? base === "rtl" : isHebrew(text);
  // A text with no Hebrew at all (a quiz option such as "1/RC" in a Hebrew lesson) is one LTR island.
  if (!hebrew && !HEBREW_LETTER.test(text)) return LATIN_LETTER.test(text) ? <bdi dir="ltr">{text}</bdi> : text;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(hebrew ? LATIN_RUN : HEBREW_RUN)) {
    if (hebrew && !needsIsolation(m[0])) continue;
    const at = m.index;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      hebrew ? (
        <bdi key={at} dir="ltr">
          {m[0]}
        </bdi>
      ) : (
        <bdi key={at} lang="he">
          {m[0]}
        </bdi>
      ),
    );
    last = at + m[0].length;
  }
  if (parts.length === 0) return text;
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
