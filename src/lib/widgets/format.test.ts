import { describe, expect, it } from "vitest";
import { decimalsOf, fixed, si, sig, subscript, superscript } from "./format";

describe("widget number formatting", () => {
  it("rounds to significant figures and drops trailing zeros", () => {
    expect(sig(159.155)).toBe("159");
    expect(sig(1.504)).toBe("1.5");
    expect(sig(0.015915)).toBe("0.0159");
    expect(sig(-2.5)).toBe("−2.5");
    expect(sig(0)).toBe("0");
  });

  it("prefixes SI units and rolls over at the boundary", () => {
    expect(si(159.155, "Hz")).toBe("159 Hz");
    expect(si(1591.55, "Hz")).toBe("1.59 kHz");
    expect(si(999.7, "Hz")).toBe("1 kHz");
    expect(si(0.001, "s")).toBe("1 ms");
    expect(si(1e-6, "s")).toBe("1 µs");
    expect(si(100000, "Ω")).toBe("100 kΩ");
    expect(si(0.0159, "Hz")).toBe("15.9 mHz");
  });

  it("formats to a step's decimals without -0", () => {
    expect(decimalsOf(0.01)).toBe(2);
    expect(decimalsOf(1)).toBe(0);
    expect(fixed(0.5, 2)).toBe("0.5");
    expect(fixed(-0.0001, 2)).toBe("0");
    expect(fixed(-1.25, 2)).toBe("−1.25");
  });

  it("writes super- and subscripts", () => {
    expect(superscript(2)).toBe("²");
    expect(subscript(12)).toBe("₁₂");
  });
});
