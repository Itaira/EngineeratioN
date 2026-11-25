export const WIDGET_IDS = [
  "fourier-series",
  "complex-plane",
  "distribution",
  "particle-in-box",
  "rc-filter",
  "rlc-resonance",
  "convolution",
  "sampling-aliasing",
] as const;

export type WidgetId = (typeof WIDGET_IDS)[number];

export type ParamSpec = {
  label: string;
  min: number;
  max: number;
  default: number;
  step: number;
  unit: string;
};

export type WidgetSpec = {
  title: string;
  description: string;
  params: Record<string, ParamSpec>;
};

const p = (
  label: string,
  min: number,
  max: number,
  def: number,
  step: number,
  unit = "",
): ParamSpec => ({ label, min, max, default: def, step, unit });

export const WIDGETS: Record<WidgetId, WidgetSpec> = {
  "fourier-series": {
    title: "Fourier series",
    description: "Build a square, sawtooth or triangle wave by adding sine harmonics one at a time.",
    params: {
      wave: p("Wave (0 square, 1 sawtooth, 2 triangle)", 0, 2, 0, 1),
      harmonics: p("Harmonics", 1, 50, 5, 1),
    },
  },
  "complex-plane": {
    title: "Complex plane",
    description: "Plot a complex number and its powers to see multiplication as rotation and scaling.",
    params: {
      re: p("Real part", -3, 3, 1, 0.1),
      im: p("Imaginary part", -3, 3, 1, 0.1),
      power: p("Power", 1, 6, 2, 1),
    },
  },
  distribution: {
    title: "Distributions",
    description: "Compare binomial, normal and Poisson distributions and watch how their shape responds.",
    params: {
      kind: p("Kind (0 binomial, 1 normal, 2 Poisson)", 0, 2, 0, 1),
      n: p("Trials n", 1, 100, 20, 1),
      p: p("Probability p", 0, 1, 0.5, 0.01),
      mean: p("Mean", -5, 5, 0, 0.1),
      sd: p("Standard deviation", 0.2, 5, 1, 0.1),
      lambda: p("Rate lambda", 0.1, 20, 4, 0.1),
    },
  },
  "particle-in-box": {
    title: "Particle in a box",
    description: "Standing-wave states of a quantum particle trapped between two walls.",
    params: {
      n: p("Energy level n", 1, 6, 1, 1),
      width_nm: p("Box width", 0.1, 5, 1, 0.1, "nm"),
    },
  },
  "rc-filter": {
    title: "RC low-pass filter",
    description: "Drag the resistor and capacitor and see the cutoff frequency move on the Bode plot.",
    params: {
      r_ohm: p("Resistance", 100, 100000, 1000, 100, "Ω"),
      c_uf: p("Capacitance", 0.01, 100, 1, 0.01, "µF"),
    },
  },
  "rlc-resonance": {
    title: "RLC resonance",
    description: "A series RLC circuit: tune it and watch the resonant peak sharpen as resistance falls.",
    params: {
      r_ohm: p("Resistance", 1, 1000, 50, 1, "Ω"),
      l_mh: p("Inductance", 0.1, 100, 10, 0.1, "mH"),
      c_uf: p("Capacitance", 0.01, 100, 1, 0.01, "µF"),
    },
  },
  convolution: {
    title: "Convolution",
    description: "Slide one pulse across another and see the overlap area trace out the output.",
    params: {
      width_a: p("Pulse A width", 0.5, 3, 1, 0.1),
      width_b: p("Pulse B width", 0.5, 3, 1, 0.1),
    },
  },
  "sampling-aliasing": {
    title: "Sampling and aliasing",
    description: "Sample a sine wave and see it masquerade as a slower one when sampled too slowly.",
    params: {
      signal_hz: p("Signal frequency", 1, 20, 3, 1, "Hz"),
      sample_hz: p("Sample rate", 1, 40, 8, 1, "Hz"),
    },
  },
};

/** Returns every parameter of the widget: defaults for missing ones, clamped to range, unknown names ignored. */
export function clampParams(
  id: WidgetId,
  params: { name: string; value: number }[],
): Record<string, number> {
  const specs = WIDGETS[id].params;
  const out: Record<string, number> = {};
  for (const [name, spec] of Object.entries(specs)) {
    const given = params.find((q) => q.name === name);
    const value = given && Number.isFinite(given.value) ? given.value : spec.default;
    out[name] = Math.min(spec.max, Math.max(spec.min, value));
  }
  return out;
}
