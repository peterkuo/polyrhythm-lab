// Generates Polyrhythm Lab 3:2 concentric disc app icons with 4x4 supersampling.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

const BG = [0x2d, 0x5a, 0x4c];       // Forest slate
const CREAM = [0xf5, 0xf3, 0xec];    // Warm paper (Track A)
const RING_DIM = [0x70, 0x97, 0x89]; // Soft ring line
const TERRA = [0xe0, 0x82, 0x62];    // Warm terracotta (Track B)
const GOLD = [0xeb, 0xc3, 0x68];     // Coincident beat 1 accent

const outerPts = [0, 1, 2].map(i => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
  return [Math.cos(a) * 0.34, Math.sin(a) * 0.34];
});
const innerPts = [0, 1].map(i => {
  const a = -Math.PI / 2 + i * Math.PI;
  return [Math.cos(a) * 0.21, Math.sin(a) * 0.21];
});

function sample(u, v) {
  const r = Math.hypot(u, v);
  // Subtle rounded inner disc backdrop
  let col = BG;
  if (r < 0.43) col = [0x25, 0x4c, 0x40];

  // Outer & inner concentric rings
  const ringA = Math.abs(r - 0.34);
  const ringB = Math.abs(r - 0.21);
  if (ringA < 0.015 || ringB < 0.012) col = RING_DIM;

  // Inscribed triangle for Track A (3)
  for (let i = 0; i < 3; i++) {
    const p1 = outerPts[i];
    const p2 = outerPts[(i + 1) % 3];
    if (distToSegment(u, v, p1[0], p1[1], p2[0], p2[1]) < 0.0085) col = RING_DIM;
  }

  // Vertical chord for Track B (2)
  if (distToSegment(u, v, innerPts[0][0], innerPts[0][1], innerPts[1][0], innerPts[1][1]) < 0.009) {
    col = [0xa8, 0x70, 0x5c];
  }

  // Center pivot
  if (r < 0.032) col = CREAM;

  // Track B dots (inner)
  for (let i = 0; i < innerPts.length; i++) {
    const d = Math.hypot(u - innerPts[i][0], v - innerPts[i][1]);
    if (d < (i === 0 ? 0.062 : 0.05)) col = TERRA;
  }

  // Track A dots (outer)
  for (let i = 0; i < outerPts.length; i++) {
    const d = Math.hypot(u - outerPts[i][0], v - outerPts[i][1]);
    if (i === 0) {
      if (d < 0.072) col = GOLD;
      if (d < 0.036) col = CREAM;
    } else if (d < 0.058) {
      col = CREAM;
    }
  }

  return col;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const ss = n >= 512 ? 2 : 3;
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < ss; sy++) {
        const v = (y + (sy + 0.5) / ss) / n - 0.5;
        for (let sx = 0; sx < ss; sx++) {
          const u = (x + (sx + 0.5) / ss) / n - 0.5;
          const c = sample(u, v);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const denom = ss * ss;
      const off = row + 1 + x * 3;
      data[off] = Math.round(r / denom);
      data[off + 1] = Math.round(g / denom);
      data[off + 2] = Math.round(b / denom);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated Polyrhythm Lab icons (180, 192, 512).');
