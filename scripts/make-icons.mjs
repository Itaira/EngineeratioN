// One-off: draws the app icon and writes the PNGs and favicon. The mark is Keynote's own object: the
// gold summed-sine filament (a square wave's first three odd harmonics) glowing on true black, as
// Today opens with. No dependencies: each pixel's distance to the curve gives the core, the stroke and
// the glow analytically (anti-aliased without supersampling), and PNG is encoded with node:zlib.
// Run `node scripts/make-icons.mjs`; the output is committed.
import { mkdirSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";

const GOLD = [0xff, 0xd6, 0x0a];
const HOT = [0xff, 0xf4, 0xc2];

/** The filament: x and y in a unit box (0..1), a 3-term partial sum of a square wave over 1.5 periods, symmetric: trough, crest, trough. */
function curve(terms, samples = 360) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const t = -Math.PI + u * Math.PI * 3;
    let y = 0;
    for (let k = 0; k < terms; k++) y += Math.sin((2 * k + 1) * t) / (2 * k + 1);
    pts.push([u, 0.5 - (y * 4) / Math.PI * 0.2]);
  }
  return pts;
}

/** Squared distance from p to segment ab. */
function dist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  const x = ax + t * dx - px, y = ay + t * dy - py;
  return x * x + y * y;
}

function inRoundedSquare(x, y, size, r) {
  const cx = Math.min(Math.max(x, r), size - r);
  const cy = Math.min(Math.max(y, r), size - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * RGBA pixels. `radius` 0 = full bleed; `span` = the filament's width as a fraction of the icon;
 * `stroke` = its line width as a fraction; `terms` = harmonics (fewer at favicon size, so it reads).
 */
function render(size, { radius, span, stroke, terms }) {
  const px = Buffer.alloc(size * size * 4);
  const left = (1 - span) / 2;
  const pts = curve(terms).map(([u, v]) => [(left + u * span) * size, (0.5 + (v - 0.5) * span) * size]);
  const w = (stroke * size) / 2; // half the line width, px
  const glow = size * 0.035;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const o = (y * size + x) * 4;
      const fx = x + 0.5, fy = y + 0.5;
      // Coverage of the rounded square, 2x2 supersampled at the edge only.
      let cover = 1;
      if (radius > 0) {
        let n = 0;
        for (const sx of [0.25, 0.75]) for (const sy of [0.25, 0.75]) if (inRoundedSquare(x + sx, y + sy, size, radius)) n++;
        cover = n / 4;
      }
      if (cover === 0) continue;
      // Nearest distance (for the stroke and core), and the line blurred by a Gaussian (for the glow):
      // summing every nearby segment's share gives a smooth halo with no creases where arms meet.
      let d2 = Infinity;
      let blur = 0;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        if (Math.abs(ax - fx) > w + glow * 4 && Math.abs(bx - fx) > w + glow * 4) continue;
        const e2 = dist2(fx, fy, ax, ay, bx, by);
        d2 = Math.min(d2, e2);
        blur += Math.hypot(bx - ax, by - ay) * Math.exp(-e2 / (2 * glow * glow));
      }
      const d = Math.sqrt(d2);
      const halo = Math.min(0.75, (0.6 * blur) / (glow * Math.sqrt(2 * Math.PI)));
      const line = clamp01(w + 0.5 - d); // the gold stroke
      const core = clamp01(w * 0.45 + 0.5 - d); // the white-hot core
      let r = 0, g = 0, b = 0;
      for (let c = 0; c < 3; c++) {
        const lit = GOLD[c] * Math.max(line, halo);
        const v = lit * (1 - core) + HOT[c] * core;
        if (c === 0) r = v;
        else if (c === 1) g = v;
        else b = v;
      }
      px[o] = Math.round(Math.min(255, r));
      px[o + 1] = Math.round(Math.min(255, g));
      px[o + 2] = Math.round(Math.min(255, b));
      px[o + 3] = Math.round(cover * 255);
    }
  }
  return px;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, pixels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) pixels.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

mkdirSync("public/icons", { recursive: true });
const out = (file, size, opts) => writeFileSync(file, png(size, render(size, opts)));
out("public/icons/icon-192.png", 192, { radius: 192 * 0.22, span: 0.74, stroke: 0.032, terms: 3 });
out("public/icons/icon-512.png", 512, { radius: 512 * 0.22, span: 0.74, stroke: 0.028, terms: 3 });
// Maskable: full bleed, the filament inside the central safe zone (a circle of 40% radius).
out("public/icons/icon-maskable-512.png", 512, { radius: 0, span: 0.62, stroke: 0.026, terms: 3 });
// iOS applies its own rounding, so the touch icon is full bleed.
out("public/icons/apple-touch-icon.png", 180, { radius: 0, span: 0.74, stroke: 0.034, terms: 3 });

// favicon.ico: one 48x48 PNG-in-ICO entry.
const fav = png(48, render(48, { radius: 48 * 0.22, span: 0.8, stroke: 0.075, terms: 2 }));
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); // type: icon
head.writeUInt16LE(1, 4); // one image
head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
head.writeUInt32LE(fav.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync("src/app/favicon.ico", Buffer.concat([head, fav]));
console.log("icons written");
