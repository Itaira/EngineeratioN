import { describe, expect, it } from "vitest";
import {
  aliasHz,
  binomialPmf,
  boxEnergyEv,
  boxWavefunction,
  complexPower,
  fourierPartial,
  fourierTarget,
  normalPdf,
  poissonPmf,
  rcCutoffHz,
  rcGainDb,
  rectConvolution,
  rlcGain,
  rlcQ,
  rlcResonanceHz,
} from "./math";

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Simpson's rule on 2000 intervals. */
function integrate(f: (x: number) => number, a: number, b: number): number {
  const n = 2000;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}

describe("widget math (the brief's values)", () => {
  it("pins every formula", () => {
    expect(rcCutoffHz(1000, 1)).toBeCloseTo(159.155, 2);
    expect(rcGainDb(rcCutoffHz(1000, 1), 1000, 1)).toBeCloseTo(-3.01, 1);
    expect(rlcResonanceHz(10, 1)).toBeCloseTo(1591.55, 1);
    expect(rlcQ(50, 10, 1)).toBeCloseTo(2, 5);
    expect(fourierPartial(0, 1, Math.PI / 2)).toBeCloseTo(4 / Math.PI, 5);
    expect(sum(range(0, 21).map((k) => binomialPmf(20, 0.5, k)))).toBeCloseTo(1, 9);
    expect(normalPdf(0, 0, 1)).toBeCloseTo(0.39894, 4);
    expect(boxEnergyEv(1, 1)).toBeCloseTo(0.376, 2);
    expect(integrate((x) => boxWavefunction(2, 1, x) ** 2, 0, 1)).toBeCloseTo(1, 3);
    expect(aliasHz(7, 8)).toBeCloseTo(1);
    expect(aliasHz(3, 8)).toBeCloseTo(3);
    expect(rectConvolution(1, 1, 0)).toBeCloseTo(1);
    expect(rectConvolution(1, 1, 1)).toBeCloseTo(0);
    expect(complexPower(0, 1, 2)).toEqual({ re: expect.closeTo(-1), im: expect.closeTo(0) });
  });
});

describe("widget math (further checks)", () => {
  it("rolls an RC low-pass off at 20 dB a decade and passes DC", () => {
    const fc = rcCutoffHz(1000, 1);
    expect(rcGainDb(0, 1000, 1)).toBeCloseTo(0, 9);
    expect(rcGainDb(100 * fc, 1000, 1) - rcGainDb(10 * fc, 1000, 1)).toBeCloseTo(-20, 0);
  });

  it("peaks the series RLC response at resonance with a -3 dB width of f0/Q", () => {
    const f0 = rlcResonanceHz(10, 1);
    const q = rlcQ(5, 10, 1); // Q = 20, a narrow peak
    expect(rlcGain(f0, 5, 10, 1)).toBeCloseTo(1, 9);
    // The half-power edges sit about f0/(2Q) either side of f0.
    expect(rlcGain(f0 * (1 + 1 / (2 * q)), 5, 10, 1)).toBeCloseTo(Math.SQRT1_2, 1);
    expect(rlcGain(f0 / 100, 5, 10, 1)).toBeLessThan(0.01);
  });

  it("brings the sawtooth and triangle partial sums close to the true wave at a mid-period point", () => {
    const t = Math.PI / 2;
    expect(fourierTarget(1, t)).toBeCloseTo(0.5, 9);
    expect(fourierTarget(2, t)).toBeCloseTo(1, 9);
    expect(Math.abs(fourierPartial(1, 2000, t) - 0.5)).toBeLessThan(1e-3);
    expect(Math.abs(fourierPartial(2, 50, t) - 1)).toBeLessThan(1e-2);
    // More harmonics get closer.
    expect(Math.abs(fourierPartial(1, 50, 1) - fourierTarget(1, 1))).toBeLessThan(Math.abs(fourierPartial(1, 5, 1) - fourierTarget(1, 1)));
    expect(Math.abs(fourierPartial(0, 49, 1) - 1)).toBeLessThan(0.05);
  });

  it("gives the true waves their period and shape", () => {
    expect(fourierTarget(0, 1)).toBe(1);
    expect(fourierTarget(0, -1)).toBe(-1);
    expect(fourierTarget(0, 1 + 2 * Math.PI)).toBe(1);
    expect(fourierTarget(1, -Math.PI / 2)).toBeCloseTo(-0.5, 9);
    expect(fourierTarget(2, 0)).toBeCloseTo(0, 9);
    expect(fourierTarget(2, -Math.PI / 2)).toBeCloseTo(-1, 9);
  });

  it("sums the Poisson pmf to 1 and handles certain binomials", () => {
    expect(sum(range(0, 80).map((k) => poissonPmf(20, k)))).toBeCloseTo(1, 9);
    expect(poissonPmf(4, 0)).toBeCloseTo(Math.exp(-4), 12);
    expect(binomialPmf(10, 0, 0)).toBe(1);
    expect(binomialPmf(10, 1, 10)).toBe(1);
    expect(binomialPmf(10, 1, 9)).toBe(0);
    expect(binomialPmf(100, 0.3, 30)).toBeCloseTo(0.0868, 3);
  });

  it("integrates the normal pdf to 1", () => {
    expect(integrate((x) => normalPdf(x, 2, 0.5), -3, 7)).toBeCloseTo(1, 6);
  });

  it("keeps the box wavefunction inside the box and scales the energy as n²/L²", () => {
    expect(boxWavefunction(1, 1, -0.1)).toBe(0);
    expect(boxWavefunction(1, 1, 1.1)).toBe(0);
    expect(boxWavefunction(1, 2, 1)).toBeCloseTo(1, 9); // √(2/2)·sin(π/2)
    expect(boxEnergyEv(3, 1) / boxEnergyEv(1, 1)).toBeCloseTo(9, 9);
    expect(boxEnergyEv(1, 2) / boxEnergyEv(1, 1)).toBeCloseTo(0.25, 9);
  });

  it("folds aliases into [0, fs/2]", () => {
    expect(aliasHz(9, 8)).toBeCloseTo(1);
    expect(aliasHz(4, 8)).toBeCloseTo(4);
    expect(aliasHz(16, 8)).toBeCloseTo(0);
    expect(aliasHz(19, 8)).toBeCloseTo(3);
  });

  it("peaks the rectangle convolution at min(a, b) and zeroes it outside (a + b)/2", () => {
    expect(rectConvolution(1, 3, 0)).toBeCloseTo(1);
    expect(rectConvolution(2.5, 0.5, 0.7)).toBeCloseTo(0.5);
    expect(rectConvolution(2, 1, 1.25)).toBeCloseTo(0.25);
    expect(rectConvolution(2, 1, -1.5)).toBeCloseTo(0);
    expect(rectConvolution(2, 1, 3)).toBe(0);
  });

  it("raises complex numbers to a power as rotation and scaling", () => {
    expect(complexPower(1, 1, 2)).toEqual({ re: expect.closeTo(0), im: expect.closeTo(2) });
    expect(complexPower(2, -3, 1)).toEqual({ re: expect.closeTo(2), im: expect.closeTo(-3) });
    const w = complexPower(0.6, 0.8, 5);
    expect(Math.hypot(w.re, w.im)).toBeCloseTo(1, 9);
    expect(Math.atan2(w.im, w.re)).toBeCloseTo(Math.atan2(Math.sin(5 * Math.atan2(0.8, 0.6)), Math.cos(5 * Math.atan2(0.8, 0.6))), 9);
  });
});
