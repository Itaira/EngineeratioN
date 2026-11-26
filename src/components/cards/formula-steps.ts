/**
 * The idea card's formula, taken apart for the step-through (Keynote's signature moment).
 *
 * `splitFormula` cuts TeX at its top level into the terms a reader points at ("f(t)", "4/π", "Σ…",
 * a fraction) and the operators between them. `splitPieces` cuts the card's own sentence into short
 * pieces. `planSteps` pairs each piece, in reading order, with the terms its words name ("sum" or
 * "סכום" lights the Σ, "height" or "גובה" the coefficients, "signal" or "אות" the left-hand side,
 * "frequency" or "תדר" the sines). Hebrew and English sentences both work. Nothing is
 * written here: every caption is the card's text, verbatim, in order. When a piece names no term,
 * the whole formula stays softly lit under it. Presentation only; pure, so it is tested directly.
 */

export type Part = { tex: string; op: boolean };

const BIG = /^\\(?:d|t)?frac|^\\(?:sum|prod|int|iint|oint|lim|sqrt|left|binom|dbinom|tbinom|overline|underbrace|overbrace)\b/;
const OPS = new Set(["=", "+", "-", "\\cdot", "\\times", "\\approx", "\\equiv", "\\le", "\\leq", "\\ge", "\\geq", "<", ">", "\\neq", "\\propto", "\\to", "\\pm", "\\mp", "\\sim"]);
const SIZED = /^\\(?:big|Big|bigg|Bigg)[lr]?$/;

/** Reads one brace group starting at `i` (which must be "{"); returns the index after it, or -1. */
function group(tex: string, i: number): number {
  let depth = 0;
  for (let j = i; j < tex.length; j++) {
    const c = tex[j];
    if (c === "\\") {
      j++;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return j + 1;
    }
  }
  return -1;
}

/** One argument after a command or a sub/superscript: a brace group, a command, or one character. */
function argument(tex: string, i: number): number {
  while (tex[i] === " ") i++;
  if (i >= tex.length) return -1;
  if (tex[i] === "{") return group(tex, i);
  if (tex[i] === "\\") {
    const m = /^\\(?:[A-Za-z]+|.)/.exec(tex.slice(i));
    return m ? i + m[0].length : -1;
  }
  return i + 1;
}

type Atom = { tex: string; big: boolean; op: boolean };

/** Top-level atoms of a TeX string, or null when it uses something this reader will not take apart. */
function atoms(tex: string): Atom[] | null {
  const out: Atom[] = [];
  let i = 0;
  while (i < tex.length) {
    const c = tex[i];
    if (c === " ") {
      i++;
      continue;
    }
    let end = -1;
    let big = false;
    let op = false;
    if (c === "\\") {
      const name = /^\\(?:[A-Za-z]+|.)/.exec(tex.slice(i))![0];
      if (name === "\\\\" || name === "\\begin" || name === "\\end" || name === "\\right" || name === "\\middle") return null;
      if (OPS.has(name)) {
        end = i + name.length;
        op = true;
      } else if (name === "\\left") {
        // Through the matching \right and its delimiter.
        let depth = 0;
        let j = i;
        for (; j < tex.length; j++) {
          if (tex.startsWith("\\left", j)) depth++;
          else if (tex.startsWith("\\right", j)) {
            depth--;
            if (depth === 0) {
              j += "\\right".length;
              j = argument(tex, j);
              break;
            }
          }
        }
        if (depth !== 0 || j < 0) return null;
        end = j;
        big = true;
      } else if (/^\\(?:d|t)?frac$|^\\(?:d|t)?binom$/.test(name)) {
        const a = argument(tex, i + name.length);
        const b = a < 0 ? -1 : argument(tex, a);
        if (b < 0) return null;
        end = b;
        big = true;
      } else if (SIZED.test(name)) {
        end = argument(tex, i + name.length);
      } else if (name === "\\sqrt") {
        let j = i + name.length;
        if (tex[j] === "[") {
          const close = tex.indexOf("]", j);
          if (close < 0) return null;
          j = close + 1;
        }
        end = argument(tex, j);
        big = true;
      } else {
        end = i + name.length;
        big = BIG.test(name);
        // Commands that take groups (\hat{x}, \mathrm{d}, \overline{z}) keep them.
        while (tex[end] === "{") end = group(tex, end);
      }
    } else if (c === "{") {
      end = group(tex, i);
    } else if (c === "(" || c === "[") {
      // A bracket group stays together, so "+" inside (2k+1) is not a top-level split.
      const close = c === "(" ? ")" : "]";
      let depth = 0;
      for (let j = i; j < tex.length; j++) {
        if (tex[j] === "\\") {
          j++;
          continue;
        }
        if (tex[j] === c) depth++;
        else if (tex[j] === close && --depth === 0) {
          end = j + 1;
          break;
        }
      }
    } else if (c === "=" || c === "+" || c === "-" || c === "<" || c === ">") {
      end = i + 1;
      op = true;
    } else if (c === "}" || c === ")" || c === "]" || c === "&") {
      return null;
    } else {
      end = i + 1;
    }
    if (end <= i) return null;
    // Sub- and superscripts belong to what they follow.
    while (tex[end] === "_" || tex[end] === "^" || tex[end] === "'") {
      if (tex[end] === "'") {
        end++;
        continue;
      }
      const after = argument(tex, end + 1);
      if (after < 0) return null;
      end = after;
    }
    out.push({ tex: tex.slice(i, end), big, op });
    i = end;
  }
  return out;
}

/**
 * Splits a formula into terms and operators at its top level. Runs of small atoms ("f", "(t)") join
 * into one term; a fraction, a big operator with its limits, a root or a \left…\right group is a
 * term of its own. Returns a single term when the TeX cannot be taken apart safely.
 */
export function splitFormula(tex: string): Part[] {
  const list = atoms(tex.trim());
  if (!list || list.length === 0) return [{ tex, op: false }];
  const parts: Part[] = [];
  let run = "";
  const flush = () => {
    if (run.trim()) parts.push({ tex: run.trim(), op: false });
    run = "";
  };
  for (const a of list) {
    if (a.op) {
      flush();
      parts.push({ tex: a.tex, op: true });
    } else if (a.big) {
      flush();
      parts.push({ tex: a.tex, op: false });
    } else {
      run += (run && /^[A-Za-z]/.test(a.tex) && /\\[A-Za-z]+$/.test(run) ? " " : "") + a.tex;
    }
  }
  flush();
  // A leading sign belongs to the term after it.
  return parts.filter((p) => p.tex).length > 0 ? parts : [{ tex, op: false }];
}

const HEBREW = /[\u05D0-\u05EA]/g;
const LATIN = /[A-Za-z]/g;
const isHebrewText = (t: string) => (t.match(HEBREW)?.length ?? 0) >= Math.max(1, t.match(LATIN)?.length ?? 0);

/** Clause breaks, best first. Hebrew joins most little words to the next one, so its list is short. */
const ENGLISH_BREAKS = [", ", " is ", " are ", " at ", " with ", " which ", " where ", " so ", " and "];
const HEBREW_BREAKS = [", ", " – ", " הוא ", " היא ", " הם ", " הן ", " עם ", " כאשר ", " אשר ", " ולכן ", " כך ש", " אבל "];

/**
 * The card's sentence in short pieces: sentences, and long ones cut at a natural clause break. Hebrew
 * packs more into a word (prefixes join it), so a Hebrew piece is cut from 7 words, an English one
 * from 10. A long piece with no clause break is cut near its middle, so a sentence the cue words miss
 * still steps through in pieces.
 */
export function splitPieces(text: string): string[] {
  const sentences = (text.match(/[^.!?]+[.!?]+["'״)\]]*(?:\s+|$)|[^.!?]+$/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
  const out: string[] = [];
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  const hebrew = isHebrewText(text);
  const max = hebrew ? 6 : 9;
  const breaks = hebrew ? HEBREW_BREAKS : ENGLISH_BREAKS;
  const cut = (s: string) => {
    if (words(s) <= max) {
      out.push(s);
      return;
    }
    for (const sep of breaks) {
      const at = s.indexOf(sep, 1);
      if (at < 0) continue;
      const left = sep === ", " ? s.slice(0, at + 1) : s.slice(0, at);
      const right = sep === ", " ? s.slice(at + 2) : s.slice(at + 1);
      if (words(left) >= 2 && words(right) >= 2) {
        cut(left);
        cut(right);
        return;
      }
    }
    // No clause break: halve a long run at the word nearest its middle.
    const ws = s.split(/\s+/);
    if (ws.length > max + 3) {
      const half = Math.ceil(ws.length / 2);
      out.push(ws.slice(0, half).join(" "));
      cut(ws.slice(half).join(" "));
      return;
    }
    out.push(s);
  };
  sentences.forEach(cut);
  return out;
}

type Kind = "coef" | "sum" | "lhs" | "wave";

/**
 * A Hebrew word from a list, with the one-letter prefixes Hebrew joins to it (ו, ה, ב, ל, מ, ש, כ: up
 * to three, "ובכפולות"), and nothing else attached on either side. `\b` does not see Hebrew letters,
 * so the edges are explicit.
 */
const hebrewWords = (words: string, prefixes = "[והבלמשכ]{0,3}") => new RegExp(`(?<![\\u0590-\\u05FF])${prefixes}(?:${words})(?![\\u0590-\\u05FF])`);

/** Each kind of term, and the words in a sentence that name it: English first, then Hebrew. */
const CUES: [Kind, RegExp[]][] = [
  [
    "coef",
    [
      /\b(height|heights|amplitude|weight|scale|size|strength|coefficient|gain|shrink\w*)\b/i,
      hebrewWords("גובה|גובהה|גובהו|גבהים|משרעת|משרעות|אמפליטודה|אמפליטודות|מקדם|מקדמים|משקל|משקלים|עוצמה|עוצמות|הגבר|הגברה|מתכווץ|מתכווצת|מתכווצים|דועך|דועכת|דועכים"),
    ],
  ],
  [
    "sum",
    [
      /\b(sum|sums|add|adding|added|total|integral|accumulat\w*|superpos\w*)\b/i,
      hebrewWords("סכום|סכומים|סכימה|סוכמים|חיבור|מחברים|מחבר|מחברת|מצטבר|מצטברת|מצטברים|צבירה|אינטגרל|אינטגרלים|סופרפוזיציה|סך"),
    ],
  ],
  [
    "lhs",
    [
      /\b(signal|function|output|response)\b/i,
      // "אות" only with the prefixes that make sense before it, so "מאות" (hundreds) is not a signal.
      hebrewWords("אות|אותות", "(?:ו|ה|ב|ל|וה|שה|מה|בה|לה)?"),
      hebrewWords("פונקציה|פונקציית|פונקציות|מוצא|תגובה|תגובת"),
    ],
  ],
  [
    "wave",
    [
      /\b(sine|sines|cosine|cosines|frequenc\w*|harmonic|harmonics|multiples?|oscillat\w*|phase|rotat\w*)\b/i,
      hebrewWords("סינוס|סינוסים|סינוסי|קוסינוס|קוסינוסים|תדר|תדרים|תדירות|הרמוניה|הרמוניות|הרמונית|כפולה|כפולות|תנודה|תנודות|מתנודד|פאזה|מופע|סיבוב|מסתובב|גל|גלים|גלי"),
    ],
  ],
];

function termKinds(tex: string, lhs: boolean): Set<Kind> {
  const kinds = new Set<Kind>();
  if (lhs) kinds.add("lhs");
  if (/\\(?:sum|int|prod|oint|iint)/.test(tex)) kinds.add("sum");
  if (/\\(?:sin|cos|tan|exp)|e\^/.test(tex)) kinds.add("wave");
  const bare = tex.replace(/\\[A-Za-z]+/g, "");
  if (/^\\(?:d|t)?frac/.test(tex) || !/[a-zA-Z]/.test(bare)) kinds.add("coef");
  return kinds;
}

export type Step = {
  /** The caption: a piece of the card's sentence, verbatim. */
  caption: string;
  /** Indexes into the parts that light up; empty means the whole formula, softly. */
  lit: number[];
  /** The word in the caption that names the lit term, set in white (two-tone). */
  cue: string | null;
};

/** One step per piece of the sentence; the last one lights the whole formula. */
export function planSteps(parts: Part[], pieces: string[]): Step[] {
  const firstRel = parts.findIndex((p) => p.op && /^(=|\\approx|\\equiv|\\propto|\\sim)$/.test(p.tex));
  const terms = parts.map((p, i) => (p.op ? null : termKinds(p.tex, firstRel > 0 && i < firstRel)));
  return pieces.map((caption, k) => {
    if (k === pieces.length - 1 && pieces.length > 1) return { caption, lit: [], cue: null };
    for (const [kind, res] of CUES) {
      const m = res.map((re) => re.exec(caption)).find(Boolean);
      if (!m) continue;
      const lit = terms.flatMap((t, i) => (t?.has(kind) ? [i] : []));
      if (lit.length > 0 && lit.length < terms.filter(Boolean).length) return { caption, lit, cue: m[0] };
    }
    return { caption, lit: [], cue: null };
  });
}
