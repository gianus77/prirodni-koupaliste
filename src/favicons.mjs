// Vygeneruje favicony (PNG + ICO) z jednoduché vektorové kresby loga bez externích knihoven.
// Spuštění: node src/favicons.mjs  → assets/favicon/*
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets/favicon');
fs.mkdirSync(OUT, { recursive: true });

// Logo v souřadnicích 0–32 (stejné jako favicon.svg)
const TEAL = [0x0f, 0x4f, 0x4c], AQUA = [0x7f, 0xe0, 0xd2], SUN = [0xff, 0xc8, 0x61];
const cubic = (p0, p1, p2, p3, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
});
const wave = [...cubic([6, 19], [9, 21.5], [12, 21.5], [16, 19]), ...cubic([16, 19], [20, 16.5], [23, 16.5], [26, 19])];
const distSeg = (x, y, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
};
const inRound = (x, y, r) => {
  if (x < 0 || y < 0 || x > 32 || y > 32) return false;
  const cx = Math.min(Math.max(x, r), 32 - r), cy = Math.min(Math.max(y, r), 32 - r);
  return Math.hypot(x - cx, y - cy) <= r;
};
function sample(x, y, rx) {
  if (Math.hypot(x - 16, y - 11) <= 4) return [...SUN, 255];
  for (let i = 1; i < wave.length; i++) if (distSeg(x, y, wave[i - 1], wave[i]) <= 1.5) return [...AQUA, 255];
  return inRound(x, y, rx) ? [...TEAL, 255] : [0, 0, 0, 0];
}
function render(size, rx) {
  const S = 4, px = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) for (let pxi = 0; pxi < size; pxi++) {
    const acc = [0, 0, 0, 0];
    for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
      const c = sample(((pxi + (sx + 0.5) / S) / size) * 32, ((py + (sy + 0.5) / S) / size) * 32, rx);
      acc[0] += c[0] * c[3]; acc[1] += c[1] * c[3]; acc[2] += c[2] * c[3]; acc[3] += c[3];
    }
    const o = (py * size + pxi) * 4, a = acc[3];
    px[o] = a ? Math.round(acc[0] / a) : 0; px[o + 1] = a ? Math.round(acc[1] / a) : 0; px[o + 2] = a ? Math.round(acc[2] / a) : 0; px[o + 3] = Math.round(a / (S * S));
  }
  return png(size, px);
}
// PNG kodér (RGBA, bez filtru)
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
function png(size, rgba) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// ICO s PNG obrázky (16, 32, 48)
function ico(images) {
  const head = Buffer.alloc(6 + images.length * 16); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let off = head.length;
  images.forEach(([size, data], i) => {
    const e = 6 + i * 16; head[e] = size; head[e + 1] = size; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8); head.writeUInt32LE(off, e + 12); off += data.length;
  });
  return Buffer.concat([head, ...images.map(([, d]) => d)]);
}

const sizes = { 16: render(16, 9), 32: render(32, 9), 48: render(48, 9) };
fs.writeFileSync(path.join(OUT, 'favicon.ico'), ico([[16, sizes[16]], [32, sizes[32]], [48, sizes[48]]]));
fs.writeFileSync(path.join(OUT, 'favicon-48.png'), sizes[48]);
fs.writeFileSync(path.join(OUT, 'favicon-96.png'), render(96, 9));
fs.writeFileSync(path.join(OUT, 'favicon-192.png'), render(192, 9));
fs.writeFileSync(path.join(OUT, 'favicon-512.png'), render(512, 9));
fs.writeFileSync(path.join(OUT, 'apple-touch-icon.png'), render(180, 0)); // iOS si rohy zaobluje sám
fs.writeFileSync(path.join(OUT, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#0f4f4c"/><path d="M6 19c3 2.5 6 2.5 10 0s7-2.5 10 0" stroke="#7fe0d2" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="16" cy="11" r="4" fill="#ffc861"/></svg>\n');
console.log('Favicony hotové v assets/favicon');
