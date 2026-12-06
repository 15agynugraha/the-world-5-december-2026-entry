// THE WORLD — Saturday 5 December 2026. One-day world news front page,
// written from scratch for make.fun bounty news-image-20261205.
// 1024x1024 RGB PNG, drawn only with node:zlib + node:fs (no network, no deps).
// Deterministic: every run writes the same bytes.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const WIDTH = 1024;
const HEIGHT = 1024;
const pixels = new Uint8Array(WIDTH * HEIGHT * 3);

type RGB = readonly [number, number, number];

// palette — newsprint tones
const PAPER: RGB = [247, 242, 231];
const CARD: RGB = [255, 253, 247];
const INK: RGB = [26, 32, 44];
const SLATE: RGB = [92, 100, 114];
const RULE: RGB = [212, 204, 188];
const NAVY: RGB = [21, 38, 60];
const CRIMSON: RGB = [196, 20, 40];
const BONE: RGB = [245, 240, 228];
const MOSS: RGB = [30, 104, 88];
const OCHRE: RGB = [164, 96, 0];
const GRAPE: RGB = [108, 42, 122];
const DENIM: RGB = [64, 88, 118];
const SKY: RGB = [24, 108, 108];

function blend(x: number, y: number, c: RGB, alpha: number): void {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT || alpha <= 0) return;
  const a = alpha >= 1 ? 1 : alpha;
  const i = (y * WIDTH + x) * 3;
  pixels[i] = (pixels[i] * (1 - a) + c[0] * a) | 0;
  pixels[i + 1] = (pixels[i + 1] * (1 - a) + c[1] * a) | 0;
  pixels[i + 2] = (pixels[i + 2] * (1 - a) + c[2] * a) | 0;
}

function fill(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) blend(xx, yy, c, 1);
}

function stroke(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  fill(x, y, w, t, c);
  fill(x, y + h - t, w, t, c);
  fill(x, y, t, h, c);
  fill(x + w - t, y, t, h, c);
}

// 5x7 glyph font, each glyph = seven 5-bit rows (bit 4 = leftmost column)
const FONT: Record<string, number[]> = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [15,16,16,16,16,16,15],
  D: [30,17,17,17,17,17,30], E: [31,16,30,16,16,16,31], F: [31,16,30,16,16,16,16],
  G: [15,16,16,19,17,17,15], H: [17,17,17,31,17,17,17], I: [31,4,4,4,4,4,31],
  J: [1,1,1,1,17,17,14], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14],
  P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14],
  V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,6,8,16,31],
  '3': [31,2,4,2,1,17,14], '4': [2,6,10,18,31,2,2], '5': [31,16,30,1,1,17,14],
  '6': [6,8,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
  '9': [14,17,17,15,1,2,12],
  ' ': [0,0,0,0,0,0,0], '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,6,4,8],
  ':': [0,12,12,0,12,12,0], ';': [0,12,12,0,12,4,8], "'": [4,4,8,0,0,0,0],
  '-': [0,0,0,31,0,0,0], '+': [0,4,4,31,4,4,0], '/': [1,2,2,4,8,8,16],
  '·': [0,0,0,12,0,0,0], '!': [4,4,4,4,4,0,4],
};

const STEP = 6; // 5 columns + 1 blank spacer column

// glyph size: each font cell becomes s x s screen pixels; each screen pixel is
// area-sampled against the 5x7 bitmap at 4 sub-positions for soft edges
function drawStr(text: string, left: number, top: number, s: number, c: RGB): void {
  let pen = left;
  for (const ch of text) {
    const rows = FONT[ch] ?? FONT[' '];
    for (let py = 0; py < 7 * s; py++) {
      for (let pxx = 0; pxx < 5 * s; pxx++) {
        let hits = 0;
        for (const du of [0.25, 0.75]) {
          for (const dv of [0.25, 0.75]) {
            const col = Math.floor((pxx + du) / s);
            const row = Math.floor((py + dv) / s);
            if (col >= 0 && col < 5 && row >= 0 && row < 7 && (rows[row] >> (4 - col)) & 1) hits++;
          }
        }
        if (hits > 0) blend(pen + pxx, top + py, c, hits / 4);
      }
    }
    pen += STEP * s;
  }
}

function strWidth(text: string, s: number): number {
  return text.length * STEP * s - s;
}

function centre(text: string, midX: number, top: number, s: number, c: RGB): void {
  drawStr(text, Math.round(midX - strWidth(text, s) / 2), top, s, c);
}

function alignRight(rightX: number, top: number, s: number, text: string, c: RGB): void {
  drawStr(text, rightX - strWidth(text, s), top, s, c);
}

interface Item {
  place: string;
  accent: RGB;
  title: [string, string];
  note: [string, string];
}

// events of Saturday 5 December 2026, from wire reports (Anadolu Agency morning
// briefing, Global National, midday bulletins; Gambia count via APA/IEC returns)
const items: Item[] = [
  { place: 'UNITED STATES', accent: NAVY, title: ['PILOT SAVED BY', 'DRONE BOAT'], note: ['F-16 DOWN NEAR HORMUZ;', 'PILOT IN GOOD SHAPE'] },
  { place: 'PAKISTAN', accent: SKY, title: ['MINE RAID ENDS', 'IN BLOODSHED'], note: ['BLF RAID; 8 KILLED,', '7 ATTACKERS DEAD'] },
  { place: 'GAMBIA', accent: GRAPE, title: ['BARROW LEADS', 'GAMBIA COUNT'], note: ['DEC 5 VOTE; EARLY', 'RESULTS FAVOUR HIM'] },
  { place: 'QATAR', accent: MOSS, title: ['DOHA FORUM', 'OPENS IN QATAR'], note: ['PRESIDENT AL-SHARAA', 'ARRIVES IN DOHA'] },
  { place: 'FRANCE', accent: CRIMSON, title: ['FRANCE DEPORTS', 'ACTIVIST MALM'], note: ['CLIMATE ACADEMIC HELD', 'IN PARIS ONE DAY'] },
  { place: 'FRANCE-RUSSIA', accent: OCHRE, title: ['SPAT OVER FAKE', 'MACRON RECORD'], note: ['ENVOYS SUMMONED OVER', 'FABRICATED TALK'] },
  { place: 'EUROPEAN UNION', accent: DENIM, title: ['EU READIES NEW', 'RUSSIA CURBS'], note: ['SANCTIONS OVER ATTACKS', 'ON UKRAINE CIVILIANS'] },
  { place: 'DAVOS', accent: CRIMSON, title: ['LAGARDE TO LEAD', 'WORLD FORUM'], note: ['WEF BOARD ELECTS HER', 'UNANIMOUSLY'] },
];

// canvas
fill(0, 0, WIDTH, HEIGHT, PAPER);

// masthead: navy plate, thick crimson underline, white inner rule
fill(0, 0, WIDTH, 112, NAVY);
fill(0, 112, WIDTH, 8, CRIMSON);
fill(0, 120, WIDTH, 2, INK);
fill(0, 123, WIDTH, 1, INK);
drawStr('THE WORLD', 40, 28, 7, BONE);
alignRight(984, 30, 3, 'SATURDAY', BONE);
alignRight(984, 62, 3, '5 DECEMBER 2026', BONE);

// card grid: 2 columns x 4 rows, top accent bar styling
const EDGE = 34;
const GAP = 16;
const ROWS_TOP = 146;
const ROWS_BOTTOM = 944;
const cardW = Math.floor((WIDTH - EDGE * 2 - GAP) / 2);
const cardH = Math.floor((ROWS_BOTTOM - ROWS_TOP - GAP * 3) / 4);

items.forEach((item, n) => {
  const col = n % 2;
  const row = (n - col) / 2;
  const cx = EDGE + col * (cardW + GAP);
  const cy = ROWS_TOP + row * (cardH + GAP);

  fill(cx, cy, cardW, cardH, CARD);
  stroke(cx, cy, cardW, cardH, 2, RULE);
  fill(cx, cy, cardW, 9, item.accent);

  const chipTop = cy + 18;
  const chipW = strWidth(item.place, 2) + 18;
  fill(cx + 20, chipTop, chipW, 22, item.accent);
  drawStr(item.place, cx + 29, chipTop + 4, 2, BONE);

  const titleTop = chipTop + 22 + 12;
  drawStr(item.title[0], cx + 20, titleTop, 4, INK);
  drawStr(item.title[1], cx + 20, titleTop + 7 * 4 + 5, 4, INK);

  const noteRule = titleTop + (7 * 4 + 5) + 7 * 4 + 6;
  fill(cx + 20, noteRule, cardW - 40, 2, RULE);
  drawStr(item.note[0], cx + 20, noteRule + 12, 3, SLATE);
  drawStr(item.note[1], cx + 20, noteRule + 12 + 7 * 3 + 5, 3, SLATE);
});

// footer: the day's gathering point, Doha Forum
fill(0, 962, WIDTH, 62, NAVY);
centre('DOHA FORUM · 24TH EDITION · QATAR HOSTS THE WORLD', WIDTH / 2, 982, 3, BONE);

// encode: RGB rows with Up filter (row 0 None), zlib level 8
const stride = WIDTH * 3 + 1;
const raw = Buffer.alloc(stride * HEIGHT);
for (let y = 0; y < HEIGHT; y++) {
  raw[y * stride] = y === 0 ? 0 : 2;
  for (let x = 0; x < WIDTH * 3; x++) {
    const cur = pixels[y * WIDTH * 3 + x];
    const up = y === 0 ? 0 : pixels[(y - 1) * WIDTH * 3 + x];
    raw[y * stride + 1 + x] = (cur - up) & 0xff;
  }
}

let crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let v = n;
  for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1;
  crcTable[n] = v;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function emit(kind: string, body: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(kind, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(WIDTH, 0);
header.writeUInt32BE(HEIGHT, 4);
header[8] = 8;   // bit depth
header[9] = 2;   // colour type RGB
header[12] = 0;  // no interlace

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  emit('IHDR', header),
  emit('IDAT', deflateSync(raw, { level: 8 })),
  emit('IEND', Buffer.alloc(0)),
]);

const dir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(dir, { recursive: true });
const target = join(dir, 'entry.png');
writeFileSync(target, png, { mode: 0o644 });
console.log(`wrote ${target}: ${png.length} bytes, ${WIDTH}x${HEIGHT}`);
