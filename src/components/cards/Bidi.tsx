import type { ReactNode } from "react";

const HEBREW_RUN = /[֐-׿יִ-ﭏ]+(?:[\s'"\-־׳״]+[֐-׿יִ-ﭏ]+)*/g;

/**
 * Lesson text is English with the odd Hebrew term inline, e.g. "impedance (עכבה)". Each Hebrew run
 * is wrapped in `<bdi lang="he">` so it reads right to left without flipping the parentheses or the
 * English around it. Put `dir="auto"` on the block that holds it.
 */
export function Bidi({ text }: { text: string }): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(HEBREW_RUN)) {
    const at = m.index;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <bdi key={at} lang="he">
        {m[0]}
      </bdi>,
    );
    last = at + m[0].length;
  }
  if (parts.length === 0) return text;
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
