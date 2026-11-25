import { all, create } from "mathjs";

/*
 * A plot's `expr` comes from the model, so it runs in a restricted mathjs instance: the functions
 * that could change the instance or parse further strings are replaced with ones that throw.
 * `compile` keeps working because it was built before the overrides.
 */
const math = create(all);
const compile = math.compile;
const disabled = (name: string) => () => {
  throw new Error(`${name} is disabled in plot expressions`);
};
math.import(
  {
    import: disabled("import"),
    createUnit: disabled("createUnit"),
    evaluate: disabled("evaluate"),
    parse: disabled("parse"),
    simplify: disabled("simplify"),
    derivative: disabled("derivative"),
  },
  { override: true },
);

const MAX_BAD_SHARE = 0.1;

/**
 * Samples y = expr(x) at n evenly spaced points from xMin to xMax inclusive.
 * Non-finite or non-numeric samples are omitted; throws if the expression does not compile,
 * the range is unusable, or more than 10% of samples are bad.
 */
export function samplePlot(expr: string, xMin: number, xMax: number, n = 60): [number, number][] {
  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin >= xMax) {
    throw new Error(`plot range must be finite with xMin < xMax (got ${xMin} to ${xMax})`);
  }
  if (!Number.isInteger(n) || n < 2) throw new Error(`plot needs at least 2 samples (got ${n})`);

  const code = compile(expr);
  const points: [number, number][] = [];
  let firstError: string | null = null;
  for (let i = 0; i < n; i++) {
    const x = i === n - 1 ? xMax : xMin + ((xMax - xMin) * i) / (n - 1);
    try {
      const y: unknown = code.evaluate({ x });
      if (typeof y === "number" && Number.isFinite(y)) points.push([x, y]);
    } catch (e) {
      firstError ??= e instanceof Error ? e.message : String(e);
    }
  }

  const bad = n - points.length;
  if (bad > n * MAX_BAD_SHARE) {
    const why = firstError ? `: ${firstError}` : "";
    throw new Error(`plot of '${expr}' is not a finite number at ${bad} of ${n} samples${why}`);
  }
  return points;
}
