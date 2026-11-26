/**
 * The physics and maths behind the interactive widgets. Pure functions, no React.
 *
 * Units: resistance in ohms, capacitance in microfarads, inductance in millihenries, lengths in
 * nanometres, frequencies in hertz, energy in electronvolts.
 */

const UF = 1e-6;
const MH = 1e-3;
const NM = 1e-9;

/** Cutoff of a first-order RC low-pass, 1/(2πRC). */
export function rcCutoffHz(rOhm: number, cUf: number): number {
  return 1 / (2 * Math.PI * rOhm * cUf * UF);
}

/** Gain of the RC low-pass at `fHz`, in dB: −10·log10(1 + (f/fc)²). */
export function rcGainDb(fHz: number, rOhm: number, cUf: number): number {
  const ratio = fHz / rcCutoffHz(rOhm, cUf);
  return -10 * Math.log10(1 + ratio * ratio);
}

/** Resonant frequency of an LC pair, 1/(2π√(LC)). */
export function rlcResonanceHz(lMh: number, cUf: number): number {
  return 1 / (2 * Math.PI * Math.sqrt(lMh * MH * cUf * UF));
}

/** Quality factor of a series RLC circuit, (1/R)·√(L/C). */
export function rlcQ(rOhm: number, lMh: number, cUf: number): number {
  return Math.sqrt((lMh * MH) / (cUf * UF)) / rOhm;
}

/** A series RLC circuit's current at `fHz` relative to its peak at resonance, R/|Z|, from 0 to 1. */
export function rlcGain(fHz: number, rOhm: number, lMh: number, cUf: number): number {
  const f0 = rlcResonanceHz(lMh, cUf);
  const detune = rlcQ(rOhm, lMh, cUf) * (fHz / f0 - f0 / fHz);
  return 1 / Math.sqrt(1 + detune * detune);
}

/** Waves of the Fourier widget: 0 square, 1 sawtooth, 2 triangle. */
export type Wave = 0 | 1 | 2;

/**
 * The first `harmonics` non-zero terms of a unit-amplitude wave's Fourier series (period 2π) at `t`.
 * Square: (4/π)Σ sin((2k−1)t)/(2k−1). Sawtooth: (2/π)Σ (−1)^(k+1) sin(kt)/k.
 * Triangle: (8/π²)Σ (−1)^(k−1) sin((2k−1)t)/(2k−1)².
 */
export function fourierPartial(wave: Wave, harmonics: number, t: number): number {
  let s = 0;
  for (let k = 1; k <= harmonics; k++) {
    const sign = k % 2 === 1 ? 1 : -1;
    if (wave === 0) s += Math.sin((2 * k - 1) * t) / (2 * k - 1);
    else if (wave === 1) s += (sign * Math.sin(k * t)) / k;
    else s += (sign * Math.sin((2 * k - 1) * t)) / (2 * k - 1) ** 2;
  }
  if (wave === 0) return (4 / Math.PI) * s;
  if (wave === 1) return (2 / Math.PI) * s;
  return (8 / (Math.PI * Math.PI)) * s;
}

/** The wave a Fourier series converges to: square sign(sin t), sawtooth t/π on (−π, π), triangle (2/π)·asin(sin t). */
export function fourierTarget(wave: Wave, t: number): number {
  if (wave === 0) return Math.sign(Math.sin(t));
  if (wave === 1) {
    const u = t - 2 * Math.PI * Math.floor((t + Math.PI) / (2 * Math.PI)); // into [−π, π)
    return u / Math.PI;
  }
  return (2 / Math.PI) * Math.asin(Math.max(-1, Math.min(1, Math.sin(t))));
}

function logFactorial(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

/** P(K = k) for K ~ Binomial(n, p). */
export function binomialPmf(n: number, p: number, k: number): number {
  if (!Number.isInteger(k) || k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logC = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** Density of the normal distribution N(mean, sd²) at x. */
export function normalPdf(x: number, mean: number, sd: number): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

/** P(K = k) for K ~ Poisson(λ). */
export function poissonPmf(lambda: number, k: number): number {
  if (!Number.isInteger(k) || k < 0) return 0;
  return Math.exp(k * Math.log(lambda) - lambda - logFactorial(k));
}

/** ψₙ(x) = √(2/L)·sin(nπx/L) inside a box of width L (nm), 0 outside. In nm^(−1/2). */
export function boxWavefunction(n: number, widthNm: number, xNm: number): number {
  if (xNm < 0 || xNm > widthNm) return 0;
  return Math.sqrt(2 / widthNm) * Math.sin((n * Math.PI * xNm) / widthNm);
}

const PLANCK = 6.62607015e-34; // J·s
const ELECTRON_MASS = 9.1093837015e-31; // kg
const ELECTRON_VOLT = 1.602176634e-19; // J

/** Energy of level n for an electron in a box of width L (nm), n²h²/(8mL²), in eV. */
export function boxEnergyEv(n: number, widthNm: number): number {
  const l = widthNm * NM;
  return (n * n * PLANCK * PLANCK) / (8 * ELECTRON_MASS * l * l) / ELECTRON_VOLT;
}

/** The frequency a sine of `signalHz` appears to have after sampling at `sampleHz`, folded into [0, fs/2]. */
export function aliasHz(signalHz: number, sampleHz: number): number {
  const folded = ((signalHz % sampleHz) + sampleHz) % sampleHz;
  return folded > sampleHz / 2 ? sampleHz - folded : folded;
}

/** (rect_a * rect_b)(t) for unit-height rectangles of widths a and b centred at 0: the length of their overlap. */
export function rectConvolution(widthA: number, widthB: number, t: number): number {
  const lo = Math.max(-widthA / 2, t - widthB / 2);
  const hi = Math.min(widthA / 2, t + widthB / 2);
  return Math.max(0, hi - lo);
}

/** (re + i·im)^power. Whole powers multiply out exactly; others go through polar form. */
export function complexPower(re: number, im: number, power: number): { re: number; im: number } {
  if (Number.isInteger(power) && power >= 0) {
    let a = 1;
    let b = 0;
    for (let i = 0; i < power; i++) [a, b] = [a * re - b * im, a * im + b * re];
    return { re: a, im: b };
  }
  const r = Math.hypot(re, im) ** power;
  const theta = Math.atan2(im, re) * power;
  return { re: r * Math.cos(theta), im: r * Math.sin(theta) };
}
