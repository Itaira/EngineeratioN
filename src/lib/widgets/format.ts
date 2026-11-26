/** Number formatting for widget readouts and slider values. */

/** A typographic minus for negative numbers. */
const minus = (s: string) => s.replace(/^-/, "−");

/** `n` to `digits` significant figures, trailing zeros dropped ("159", "1.5", "0.0159"). */
export function sig(n: number, digits = 3): string {
  if (n === 0 || !Number.isFinite(n)) return String(n === 0 ? 0 : n);
  return minus(String(Number(n.toPrecision(digits))));
}

/** `n` to at most `decimals` decimals, trailing zeros dropped, never "-0". */
export function fixed(n: number, decimals: number): string {
  const v = Number(n.toFixed(decimals));
  return minus(String(v === 0 ? 0 : v));
}

/** The number of decimals in a slider step (0.01 → 2). */
export function decimalsOf(step: number): number {
  const s = String(step);
  const dot = s.indexOf(".");
  return dot < 0 ? 0 : s.length - dot - 1;
}

const PREFIXES: [number, string][] = [
  [1e9, "G"],
  [1e6, "M"],
  [1e3, "k"],
  [1, ""],
  [1e-3, "m"],
  [1e-6, "µ"],
  [1e-9, "n"],
];

/** A value with an SI prefix to 3 significant figures: 159 Hz, 1.59 kHz, 1 ms, 100 kΩ. */
export function si(value: number, unit: string): string {
  if (value === 0 || !Number.isFinite(value)) return `${sig(value)} ${unit}`;
  // Round first, so 999.7 becomes "1 k" rather than "1000".
  const rounded = Number(value.toPrecision(3));
  const [scale, prefix] = PREFIXES.find(([s]) => Math.abs(rounded) >= s) ?? PREFIXES[PREFIXES.length - 1];
  return `${sig(rounded / scale)} ${prefix}${unit}`;
}

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A whole number as superscript digits (2 → "²"). */
export const superscript = (n: number) => [...String(n)].map((d) => SUPERSCRIPT[Number(d)] ?? d).join("");

const SUBSCRIPT = "₀₁₂₃₄₅₆₇₈₉";
/** A whole number as subscript digits (2 → "₂"). */
export const subscript = (n: number) => [...String(n)].map((d) => SUBSCRIPT[Number(d)] ?? d).join("");
