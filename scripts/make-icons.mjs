// One-off: draws the app icon (a yellow lightning bolt on the dark background) and writes the PNGs
// and favicon. No dependencies: the shapes are rasterised here with 4x4 supersampling and encoded
// with node:zlib. Run `node scripts/make-icons.mjs`; the output is committed.
import { mkdirSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";

const BG = [0x0b, 0x0f, 0x1a];
const FG = [0xff, 0xd6, 0x0a];
// The bolt in a 100x100 box.
const BOLT = [[58, 4], [18, 56], [44, 56], [34, 96], [82, 40], [56, 40], [68, 4]];

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** In the rounded square of side `size` with corner radius `r`? */
function inRoundedSquare(x, y, size, r) {
  const cx = Math.min(Math.max(x, r), size - r);
  const cy = Math.min(Math.max(y, r), size - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/** RGBA pixels. `radius` 0 = full bleed; `boltScale` = bolt height as a fraction of the icon. */
function render(size, { radius, boltScale }) {
  const px = Buffer.alloc(size * size * 4);
  const bolt = BOLT.map(([x, y]) => [size / 2 + ((x - 50) / 100) * boltScale * size, size / 2 + ((y - 50) / 100) * boltScale * size]);
  const N = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let bg = 0, fg = 0;
      for (let sy = 0; sy < N; sy++) {
        for (let sx = 0; sx < N; sx++) {
          const fx = x + (sx + 0.5) / N, fy = y + (sy + 0.5) / N;
          if (radius === 0 || inRoundedSquare(fx, fy, size, radius)) {
            bg++;
            if (inPolygon(fx, fy, bolt)) fg++;
          }
        }
      }
      const total = N * N;
      const o = (y * size + x) * 4;
      const a = bg / total;
      if (bg > 0) {
        const t = fg / bg;
        for (let c = 0; c < 3; c++) px[o + c] = Math.round(BG[c] * (1 - t) + FG[c] * t);
      }
      px[o + 3] = Math.round(a * 255);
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
out("public/icons/icon-192.png", 192, { radius: 192 * 0.22, boltScale: 0.64 });
out("public/icons/icon-512.png", 512, { radius: 512 * 0.22, boltScale: 0.64 });
// Maskable: full bleed, the bolt inside the central 60% (the safe zone is a circle of 40% radius).
out("public/icons/icon-maskable-512.png", 512, { radius: 0, boltScale: 0.5 });
// iOS applies its own rounding, so the touch icon is full bleed.
out("public/icons/apple-touch-icon.png", 180, { radius: 0, boltScale: 0.66 });

// favicon.ico: one 48x48 PNG-in-ICO entry.
const fav = png(48, render(48, { radius: 48 * 0.22, boltScale: 0.7 }));
const head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); // type: icon
head.writeUInt16LE(1, 4); // one image
head[6] = 48; head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
head.writeUInt32LE(fav.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync("src/app/favicon.ico", Buffer.concat([head, fav]));
console.log("icons written");
