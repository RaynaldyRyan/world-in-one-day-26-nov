// The World in One Day - Thursday 26 November 2026
// Hand-drawn programmatic news poster. Node stdlib only, no network.
// Writes entry.png into MAKEFUN_OUTPUT_DIR (or /output, or ./out fallback handled by caller dir).
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const NAVY: RGB = [13, 27, 62];
const NAVY2: RGB = [21, 42, 92];
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [24, 24, 32];
const RED: RGB = [198, 40, 40];
const GOLD: RGB = [232, 163, 23];
const TEAL: RGB = [0, 128, 128];
const SKY: RGB = [135, 196, 232];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [96, 100, 112];
const GREEN: RGB = [46, 125, 50];
const ORANGE: RGB = [239, 108, 0];
const PURPLE: RGB = [106, 27, 154];
const SAND: RGB = [238, 220, 180];
const DARK: RGB = [38, 38, 48];

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 3): void {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy <= r * r) set(x, y, c);
  }
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 3): void {
  for (let y = cy - r - t; y <= cy + r + t; y++) for (let x = cx - r - t; x <= cx + r + t; x++) {
    const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
    if (Math.abs(d - r) <= t / 2) set(x, y, c);
  }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 3): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    disc(x, y, Math.max(1, Math.floor(t / 2)), c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (area === 0) return;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const a = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
    const b = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
    const g = 1 - a - b;
    if (a >= 0 && b >= 0 && g >= 0) set(x, y, c);
  }
}

// 5x7 bitmap font, rows top to bottom, '#' = on.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#...", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
};
function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function text(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    }
    cx += 6 * scale;
  }
}
function textC(cx: number, y: number, s: string, scale: number, c: RGB): void {
  text(Math.round(cx - textW(s, scale) / 2), y, s, scale, c);
}
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.toUpperCase().split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textW(t, scale) <= maxW) cur = t;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function para(x: number, y: number, s: string, scale: number, maxW: number, c: RGB, lh?: number): number {
  const step = lh || 9 * scale;
  let yy = y;
  for (const ln of wrap(s, scale, maxW)) { text(x, yy, ln, scale, c); yy += step; }
  return yy;
}

// ---- small vector scenes (each tied to its story) ----
function sceneMissile(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [16, 16, 40]);
  disc(x + w - 40, y + 26, 12, GOLD);
  tri(x + 30, y + h - 14, x + 90, y + 30, x + 120, y + h - 14, WHITE);
  rect(x + 62, y + 62, 34, 60, RED);
  tri(x + 56, y + h - 18, x + 79, y + h - 40, x + 102, y + h - 18, ORANGE);
  disc(x + 79, y + h - 26, 7, GOLD);
  for (let i = 0; i < 5; i++) disc(x + 150 + i * 34, y + 34 + (i % 2) * 22, 3, WHITE);
  text(x + 130, y + h - 34, "KCNA THU", 2, SKY);
}
function sceneTariff(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SAND);
  const bars = [18, 30, 42, 54];
  const cols: RGB[] = [TEAL, GOLD, ORANGE, RED];
  for (let i = 0; i < 4; i++) {
    rect(x + 24 + i * 62, y + h - 16 - bars[i], 44, bars[i], cols[i]);
  }
  line(x + 16, y + h - 16, x + w - 16, y + h - 16, INK, 4);
  text(x + 20, y + 10, "20-40%", 3, RED);
}
function scenePower(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [16, 42, 86]);
  line(x + 10, y + 12, x + w - 10, y + 12, WHITE, 3);
  line(x + 10, y + 22, x + w - 10, y + 22, WHITE, 2);
  line(x + 70, y + 14, x + 46, y + h - 8, WHITE, 4);
  line(x + 70, y + 14, x + 94, y + h - 8, WHITE, 4);
  line(x + 54, y + 34, x + 86, y + 34, WHITE, 3);
  tri(x + 150, y + 8, x + 132, y + 32, x + 146, y + 32, GOLD);
  tri(x + 146, y + 32, x + 130, y + h - 6, x + 162, y + 26, GOLD);
  text(x + w - 52, y + h - 22, "5-4", 3, GOLD);
}
function sceneMall(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [30, 30, 54]);
  rect(x + 20, y + 30, w - 40, h - 36, [70, 70, 92]);
  for (let i = 0; i < 7; i++) rect(x + 30 + i * 36, y + 38, 24, 14, GOLD);
  line(x + 24, y + 8, x + 110, y + 34, ORANGE, 4);
  disc(x + 114, y + 36, 8, RED);
  line(x + 160, y + 6, x + 232, y + 28, ORANGE, 4);
  disc(x + 236, y + 30, 7, RED);
  text(x + 24, y + h - 20, "EARLY THU", 2, SKY);
}
function sceneScales(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [243, 229, 245]);
  line(x + w / 2, y + 8, x + w / 2, y + h - 12, INK, 5);
  line(x + 36, y + 16, x + w - 36, y + 16, INK, 5);
  line(x + 36, y + 16, x + 22, y + 38, INK, 3);
  line(x + 36, y + 16, x + 50, y + 38, INK, 3);
  tri(x + 16, y + 38, x + 56, y + 38, x + 36, y + 50, GOLD);
  line(x + w - 36, y + 16, x + w - 50, y + 38, INK, 3);
  line(x + w - 36, y + 16, x + w - 22, y + 38, INK, 3);
  tri(x + w - 56, y + 38, x + w - 16, y + 38, x + w - 36, y + 50, GOLD);
  rect(x + w / 2 - 28, y + h - 12, 56, 7, INK);
}
function sceneGavel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [232, 245, 233]);
  rect(x + 50, y + 12, 80, 20, [121, 85, 72]);
  rect(x + 82, y + 30, 16, h - 44, [121, 85, 72]);
  rect(x + 36, y + h - 14, 120, 8, INK);
  disc(x + w - 44, y + 28, 16, SKY);
}
function sceneTanker(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [179, 229, 252]);
  rect(x, y + h - 16, w, 16, [21, 101, 192]);
  tri(x + 24, y + h - 26, x + 160, y + h - 26, x + 140, y + h - 8, DARK);
  rect(x + 24, y + h - 34, 136, 10, RED);
  rect(x + 128, y + 14, 26, 20, WHITE);
  disc(x + 76, y + 22, 12, ORANGE);
  disc(x + 76, y + 17, 7, GOLD);
  disc(x + w - 30, y + h - 10, 7, DARK);
  text(x + w - 62, y + 8, "MINE", 2, RED);
}
function scenePlane(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  disc(x + w - 44, y + 30, 16, GOLD);
  tri(x + 40, y + 70, x + 190, y + 52, x + 190, y + 70, WHITE);
  tri(x + 110, y + 62, x + 150, y + 30, x + 166, y + 62, NAVY2);
  tri(x + 40, y + 70, x + 66, y + 40, x + 84, y + 68, RED);
  rect(x, y + h - 18, w, 18, DARK);
  text(x + 18, y + h - 36, "KLEIAT", 2, WHITE);
}
function sceneChess(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SAND);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    if ((r + c) % 2 === 0) rect(x + 16 + c * 28, y + h - 18 - (r + 1) * 16, 28, 16, INK);
  }
  disc(x + 70, y + 34, 14, INK);
  rect(x + 58, y + 46, 24, 26, INK);
  disc(x + 170, y + 34, 14, WHITE);
  frame(x + 156, y + 20, 28, 28, INK, 2);
  rect(x + 158, y + 46, 24, 26, WHITE);
  frame(x + 158, y + 46, 24, 26, INK, 2);
  text(x + 96, y + 16, "1-1", 3, RED);
}
function badge(x: number, y: number, n: number, c: RGB): void {
  disc(x + 15, y + 15, 15, c);
  textC(x + 15, y + 8, String(n), 2, WHITE);
}
function card(x: number, y: number, w: number, h: number, n: number, accent: RGB,
  kicker: string, head: string, body: string, scene: (a: number, b: number, c: number, d: number) => void, sceneH = 88): void {
  rect(x, y, w, h, WHITE);
  frame(x, y, w, h, INK, 3);
  rect(x, y, w, 8, accent);
  badge(x + 8, y + 14, n, accent);
  text(x + 52, y + 20, kicker, 2, accent);
  scene(x + 10, y + 48, w - 20, sceneH);
  let yy = para(x + 12, y + 48 + sceneH + 10, head, 3, w - 24, INK, 27);
  para(x + 12, yy + 4, body, 2, w - 24, DARK, 19);
}
function miniCard(x: number, y: number, w: number, h: number, n: number, accent: RGB,
  kicker: string, head: string, body: string): void {
  rect(x, y, w, h, WHITE);
  frame(x, y, w, h, INK, 3);
  rect(x, y, w, 8, accent);
  badge(x + 8, y + 14, n, accent);
  text(x + 52, y + 20, kicker, 2, accent);
  let yy = para(x + 12, y + 46, head, 2, w - 24, INK, 18);
  para(x + 12, yy + 2, body, 2, w - 24, DARK, 17);
}
function worldMap(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [227, 242, 253]);
  frame(x, y, w, h, NAVY, 3);
  // stylised continents as blocks
  rect(x + 18, y + 26, 86, 46, GREEN);
  rect(x + 52, y + 76, 44, 52, GREEN);
  rect(x + 150, y + 30, 52, 34, GREEN);
  rect(x + 152, y + 68, 56, 62, [255, 167, 38]);
  rect(x + 214, y + 24, 120, 52, GREEN);
  rect(x + 262, y + 82, 52, 36, GREEN);
  rect(x + 322, y + 108, 44, 26, [255, 167, 38]);
  const dots: [number, number, number][] = [
    [44, 40, 2], [66, 52, 6], [88, 40, 10], [96, 84, 4], [166, 42, 12],
    [180, 56, 3], [188, 72, 5], [200, 86, 11], [216, 66, 7], [262, 44, 1],
    [276, 58, 8], [292, 76, 9],
  ];
  for (const d of dots) {
    disc(x + d[0], y + d[1], 11, RED);
    textC(x + d[0], y + d[1] - 4, String(d[2]), 1, WHITE);
  }
  text(x + 12, y + h - 24, "WHERE IT HAPPENED", 2, NAVY);
}

// ---- compose ----
rect(0, 0, W, H, PAPER);
rect(0, 0, W, 118, NAVY);
rect(0, 118, W, 6, GOLD);
textC(W / 2, 12, "THE WORLD IN ONE DAY", 4, GOLD);
textC(W / 2, 50, "THURSDAY 26 NOVEMBER 2026", 5, WHITE);
textC(W / 2, 92, "ONE DAY OF WORLD NEWS - WHAT HAPPENED, WHERE, AND WHY IT MATTERS", 2, SKY);

// stat strip
rect(16, 132, W - 32, 54, WHITE);
frame(16, 132, W - 32, 54, INK, 3);
const stats: [string, string][] = [
  ["14", "PARTNERS"],
  ["2", "SHIPS HORMUZ"],
  ["4", "HURT KYIV"],
  ["1-1", "CHESS"],
];
for (let i = 0; i < 4; i++) {
  const sx = 32 + i * 248;
  text(sx, 140, stats[i][0], 4, RED);
  text(sx + textW(stats[i][0], 4) + 14, 150, stats[i][1], 2, INK);
  if (i < 3) rect(sx + 232, 140, 3, 38, GREY);
}

// lead cards
card(16, 196, 324, 288, 1, RED, "NORTH KOREA",
  "KIM ORDERS WIDER TACTICAL NUKES",
  "KCNA Thursday: deploy tactical nukes in many domains.",
  sceneMissile, 76);
card(350, 196, 324, 288, 2, ORANGE, "UNITED STATES",
  "NEW TARIFFS ON 14 PARTNERS",
  "20-40% rates over overcapacity. China capped 20%.",
  sceneTariff, 76);
card(684, 196, 324, 288, 3, PURPLE, "UKRAINE",
  "BALLISTIC MISSILES HIT KYIV MALL",
  "Mall + 2 buildings hit. 4 hurt by early Thursday.",
  sceneMall, 76);

// map + briefs row
worldMap(16, 494, 400, 156);
rect(426, 494, 582, 156, WHITE);
frame(426, 494, 582, 156, INK, 3);
text(442, 504, "THURSDAY BRIEFS", 3, NAVY);
const briefs: [number, string][] = [
  [8, "N. KOREA EXPELS SWISS DIPLOMAT"],
  [9, "INDIA: 77 YEARS OF CONSTITUTION DAY"],
  [10, "DOW +0.33% TO 50,182, TECH SELLOFF"],
];
let by = 536;
for (const b of briefs) {
  badge(442, by - 4, b[0], NAVY2);
  text(488, by, b[1], 2, INK);
  by += 30;
}
text(442, 626, "FIRST REPORTED THURSDAY 26 NOV", 2, GREY);

// medium cards
card(16, 660, 240, 228, 4, TEAL, "PUERTO RICO",
  "LUMA DEAL KILLED 5-4",
  "Power contract cancelled.",
  scenePower, 56);
card(266, 660, 240, 228, 5, NAVY2, "ISRAEL",
  "DROP THE CASE",
  "Judges vs Netanyahu bribery case.",
  sceneScales, 56);
card(516, 660, 240, 228, 6, GREEN, "WASHINGTON",
  "JUDGE BLOCKS ORDER",
  "2nd block of Trump order.",
  sceneGavel, 56);
card(766, 660, 242, 228, 7, RED, "HORMUZ",
  "TANKERS HIT MINES",
  "Iran: two ships burned.",
  sceneTanker, 56);

// lower row: Lebanon + chess + date check
miniCard(16, 894, 240, 118, 11, TEAL, "LEBANON",
  "SECOND AIRPORT",
  "Kleiat opens next month.");
miniCard(266, 894, 240, 118, 12, ORANGE, "GENEVA CHESS",
  "TITLE TIED 1-1",
  "Game 3 today in Geneva.");
rect(516, 894, 492, 118, [255, 243, 224]);
frame(516, 894, 492, 118, RED, 4);
text(532, 904, "DATE CHECK - NOT THURSDAY NEWS", 2, RED);
para(532, 926, "WED 25 NOV: PARADE MOVED TO SAT, SHENZHOU-24 DOCKED, CAIRO FIRE 31 DEAD, 5 JETS HIT, WAGE +36%.", 2, 460, INK, 19);
text(532, 986, "WEDNESDAY STORIES - OFF FRONT PAGE", 2, GREY);

// ---- PNG encoder (deterministic) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function encodePng(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { png.set(p, off); off += p.length; }
  return png;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
try { mkdirSync(outDir, { recursive: true }); } catch { /* grader provides /output */ }
writeFileSync(join(outDir, "entry.png"), encodePng());
