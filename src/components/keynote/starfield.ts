/**
 * The Map's sky: the whole degree as a field of constellations, one per course. Pure geometry, seeded
 * by the course and topic ids, so the sky is the same on every visit and on the server and client.
 *
 * Courses sit on a sunflower spiral (golden angle) in the order they arrive, so the first group, this
 * semester, is the bright heart of the sky and the rest of the degree spreads out around it. Each
 * course's topics follow a short random walk from its centre, in teaching order: a constellation.
 */

export type SkyStar = { id: string; x: number; y: number; /** 0.4–1: how bright an unlit star still looks. */ glint: number };
export type SkyConstellation = { key: string; stars: SkyStar[] };

export const SKY_W = 1000;
export const SKY_H = 1000;

/** A small, stable 32-bit hash (FNV-1a). */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A seeded generator in [0, 1) (mulberry32). */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const MARGIN = 46;

/** Lays out each course (in order) as a constellation of its topics. */
export function skyLayout(courses: { id: string; topics: { id: string }[] }[]): SkyConstellation[] {
  const n = Math.max(1, courses.length);
  const reach = SKY_W / 2 - MARGIN - 40;
  return courses.map((course, i) => {
    const rnd = random(hash(course.id));
    // Sunflower spiral, nudged a little so it does not look machined.
    const r = reach * Math.sqrt((i + 0.6) / n);
    const a = i * GOLDEN + (rnd() - 0.5) * 0.35;
    const cx = SKY_W / 2 + r * Math.cos(a);
    const cy = SKY_H / 2 + r * Math.sin(a) * 0.94;
    let angle = rnd() * Math.PI * 2;
    let x = cx + (rnd() - 0.5) * 20;
    let y = cy + (rnd() - 0.5) * 20;
    const stars = course.topics.map((t, k) => {
      if (k > 0) {
        angle += (rnd() - 0.5) * 2.1;
        const step = 13 + rnd() * 11;
        x += Math.cos(angle) * step;
        y += Math.sin(angle) * step;
        // Stay near home: a walk that strays too far turns back toward the centre.
        const dx = cx - x;
        const dy = cy - y;
        if (Math.hypot(dx, dy) > 46) angle = Math.atan2(dy, dx) + (rnd() - 0.5) * 0.8;
      }
      const sx = Math.min(SKY_W - MARGIN, Math.max(MARGIN, x));
      const sy = Math.min(SKY_H - MARGIN, Math.max(MARGIN, y));
      return { id: t.id, x: Math.round(sx * 10) / 10, y: Math.round(sy * 10) / 10, glint: 0.4 + random(hash(t.id))() * 0.6 };
    });
    return { key: course.id, stars };
  });
}

export type ConstellationStar = {
  /** The 44px tap cell the star sits in. */
  row: number;
  col: number;
  /** How far the star sits from the cell's centre: `fx` as a share of the cell's width, `dy` in px. */
  fx: number;
  dy: number;
};
export type ConstellationShape = { rows: number; columns: number; stars: ConstellationStar[] };

/** The furthest a star sits from its cell's centre: a fifth of the cell across, 9px up or down. */
export const NUDGE_X = 0.2;
export const NUDGE_Y = 9;

const NEIGHBOURS: [number, number][] = [
  [0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1],
];

/**
 * One course's constellation on the Map: its topics, in teaching order, as a path through a grid of
 * 44px tap cells (`columns` wide), each star a step from the one before it (across, up, down or
 * diagonally) and never on a cell twice, and no two diagonal links crossing. The path is a seeded
 * random walk, so every course has its own shape and it is the same on every visit, server and
 * client. Empty rows are trimmed. Decorative: the order is the teaching order, nothing more.
 */
export function constellationShape(courseId: string, count: number, columns: number): ConstellationShape {
  const n = Math.max(0, Math.floor(count));
  const cols = Math.max(1, Math.floor(columns));
  if (n === 0) return { rows: 0, columns: cols, stars: [] };
  const rows = Math.max(2, Math.ceil(n / cols) + 1);
  const rnd = random(hash(`constellation:${courseId}`));
  const key = (r: number, c: number) => r * cols + c;

  // Depth-first random walk with backtracking. Bounded: a walk that cannot finish falls back to rows.
  let path: [number, number][] | null = null;
  for (let attempt = 0; attempt < 12 && !path; attempt++) {
    const start: [number, number] = [Math.floor(rnd() * rows), Math.floor(rnd() * cols)];
    const used = new Set([key(...start)]);
    const edges = new Set<string>();
    const trail: [number, number][] = [start];
    let budget = 4000;
    const walk = (): boolean => {
      if (trail.length === n) return true;
      if (--budget <= 0) return false;
      const [r, c] = trail[trail.length - 1];
      const prev = trail.length > 1 ? trail[trail.length - 2] : null;
      const options = NEIGHBOURS.map(([dr, dc]) => {
        // Prefer keeping roughly the same heading, so shapes read as lines and bends rather than knots.
        const turn = prev ? Math.abs(dr - (r - prev[0])) + Math.abs(dc - (c - prev[1])) : 0;
        return { dr, dc, score: rnd() + turn * 0.18 };
      }).sort((a, b) => a.score - b.score);
      for (const { dr, dc } of options) {
        const [nr, nc] = [r + dr, c + dc];
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || used.has(key(nr, nc))) continue;
        // A diagonal link may not cross the other diagonal of the same square.
        if (dr !== 0 && dc !== 0) {
          const a = key(r, nc);
          const b = key(nr, c);
          if (edges.has(`${Math.min(a, b)}-${Math.max(a, b)}`)) continue;
        }
        const e = [key(r, c), key(nr, nc)].sort((x, y) => x - y).join("-");
        used.add(key(nr, nc));
        edges.add(e);
        trail.push([nr, nc]);
        if (walk()) return true;
        trail.pop();
        edges.delete(e);
        used.delete(key(nr, nc));
      }
      return false;
    };
    if (walk()) path = trail;
  }
  if (!path) {
    path = Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols);
      const p = i % cols;
      return [r, r % 2 === 0 ? p : cols - 1 - p] as [number, number];
    });
  }

  const top = Math.min(...path.map(([r]) => r));
  const bottom = Math.max(...path.map(([r]) => r));
  const nudge = random(hash(`nudge:${courseId}`));
  return {
    rows: bottom - top + 1,
    columns: cols,
    stars: path.map(([r, c]) => ({
      row: r - top,
      col: c,
      fx: Math.round((nudge() - 0.5) * 2 * NUDGE_X * 100) / 100,
      dy: Math.round((nudge() - 0.5) * 2 * NUDGE_Y),
    })),
  };
}
