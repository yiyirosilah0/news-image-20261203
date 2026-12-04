// World news in one image: Thursday 3 December 2026.
//
// A self-contained Node program (standard library only). It draws a 1024x1024
// newspaper front page with a 5x7 bitmap font written out below, encodes it
// as a PNG with node:zlib, and writes it to entry.png in the output directory
// (MAKEFUN_OUTPUT_DIR, or /output by default).
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output is deterministic: the picture is pure computation from the text
// in this file, so two runs write byte-identical files.
//
// The day's stories (reported 3 December 2026):
//   1. An oil tanker exploded and caught fire after hitting a sea mine while
//      leaving the Strait of Hormuz (Reuters).
//   2. A Russian strike hit a shopping centre in Kyiv, killing at least four;
//      the German embassy was damaged, 25 killed across Ukraine.
//   3. Bitcoin crashed to a two-year low after US warnings that AI advances
//      could break the encryption underpinning cryptocurrencies.
//   4. Prime minister-elect Gadi Eisenkot moved closer to unseating Benjamin
//      Netanyahu as allied lawmakers broke ranks over a coalition.
//   5. The World Meteorological Organization warned the strongest El Nino on
//      record is expected to continue into 2027.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette (r, g, b) ----
const PAPER = [245, 240, 230];
const INK = [26, 26, 26];
const NAVY = [20, 33, 61];
const RED = [193, 39, 45];
const CREAM = [245, 240, 230];
const GOLD = [232, 184, 75];
const GREY = [107, 107, 107];
const SKY = [220, 232, 240];
const SEA = [37, 99, 168];
const HULL = [43, 43, 43];
const ORANGE = [232, 106, 28];
const YELLOW = [245, 197, 66];
const GREEN = [46, 139, 87];
const SMOKE = [205, 205, 200];
const WHITE = [255, 255, 255];

// ---- 5x7 bitmap font: each glyph is 7 rows of 5 bits ----
const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  b: ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
  c: ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
  d: ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  f: ['00110', '01000', '11110', '01000', '01000', '01000', '01000'],
  g: ['00000', '01111', '10001', '10001', '01111', '00001', '01110'],
  h: ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
  i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  j: ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
  k: ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  p: ['00000', '00000', '11110', '10001', '10001', '11110', '10000'],
  q: ['00000', '00000', '01111', '10001', '10001', '01111', '00001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['01000', '01000', '11100', '01000', '01000', '01000', '00110'],
  u: ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
  v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
  w: ['00000', '00000', '10001', '10101', '10101', '10101', '01010'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  y: ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
  z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '"': ['01010', '01010', '01010', '00000', '00000', '00000', '00000'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '|': ['00100', '00100', '00100', '00100', '00100', '00100', '00100'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000'],
};

// ---- pixel canvas (RGB, row-major) ----
const px = Buffer.alloc(W * H * 3);
function fill(color: number[]): void {
  for (let i = 0; i < W * H; i += 1) {
    px[i * 3] = color[0]!;
    px[i * 3 + 1] = color[1]!;
    px[i * 3 + 2] = color[2]!;
  }
}
function set(x: number, y: number, color: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = color[0]!;
  px[i + 1] = color[1]!;
  px[i + 2] = color[2]!;
}
function rect(x: number, y: number, w: number, h: number, color: number[]): void {
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) set(i, j, color);
}
function disc(cx: number, cy: number, r: number, color: number[]): void {
  for (let j = -r; j <= r; j += 1) {
    for (let i = -r; i <= r; i += 1) {
      if (i * i + j * j <= r * r) set(cx + i, cy + j, color);
    }
  }
}
function line(x0: number, y0: number, x1: number, y1: number, color: number[]): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, color);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
// An explosion burst: spokes out of a centre, then a hot core.
function burst(cx: number, cy: number, r: number): void {
  for (let k = 0; k < 12; k += 1) {
    const a = (k * Math.PI) / 6;
    const len = k % 2 === 0 ? r : Math.round(r * 0.6);
    line(cx, cy, Math.round(cx + Math.cos(a) * len), Math.round(cy + Math.sin(a) * len), ORANGE);
  }
  disc(cx, cy, Math.round(r * 0.45), YELLOW);
  disc(cx, cy, Math.round(r * 0.22), RED);
}

// ---- text ----
function drawGlyph(x: number, y: number, ch: string, s: number, color: number[]): void {
  const g = GLYPHS[ch] ?? GLYPHS[' ']!;
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (g[r]![c] === '1') rect(x + c * s, y + r * s, s, s, color);
    }
  }
}
function textWidth(str: string, s: number): number {
  return str.length * 6 * s - s;
}
function drawText(x: number, y: number, str: string, s: number, color: number[]): void {
  let cx = x;
  for (const ch of str) {
    drawGlyph(cx, y, ch, s, color);
    cx += 6 * s;
  }
}
function drawCentred(y: number, str: string, s: number, color: number[]): void {
  drawText(Math.round((W - textWidth(str, s)) / 2), y, str, s, color);
}
function wrap(str: string, maxChars: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const word of str.split(' ')) {
    const next = cur === '' ? word : `${cur} ${word}`;
    if (next.length > maxChars && cur !== '') {
      lines.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, str: string, s: number, color: number[], maxChars: number, pitch: number): number {
  const lines = wrap(str, maxChars);
  lines.forEach((ln, i) => drawText(x, y + i * pitch, ln, s, color));
  return y + lines.length * pitch;
}

// ---- PNG encoding (8-bit RGB, no ancillary chunks) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE.push(c >>> 0);
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y += 1) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- the front page ----
fill(PAPER);

// Masthead.
rect(0, 0, W, 148, NAVY);
drawCentred(28, 'THE WORLD TODAY', 6, CREAM);
drawCentred(96, 'THURSDAY, 3 DECEMBER 2026', 2, GOLD);
rect(36, 126, 952, 3, GOLD);
rect(0, 148, W, 8, RED);

// Lead story: the tanker in the Strait of Hormuz.
drawText(36, 182, 'STRAIT OF HORMUZ - MIDDLE EAST', 2, RED);
drawText(36, 212, 'TANKER HITS MINE,', 4, INK);
drawText(36, 256, 'CATCHES FIRE', 4, INK);
drawPara(
  36, 314,
  "An oil tanker exploded and caught fire after striking a sea mine while leaving the Strait of Hormuz, Iran's Revolutionary Guard said. The tanker was taking what Tehran calls an unauthorised southern route, under US air cover.",
  2, INK, 50, 19,
);

// Lead picture: the tanker, drawn with rectangles, discs and a burst.
const SX = 664;
const SY = 184;
rect(SX, SY, 324, 192, SKY);
rect(SX, SY + 120, 324, 72, SEA);
rect(SX + 18, SY + 132, 46, 4, WHITE);
rect(SX + 120, SY + 150, 60, 4, WHITE);
rect(SX + 220, SY + 140, 52, 4, WHITE);
rect(SX + 36, SY + 96, 220, 26, HULL);
rect(SX + 256, SY + 100, 14, 22, HULL);
rect(SX + 270, SY + 104, 10, 18, HULL);
rect(SX + 52, SY + 72, 34, 24, RED);
rect(SX + 92, SY + 72, 34, 24, GOLD);
rect(SX + 132, SY + 72, 34, 24, GREEN);
rect(SX + 196, SY + 68, 18, 28, INK);
disc(SX + 205, SY + 60, 6, SMOKE);
disc(SX + 210, SY + 48, 8, SMOKE);
disc(SX + 216, SY + 34, 10, SMOKE);
burst(SX + 292, SY + 82, 42);
disc(SX + 268, SY + 108, 4, ORANGE);
disc(SX + 306, SY + 112, 3, ORANGE);
disc(SX + 282, SY + 122, 3, YELLOW);
// Firelight on the water under the blast.
rect(SX + 268, SY + 128, 48, 3, ORANGE);
rect(SX + 276, SY + 136, 32, 3, YELLOW);
rect(SX, SY, 324, 2, INK);
rect(SX, SY + 190, 324, 2, INK);
rect(SX, SY, 2, 192, INK);
rect(SX + 322, SY, 2, 192, INK);

// Divider under the lead.
rect(36, 440, 952, 2, GREY);

// Four more stories in a 2x2 grid.
function storyCell(x: number, y: number, kicker: string, headline: string, body: string): void {
  drawText(x, y, kicker, 2, RED);
  drawPara(x, y + 26, headline, 3, INK, 25, 30);
  drawPara(x, y + 96, body, 2, INK, 38, 19);
}
storyCell(
  36, 468, 'KYIV - UKRAINE',
  'RUSSIAN STRIKE HITS KYIV SHOPPING CENTRE',
  "At least four people were killed in a daytime strike on a shopping centre in Kyiv's Obolon district. The German embassy was damaged; 25 were killed across Ukraine.",
);
storyCell(
  524, 468, 'MARKETS - CRYPTO',
  'BITCOIN CRASHES TO TWO-YEAR LOW',
  'Bitcoin fell to a two-year low after the US warned that advances in AI could break the encryption underpinning cryptocurrencies.',
);
storyCell(
  36, 724, 'ISRAEL - POLITICS',
  'EISENKOT CLOSER TO OUSTING NETANYAHU',
  'Prime minister-elect Gadi Eisenkot is back on track to unseat Benjamin Netanyahu after allied lawmakers broke ranks over a coalition with Arab factions.',
);
storyCell(
  524, 724, 'CLIMATE - WEATHER',
  'STRONGEST EL NINO ON RECORD TO RUN INTO 2027',
  'The World Meteorological Organization warned the strongest El Nino on record is expected to continue into 2027.',
);
rect(512, 468, 2, 488, GREY);
rect(36, 712, 952, 2, GREY);

// Footer.
rect(36, 972, 952, 2, GREY);
drawCentred(986, 'Sources: Reuters | AP | BBC | CNBC | WMO', 2, GREY);

// ---- write it out ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), encodePNG());
