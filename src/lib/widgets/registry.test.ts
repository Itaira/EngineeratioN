import { describe, expect, it } from "vitest";
import { WIDGETS, WIDGET_IDS, clampParams } from "./registry";

describe("widget registry", () => {
  it("has an entry for every id, with defaults inside their ranges", () => {
    expect(WIDGET_IDS).toHaveLength(8);
    for (const id of WIDGET_IDS) {
      const w = WIDGETS[id];
      expect(w.title).not.toBe("");
      expect(w.description).not.toBe("");
      expect(Object.keys(w.params).length).toBeGreaterThan(0);
      for (const [name, spec] of Object.entries(w.params)) {
        expect(spec.min, `${id}.${name}`).toBeLessThan(spec.max);
        expect(spec.default, `${id}.${name}`).toBeGreaterThanOrEqual(spec.min);
        expect(spec.default, `${id}.${name}`).toBeLessThanOrEqual(spec.max);
        expect(spec.step, `${id}.${name}`).toBeGreaterThan(0);
      }
    }
  });

  it("clamps to range, ignores unknown names, and fills defaults", () => {
    expect(
      clampParams("rc-filter", [
        { name: "r_ohm", value: 9e9 },
        { name: "bogus", value: 1 },
      ]),
    ).toEqual({ r_ohm: 100000, c_uf: 1 });
  });

  it("clamps below the minimum", () => {
    expect(clampParams("complex-plane", [{ name: "re", value: -50 }])).toEqual({
      re: -3,
      im: 1,
      power: 2,
    });
  });

  it("returns all defaults for no params", () => {
    expect(clampParams("fourier-series", [])).toEqual({ wave: 0, harmonics: 5 });
  });

  it("falls back to the default for a non-finite value", () => {
    expect(clampParams("fourier-series", [{ name: "harmonics", value: NaN }])).toEqual({
      wave: 0,
      harmonics: 5,
    });
  });
});
