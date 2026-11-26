import { all, create } from "mathjs";

/*
 * A plot's `expr` comes from the model, so it runs in a restricted mathjs instance: the functions
 * that could change the instance or parse further strings, and those that build large objects or
 * run unbounded work (a `zeros(20000, 20000)` exhausts memory, which no try/catch can stop), are
 * replaced with ones that throw. `compile` keeps working because it was built before the overrides.
 */
const math = create(all);
const compile = math.compile;
const DISABLED = [
  // Change the instance or parse further strings.
  "import",
  "createUnit",
  "evaluate",
  "parse",
  "simplify",
  "derivative",
  // Build large objects or run unbounded work.
  "zeros",
  "ones",
  "identity",
  "range",
  "matrix",
  "sparse",
  "random",
  "randomInt",
  "pickRandom",
  "combinations",
  "permutations",
  "bignumber",
  "fraction",
  "kron",
  "ctranspose",
  "transpose",
  "inv",
  "det",
  "concat",
  "resize",
  "diag",
  // Build matrices or arrays from sizes or other arrays.
  "matrixFromFunction",
  "matrixFromRows",
  "matrixFromColumns",
  "reshape",
  "rotationMatrix",
  "setCartesian",
  "setPowerset",
] as const;
// factorial and gamma stay on: on plain numbers they are a closed-form approximation (cheap, and
// Infinity past 171), natural for probability plots. bignumber, which would make them slow, is off.
const disabled = (name: string) => () => {
  throw new Error(`${name} is disabled in plot expressions`);
};
math.import(Object.fromEntries(DISABLED.map((name) => [name, disabled(name)])), { override: true });

const MAX_EXPR_LENGTH = 200;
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
  if (expr.length > MAX_EXPR_LENGTH) {
    throw new Error(`plot expression is longer than ${MAX_EXPR_LENGTH} characters (${expr.length})`);
  }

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
