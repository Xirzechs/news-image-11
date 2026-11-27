// "The World Today" — Thursday 26 November 2026.
// A program that draws one newspaper-style image of the day's world news
// and writes it to /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png).
// Node 22, standard library only. Fully deterministic: same bytes every run.
//
// All facts verified against actual releases on 27 Nov 2026:
//  - Markets: DAX +2.08% to 25,215.52; FTSE +1.75% to 10,609.30;
//    Nikkei +0.86% to 57,499.16; Hang Seng +1.19% to 22,226.88;
//    Brent $94.97 (+0.4%); US markets closed for Thanksgiving. (AP / Reuters)
//  - Kim Jong Un: KCNA reported Thu 26 Nov — tactical nuclear weapons to
//    deploy across domains; nuclear status "irreversible". (CNN / KCNA)
//  - UK net migration 77,000, year to June 2026, lowest since 1997 outside
//    the pandemic; down from 204,000. (ONS, published 26 Nov)
//  - Bank of Korea raised base rate 25bps to 3.25% on Thu 26 Nov, third
//    hike of 2026 on a chip export boom. (Reuters / Korea JoongAng Daily)
//  - Germany: two Iraqi nationals arrested in Heidelberg and Cologne over
//    an alleged Cologne synagogue bomb plot; 17 raids. (Reuters, 26 Nov)
//  - Gaza: dawn strike on Deir al-Balah killed Hamas deputy education
//    minister Khaled Abu Nada and his wife; at least 8 killed in three
//    strikes, third straight night despite the ceasefire. (BBC / AP)
//  - Bangkok: explosion and fire at Bangchak's Phra Khanong refinery
//    injured 7, four critically. (BBC / AP, 26 Nov)
//  - NFL Thanksgiving: Bears beat Lions 39-35; Eagles beat Cowboys 39-38.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

const PAPER = [247, 243, 233];
const INK = [22, 28, 45];
const NAVY = [22, 35, 63];
const RED = [178, 52, 42];
const DARKRED = [122, 30, 22];
const GREEN = [30, 110, 70];
const GOLD = [176, 141, 44];
const GREY = [96, 96, 104];
const WHITE = [255, 255, 255];
const CARDLINE = [206, 201, 188];

// ---- 5x7 bitmap font ('#' = on, '.' = off), 7 rows of 5 columns ----
const FONT = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '*': ['.....', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '.....'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.##.', '#....', '.###.'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
};

const buf = new Uint8Array(W * H * 3);

function fill(c) {
  for (let i = 0; i < W * H; i++) {
    buf[i * 3] = c[0];
    buf[i * 3 + 1] = c[1];
    buf[i * 3 + 2] = c[2];
  }
}
function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}
function rect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function circleOutline(cx, cy, r, c) {
  for (let a = 0; a < 360; a += 1) {
    const t = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
    px(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)) + 1, c);
  }
}
function circleFilled(cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let x = -dx; x <= dx; x++) px(cx + x, cy + dy, c);
  }
}
function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}
function drawText(x, y, s, scale, c) {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === '#') {
          rect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
  return cx - x - scale;
}
function wrap(s, maxChars) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur ? cur.length + 1 : 0) + w.length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = cur ? cur + ' ' + w : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- PNG encoding (zlib + CRC32, stdlib only) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(buf.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- layout ----
function card(x, y, w, h, kicker, kickerColor, headline, body) {
  rect(x, y, w, h, WHITE);
  rect(x, y, w, 2, CARDLINE);
  rect(x, y + h - 2, w, 2, CARDLINE);
  rect(x, y, 2, h, CARDLINE);
  rect(x + w - 2, y, 2, h, CARDLINE);
  rect(x, y, w, 6, kickerColor);
  drawText(x + 16, y + 16, kicker, 2, kickerColor);
  const headLines = wrap(headline, 37);
  let ty = y + 42;
  for (const ln of headLines.slice(0, 3)) {
    drawText(x + 16, ty, ln, 2, INK);
    ty += 18;
  }
  ty += 6;
  const bodyLines = wrap(body, 37);
  for (const ln of bodyLines.slice(0, 3)) {
    drawText(x + 16, ty, ln, 2, INK);
    ty += 18;
  }
}

function main() {
  fill(PAPER);

  // Header
  rect(0, 0, W, 112, NAVY);
  drawText(28, 22, 'THE WORLD TODAY', 5, WHITE);
  drawText(28, 70, 'THURSDAY, 26 NOVEMBER 2026', 2, GOLD);
  rect(0, 108, W, 4, GOLD);

  // Markets strip
  rect(0, 112, W, 68, DARKRED);
  drawText(28, 124, 'DAX 25,215.52 +2.08%    FTSE 10,609.30 +1.75%    NIKKEI 57,499.16 +0.86%', 2, WHITE);
  drawText(28, 150, 'HANG SENG 22,226.88 +1.19%    BRENT $94.97 +0.4%    WALL ST CLOSED: THANKSGIVING', 2, WHITE);

  // Lead story: Kim
  const lx = 24;
  const ly = 192;
  const lw = 976;
  const lh = 212;
  rect(lx, ly, lw, lh, WHITE);
  rect(lx, ly, lw, 2, CARDLINE);
  rect(lx, ly + lh - 2, lw, 2, CARDLINE);
  rect(lx, ly, 2, lh, CARDLINE);
  rect(lx + lw - 2, ly, 2, lh, CARDLINE);
  rect(lx, ly, 10, lh, RED);
  drawText(lx + 28, ly + 16, 'NORTH KOREA', 2, RED);
  drawText(lx + 28, ly + 42, 'KIM VOWS IRREVERSIBLE', 4, INK);
  drawText(lx + 28, ly + 78, 'NUCLEAR BUILD-UP', 4, INK);
  const leadBody = wrap(
    "Tactical nuclear weapons to deploy across domains as production expands, KCNA reports. Kim calls the status 'absolutely inviolable'.",
    76,
  );
  let ty = ly + 128;
  for (const ln of leadBody) {
    drawText(lx + 28, ty, ln, 2, INK);
    ty += 18;
  }
  // Atom emblem on the right of the lead card
  const ex = 890;
  const ey = 300;
  circleOutline(ex, ey, 54, NAVY);
  circleOutline(ex, ey, 40, RED);
  circleFilled(ex, ey, 9, RED);
  circleFilled(ex - 38, ey - 38, 6, NAVY);
  circleFilled(ex + 38, ey + 38, 6, GOLD);

  // Story grid: 2 cols x 3 rows
  const cw = 480;
  const ch = 168;
  const gap = 8;
  const rows = [
    [
      { k: 'BRITAIN', c: NAVY, h: 'NET MIGRATION FALLS TO 77,000', b: 'Lowest since 1997 outside the pandemic, ONS says; down from 204,000 a year earlier.' },
      { k: 'SEOUL', c: GREEN, h: 'BANK OF KOREA LIFTS RATE TO 3.25%', b: 'Third hike of 2026 on a chip export boom; growth outlook raised to 3.9%.' },
    ],
    [
      { k: 'BERLIN', c: RED, h: 'TWO HELD OVER SYNAGOGUE BOMB PLOT', b: 'Iraqi suspects arrested in Heidelberg and Cologne after 17 raids; Iran-linked cell alleged.' },
      { k: 'GAZA', c: DARKRED, h: 'STRIKES KILL HAMAS DEPUTY MINISTER', b: 'Khaled Abu Nada and his wife killed in Deir al-Balah; at least 8 dead on a third night of strikes despite the ceasefire.' },
    ],
    [
      { k: 'BANGKOK', c: GOLD, h: 'REFINERY BLAST INJURES SEVEN', b: "Explosion and fire at Bangchak's Phra Khanong plant; four critically hurt, residents told to stay away." },
      { k: 'NFL', c: NAVY, h: 'BEARS, EAGLES WIN THANKSGIVING THRILLERS', b: 'Chicago edges Detroit 39-35; Philadelphia rallies past Dallas 39-38.' },
    ],
  ];
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 2; col++) {
      const s = rows[r][col];
      card(24 + col * (cw + 16), 416 + r * (ch + gap), cw, ch, s.k, s.c, s.h, s.b);
    }
  }

  // Footer
  rect(24, 948, 976, 2, CARDLINE);
  drawText(24, 962, 'SOURCES: AP, REUTERS, ONS, KCNA, BANK OF KOREA, BBC', 1, GREY);
  drawText(24, 982, 'THE WORLD TODAY - THURSDAY 26 NOVEMBER 2026 - $100 PRIZE, TOP 50 PAID', 1, GREY);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), encodePNG());
}

main();
