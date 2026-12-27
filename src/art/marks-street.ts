/** Streetwear and sneaker logos, drawn in centimetres with the Painter. */
import { mix, seam, shade } from './color';
import type { FontKey } from './fonts';
import { skull, star } from './marks';
import type { Painter } from './painter';

type P = Painter;
type Pt = [number, number];

/** Run a drawing in its own moved, turned and scaled frame. */
export const at = (p: P, x: number, y: number, rot: number, fn: () => void, sx = 1, sy = sx) => {
  p.ctx.save();
  p.ctx.translate(x, y);
  p.ctx.rotate(rot);
  p.ctx.scale(sx, sy);
  fn();
  p.ctx.restore();
};
const line = (p: P, pts: Pt[], col: string, lw: number, cap: CanvasLineCap = 'round') => {
  const c = p.ctx;
  c.beginPath();
  pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = cap;
  c.lineJoin = 'round';
  c.stroke();
};
const oval = (p: P, x: number, y: number, rx: number, ry: number, col?: string, rot = 0, stroke?: string, lw = 0.2) => {
  const c = p.ctx;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, 7);
  if (col) { c.fillStyle = col; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
/** Lettering set one character at a time, so every letter can have its own colour and lean. */
export const letters = (p: P, s: string, x: number, y: number, size: number, font: FontKey, cols: string[], o: { gap?: number; jig?: number; stroke?: string; sw?: number; bow?: number } = {}) => {
  const gap = (o.gap ?? 0.78) * size, n = s.length;
  [...s].forEach((ch, i) => {
    const t = i - (n - 1) / 2;
    p.text(ch, x + t * gap, y + (o.bow ?? 0) * t * t * 0.04 * size + (i % 2 ? 1 : -1) * (o.jig ?? 0) * size * 0.4, { font, size, color: cols[i % cols.length], stroke: o.stroke, sw: o.sw, rot: (i % 2 ? 1 : -1) * (o.jig ?? 0) });
  });
};

// ---------- Off-White ----------
/** Two crossed double-headed arrows. */
export const offArrows = (p: P, x: number, y: number, w: number, col: string, k = 0.1) => {
  const r = w / 2, t = w * k, h = w * 0.3;
  line(p, [[x - r + t * 0.6, y - r + t * 0.6], [x + r - t * 0.6, y + r - t * 0.6]], col, t, 'butt');
  line(p, [[x + r - t * 0.6, y - r + t * 0.6], [x - r + t * 0.6, y + r - t * 0.6]], col, t, 'butt');
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    p.rect(sx > 0 ? x + r - h : x - r, sy > 0 ? y + r - t : y - r, h, t, col);
    p.rect(sx > 0 ? x + r - t : x - r, sy > 0 ? y + r - h : y - r, t, h, col);
  }
};
/** The slanted hazard bars, cut square top and bottom. */
export const offStripes = (p: P, x: number, y: number, w: number, h: number, col: string, n = 6, lean = 0.7) => {
  const s = w / n;
  p.clip([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], () => {
    for (let i = -2; i < n + Math.ceil((h * lean) / s) + 1; i++) {
      const a = x - w / 2 + i * s;
      p.poly([[a, y - h / 2], [a + s * 0.52, y - h / 2], [a + s * 0.52 - h * lean, y + h / 2], [a - h * lean, y + h / 2]], col);
    }
  });
};

// ---------- Denim Tears ----------
const boll = (p: P, x: number, y: number, r: number, a: number) => {
  for (const k of [-1, 0, 1]) oval(p, x + Math.cos(a + k * 0.9) * r * 0.9, y + Math.sin(a + k * 0.9) * r * 0.9, r * 1.05, r * 0.42, '#7a4f2c', a + k * 0.9);
  for (let i = 0; i < 4; i++) p.circle(x + Math.cos(a + i * 1.571 + 0.78) * r * 0.5, y + Math.sin(a + i * 1.571 + 0.78) * r * 0.5, r * 0.62, '#fbf9f2', '#cfc8b6', r * 0.09);
  p.circle(x, y, r * 0.4, '#fbf9f2');
};
/** Ring of cotton: leaves all the way round, a boll every so often. */
export const wreath = (p: P, x: number, y: number, r: number, leaf = '#3f7a3c', bolls = 8) => {
  p.circle(x, y, r, undefined, '#6b4a2a', r * 0.07);
  const n = bolls * 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    for (const s of [-1, 1]) {
      const b = a + 1.571 + s * 0.75;
      oval(p, x + Math.cos(a) * (r + s * r * 0.17), y + Math.sin(a) * (r + s * r * 0.17), r * 0.2, r * 0.085, i % 2 ? leaf : shade(leaf, 0.18), b);
    }
  }
  for (let i = 0; i < bolls; i++) {
    const a = ((i + 0.5) / bolls) * 6.283;
    boll(p, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.17, a);
  }
};

// ---------- Bape ----------
export const babyMilo = (p: P, x: number, y: number, w: number) => {
  const D = '#5b3a24', L = '#efc89c', K = '#2a1a10';
  for (const s of [-1, 1]) {
    p.circle(x + s * w * 0.42, y - w * 0.02, w * 0.135, D, K, w * 0.018).circle(x + s * w * 0.42, y - w * 0.02, w * 0.075, L);
    oval(p, x + s * w * 0.17, y + w * 0.56, w * 0.1, w * 0.17, D, s * 0.15, K, w * 0.018);
  }
  oval(p, x, y + w * 0.44, w * 0.21, w * 0.2, D, 0, K, w * 0.018);
  oval(p, x, y + w * 0.46, w * 0.13, w * 0.14, L);
  oval(p, x, y, w * 0.4, w * 0.37, D, 0, K, w * 0.022);
  for (const s of [-1, 1]) p.circle(x + s * w * 0.13, y - w * 0.03, w * 0.175, L);
  oval(p, x, y + w * 0.14, w * 0.29, w * 0.17, L);
  for (const s of [-1, 1]) {
    oval(p, x + s * w * 0.13, y - w * 0.01, w * 0.042, w * 0.07, '#17100b');
    p.circle(x + s * w * 0.12, y - w * 0.035, w * 0.016, '#fff');
    p.circle(x + s * w * 0.025, y + w * 0.09, w * 0.012, K);
  }
  p.path('M0 0C20 26 80 26 100 0', x, y + w * 0.18, w * 0.26, [100, 26], undefined, K, 7);
};

// ---------- Human Made, Billionaire Boys Club ----------
export const heart = (p: P, x: number, y: number, w: number, col: string, stroke?: string, lw = 3) =>
  p.path('M50 92C20 70 2 48 6 26C10 6 36 4 50 26C62 2 92 6 95 28C97 50 78 72 50 92Z', x, y, w, 100, col, stroke, lw);
export const humanHeart = (p: P, x: number, y: number, w: number, col = '#c8202e', fg = '#fff') => {
  heart(p, x, y, w, col);
  p.text('HUMAN', x, y - w * 0.12, { font: 'heavy', size: w * 0.15, color: fg, max: w * 0.7 }).text('MADE', x, y + w * 0.05, { font: 'heavy', size: w * 0.15, color: fg });
};
export const mallard = (p: P, x: number, y: number, w: number) => {
  const B: Pt = [112, 92], K = '#2a2018';
  for (const lx of [44, 58]) p.path(`M${lx} 76V88H${lx + 10}`, x, y, w, B, undefined, '#e0862a', 3.4);
  p.path('M2 52C10 48 18 46 26 48C36 42 48 42 58 44C64 38 66 32 66 24C66 10 76 3 86 5C94 7 98 13 97 21C95 34 94 44 92 54C88 74 66 82 44 78C26 74 10 66 2 52Z', x, y, w, B, '#c9b38c', K, 2);
  p.path('M62 40C74 48 86 48 93 44C93 60 86 72 72 76C60 68 58 52 62 40Z', x, y, w, B, '#8a4a2a');
  p.path('M66 26C66 10 76 3 86 5C94 7 98 13 97 21C96 28 95 32 94 36C84 40 72 38 65 32Z', x, y, w, B, '#1f6b45', K, 1.6);
  p.path('M64 33C73 39 85 41 94 37L93 43C83 46 71 44 62 38Z', x, y, w, B, '#f4efe2');
  p.path('M96 17L111 22C111 27 104 29 96 26Z', x, y, w, B, '#e8b12e', K, 1.4);
  p.path('M14 54C30 44 52 46 70 54C64 68 34 72 14 54Z', x, y, w, B, '#7d6a4e', K, 1.6);
  p.path('M36 62C46 58 58 57 66 57C62 63 50 67 36 62Z', x, y, w, B, '#2f5fa8');
  p.path('M2 52L16 49M6 57L22 54', x, y, w, B, undefined, K, 1.8);
  const q = (vx: number, vy: number): Pt => [x + ((vx - B[0] / 2) / B[0]) * w, y + ((vy - B[1] / 2) / B[0]) * w];
  p.circle(...q(86, 15), w * 0.016, '#111').circle(...q(86.6, 14.4), w * 0.005, '#fff');
};
export const diamond = (p: P, x: number, y: number, w: number, col: string, ink: string, rot = 0) => {
  p.path('M22 0H78L100 28L50 84L0 28Z', x, y, w, [100, 84], col, ink, 5, rot);
  p.path('M0 28H100M34 28L50 84L66 28M22 0L34 28L50 0L66 28L78 0', x, y, w, [100, 84], undefined, ink, 3.4, rot);
};
/** Diamonds and dollar signs tumbling over the whole garment. */
export const diamondsDollars = (p: P, bg: string, cols: string[], ink: string, s = 9) => {
  p.fill(bg);
  let k = 0;
  p.both(() => p.tile(s, s * 0.86, (x, y, i, j) => {
    const col = cols[k++ % cols.length], r = ((i * 37 + j * 53) % 7) / 7 - 0.5;
    if ((i + j) % 2) p.text('$', x + s / 2, y + s * 0.43, { font: 'heavy', size: s * 0.86, color: col, stroke: ink, sw: s * 0.028, rot: r * 0.9 });
    else diamond(p, x + s / 2, y + s * 0.43, s * 0.66, col, ink, r * 0.8);
  }, true));
};
/** The spaceman bust. */
export const astronaut = (p: P, x: number, y: number, w: number, col: string, bg: string) => {
  p.path('M10 100C10 84 20 76 32 74H68C80 76 90 84 90 100Z', x, y, w, [100, 100], col);
  p.path('M50 2C76 2 90 20 90 42C90 60 80 74 66 78H34C20 74 10 60 10 42C10 20 24 2 50 2Z', x, y, w, 100, col, bg, 1.5);
  p.path('M50 18C70 18 80 28 80 42C80 56 70 64 50 64C30 64 20 56 20 42C20 28 30 18 50 18Z', x, y, w, 100, bg);
  p.path('M30 34C34 27 42 25 50 25M68 54C71 51 73 47 73 42', x, y, w, 100, undefined, col, 3.4);
  for (const s of [-1, 1]) p.circle(x + s * w * 0.41, y - w * 0.06, w * 0.07, col, bg, w * 0.02);
  p.path('M24 78H76M34 78V100M66 78V100M42 86H58V94H42Z', x, y, w, 100, undefined, bg, 2.6);
};

// ---------- faces ----------
export const smiley = (p: P, x: number, y: number, w: number, bg = '#f2c81e', ink = '#1b1b1d', mouth = true) => {
  p.circle(x, y, w / 2, bg, ink, w * 0.035);
  for (const s of [-1, 1]) oval(p, x + s * w * 0.16, y - w * 0.12, w * 0.055, w * 0.1, ink);
  if (!mouth) return;
  p.path('M0 0C16 40 84 40 100 0', x, y + w * 0.17, w * 0.6, [100, 34], undefined, ink, 7);
  for (const s of [-1, 1]) line(p, [[x + s * w * 0.27, y + w * 0.11], [x + s * w * 0.34, y + w * 0.07]], ink, w * 0.035);
};
/** drew house: the mouth is the word. */
export const drewFace = (p: P, x: number, y: number, w: number) => {
  p.circle(x, y, w / 2, '#f5d033');
  for (const s of [-1, 1]) p.circle(x + s * w * 0.17, y - w * 0.13, w * 0.052, '#3a2a18');
  const ch = 'drew';
  [...ch].forEach((c, i) => {
    const t = i - 1.5;
    p.text(c, x + t * w * 0.145, y + w * (0.17 - t * t * 0.028), { font: 'bubbly', size: w * 0.26, color: '#3a2a18', rot: -t * 0.2 });
  });
};
/** Puffy, wonky, hand-cut: a smiley with too much character. */
export const cpfmFace = (p: P, x: number, y: number, w: number, col = '#f4d13a') => {
  p.path('M52 2C74 0 94 16 98 40C102 66 88 92 62 98C36 102 8 90 3 60C-2 32 18 6 52 2Z', x, y, w, 100, '#fff', '#fff', 11);
  p.path('M52 2C74 0 94 16 98 40C102 66 88 92 62 98C36 102 8 90 3 60C-2 32 18 6 52 2Z', x, y, w, 100, col, shade(col, -0.25), 2);
  p.path('M30 24C38 22 41 30 40 40C39 50 31 52 28 42C26 34 25 26 30 24ZM64 20C73 19 76 28 74 38C72 47 64 48 61 39C59 31 58 22 64 20Z', x, y, w, 100, '#1b1b1d');
  p.path('M16 58C30 88 74 86 86 52C76 68 40 76 16 58Z', x, y, w, 100, '#1b1b1d', '#1b1b1d', 4);
};

// ---------- Stüssy, Corteiz, Vlone, Hellstar, ASSC ----------
export const eightBall = (p: P, x: number, y: number, r: number) => {
  p.circle(x, y, r, '#141416', '#3b3b40', r * 0.04);
  oval(p, x - r * 0.42, y - r * 0.5, r * 0.26, r * 0.13, '#ffffff30', -0.7);
  p.circle(x, y - r * 0.12, r * 0.46, '#f3f0e8').text('8', x, y - r * 0.1, { font: 'heavy', size: r * 0.66, color: '#141416' });
};
/** The island: cell block, water tower and lighthouse over the bay. */
export const alcatraz = (p: P, x: number, y: number, w: number, col: string, word = true) => {
  p.path('M2 44C10 40 16 36 22 35V27H26V35H30V22L33 18L36 22V34H40V26H70V34H74V12H73V8L76 4L79 8V12H78V34C86 36 94 40 98 44C84 47 70 45 58 47C40 45 20 48 2 44Z', x, y, w, [100, 50], col);
  p.path('M8 51Q16 47 24 51T40 51T56 51T72 51T90 51', x, y + w * 0.05, w, [100, 50], undefined, col, 2.2);
  const bg = shade(col, -0.75);
  for (let i = 0; i < 6; i++) p.rect(x - w * 0.075 + i * w * 0.047, y + w * 0.045, w * 0.018, w * 0.03, bg);
  if (word) p.text('CORTEIZ', x, y + w * 0.4, { font: 'heavy', size: w * 0.17, color: col, max: w });
};
export const vloneV = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M0 0H34L52 62L68 0H100L68 104H34Z', x, y, w, [100, 104], col);
export const hellstar = (p: P, x: number, y: number, r: number, col: string, ink: string) => {
  star(p, x, y, r, col, ink, 5, 0.52, r * 0.07);
  for (const s of [-1, 1]) p.poly([[x + s * r * 0.07, y - r * 0.02], [x + s * r * 0.36, y - r * 0.26], [x + s * r * 0.34, y + r * 0.02], [x + s * r * 0.18, y + r * 0.08]], ink);
  p.poly([[x, y], [x + r * 0.05, y + r * 0.13], [x - r * 0.05, y + r * 0.13]], ink);
  p.path('M0 4C24 34 76 34 100 4C92 60 70 74 50 74C30 74 8 60 0 4Z', x, y + r * 0.26, r * 0.62, [100, 74], ink);
  for (let i = 0; i < 5; i++) p.rect(x - r * 0.18 + i * r * 0.078, y + r * 0.21, r * 0.05, r * 0.07, col);
};
/** The bent wordmark: letters swell and sink across each line. */
export const antiSocial = (p: P, x: number, y: number, w: number, col: string, stroke?: string) => {
  ['ANTI SOCIAL', 'SOCIAL CLUB'].forEach((row, j) => {
    const n = row.length, s = w / (n * 0.66);
    [...row].forEach((ch, i) => {
      const t = i / (n - 1) - 0.5;
      const k = 1 + 0.42 * Math.cos(t * 6.283 + j * 3.1416);
      at(p, x + t * w * 0.94, y + (j - 0.5) * s * 1.24 + Math.sin(t * 6.283) * s * 0.26, Math.cos(t * 6.283) * 0.14, () => p.text(ch, 0, 0, { font: 'futuraIt', size: s, color: col, stroke, sw: 0.25 }), 1.06, k);
    });
  });
};

// ---------- Ed Hardy, Affliction ----------
export const koi = (p: P, x: number, y: number, h: number, a = '#e8702a', flip = false) => {
  const B: Pt = [100, 130], w = h / 1.3, K = '#1a1412';
  const g = (d: string, col?: string, st?: string, lw = 2) => p.path(d, x, y, w, B, col, st, lw, 0, flip);
  g('M70 40C86 34 96 40 98 50C88 54 78 54 68 52ZM30 34C14 34 6 44 6 54C18 54 28 50 34 46ZM36 84C24 86 18 94 20 104C32 102 38 96 42 90Z', '#f6d9a8', K);
  g('M44 104C30 108 18 118 12 130C28 126 38 124 46 118C52 124 64 128 78 126C72 114 62 106 52 102Z', '#f6d9a8', K);
  g('M50 2C66 4 76 18 74 38C72 58 54 66 52 82C51 92 54 100 54 110C44 110 34 98 32 82C30 62 38 52 36 36C32 26 32 8 50 2Z', '#fbf3e2', K, 2.6);
  g('M52 4C64 8 70 18 66 28C56 30 46 24 44 12ZM40 40C54 36 70 42 70 50C62 60 52 60 44 56C40 52 38 46 40 40ZM38 68C46 64 52 68 50 76C48 88 42 92 38 88C34 82 34 72 38 68Z', a);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) g(`M${36 + i * 8 + (j % 2) * 4 - j * 0.7} ${34 + j * 8}q4 6 8 0`, undefined, '#1a141288', 1.2);
  g('M40 14C34 14 30 10 27 5M64 12C70 12 74 8 76 3', undefined, K, 1.8);
  const s = flip ? -1 : 1;
  for (const e of [-0.09, 0.09]) p.circle(x + s * (0.03 * w + e * w * 1.2), y - h * 0.385, w * 0.022, K).circle(x + s * (0.03 * w + e * w * 1.2) - w * 0.006, y - h * 0.389, w * 0.008, '#fff');
};
/** Rolling surf along the hem. */
export const waves = (p: P, y: number, h: number, cols: string[], ink = '#eef4f8', s = 9) =>
  p.both(() => {
    let j = 0;
    for (let v = y; v < y + h + s; v += s * 0.42, j++) for (let u = -60 + (j % 2) * s * 0.5; u < 60; u += s) {
      p.circle(u, v + s * 0.5, s * 0.5, cols[j % cols.length], ink, s * 0.045);
      p.circle(u, v + s * 0.5, s * 0.34, undefined, ink, s * 0.035).circle(u, v + s * 0.5, s * 0.19, undefined, ink, s * 0.035);
    }
  });
export const wing = (p: P, x: number, y: number, w: number, side: number, col: string, ink: string) => {
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7 - row; i++) {
    const a = 0.12 + i * 0.2, l = w * (1 - row * 0.27) * (1 - i * 0.075);
    at(p, x + side * w * 0.02, y - w * 0.12 + i * w * 0.045, 0, () => {
      p.path('M0 10C30 -4 74 -2 100 12C76 22 30 24 0 16Z', side * (Math.cos(a) * l * 0.5), -Math.sin(1.1 - a) * l * 0.46, l, [100, 24], row % 2 ? shade(col, -0.18) : col, ink, 1.6, side * (a - 1.02), side < 0);
    });
  }
};
export const fleur = (p: P, x: number, y: number, w: number, col: string, ink?: string) =>
  p.path('M50 0C60 14 66 26 62 42C60 50 57 54 57 58H60C62 42 72 32 84 36C96 40 98 56 88 64C86 56 80 54 76 58C72 62 68 66 62 66V72C64 82 58 94 50 104C42 94 36 82 38 72V66C32 66 28 62 24 58C20 54 14 56 12 64C2 56 4 40 16 36C28 32 38 42 40 58H43C43 54 40 50 38 42C34 26 40 14 50 0Z', x, y, w, [100, 104], col, ink, 2);
/** Winged skull over a gothic cross, all grey on grey. */
export const afflictionArt = (p: P, x: number, y: number, w: number, col: string, bg: string) => {
  const d = mix(col, bg, 0.45);
  for (const s of [-1, 1]) wing(p, x + s * w * 0.06, y, w * 0.52, s, d, bg);
  fleur(p, x, y + w * 0.26, w * 0.34, d, bg);
  skull(p, x, y - w * 0.02, w * 0.28, col, bg);
};

// ---------- bones ----------
const boneShape = (p: P, len: number, t: number, col: string) => {
  p.rect(-t * 0.32, -len / 2, t * 0.64, len, col);
  for (const e of [-1, 1]) for (const s of [-1, 1]) p.circle(s * t * 0.38, (e * len) / 2, t * 0.46, col);
};
export const bone = (p: P, x: number, y: number, len: number, t: number, col: string, rot = 0) => at(p, x, y, rot, () => boneShape(p, len, t, col));
export const ribcage = (p: P, x: number, y: number, w: number, col: string, spineTo = 1.15, open = 0) => {
  const h = w * 0.95;
  for (const s of [-1, 1]) {
    line(p, [[x + s * (w * 0.07 + open), y - h * 0.44], [x + s * w * 0.3, y - h * 0.52], [x + s * w * 0.48, y - h * 0.46]], col, w * 0.05);
    for (let i = 0; i < 6; i++) {
      const top = y - h * 0.36 + i * h * 0.125, r = w * (0.38 + 0.09 * Math.sin((i + 1) * 0.55));
      const c = p.ctx;
      c.beginPath();
      c.moveTo(x + s * (w * 0.06 + open), top);
      c.bezierCurveTo(x + s * r * 0.7, top - h * 0.07, x + s * r * 1.25, top + h * 0.02, x + s * r, top + h * 0.13);
      if (i < 5) c.quadraticCurveTo(x + s * r * 0.75, top + h * 0.2, x + s * (w * 0.1 + i * w * 0.02 + open), top + h * 0.14);
      c.strokeStyle = col;
      c.lineWidth = w * 0.046;
      c.lineCap = 'round';
      c.stroke();
    }
  }
  for (let v = y - h * 0.5; v < y + h * (spineTo - 0.5); v += h * 0.098) {
    if (!open) p.poly([[x - w * 0.045, v], [x + w * 0.045, v], [x + w * 0.035, v + h * 0.066], [x - w * 0.035, v + h * 0.066]], col, col, w * 0.02);
  }
};
export const pelvis = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M50 22C44 8 26 0 10 4C-2 8 0 30 12 42C22 50 28 52 30 62C32 74 44 74 46 64L50 56L54 64C56 74 68 74 70 62C72 52 78 50 88 42C100 30 102 8 90 4C74 0 56 8 50 22ZM34 50C38 44 45 46 44 54C42 62 34 60 34 50ZM66 50C62 44 55 46 56 54C58 62 66 60 66 50Z', x, y, w, [100, 74], col);

// ---------- Kith, ALD, Cactus Jack ----------
export const cerealBowl = (p: P, x: number, y: number, w: number, main = '#2f6fc4') => {
  oval(p, x, y - w * 0.08, w * 0.5, w * 0.15, '#fbf9f2', 0, '#1b1b1d', w * 0.018);
  const cols = ['#e2468f', '#f2c81e', '#4a9a5b', '#e8762b', '#7a4fa0'];
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 22) * 0.42;
    p.circle(x + Math.cos(a) * r * w, y - w * 0.1 + Math.sin(a) * r * w * 0.27, w * 0.034, undefined, cols[i % 5], w * 0.026);
  }
  p.path('M0 0C4 40 24 58 50 58C76 58 96 40 100 0C80 16 20 16 0 0Z', x, y + w * 0.2, w, [100, 58], main, '#1b1b1d', 1.8);
  p.text('KITH', x, y + w * 0.29, { font: 'heavy', size: w * 0.17, color: '#fff' });
  p.path('M4 0C12 0 14 16 9 22L30 74L24 76L4 24C-3 18 -4 2 4 0Z', x + w * 0.4, y - w * 0.32, w * 0.16, [30, 76], '#c9ccd0', '#1b1b1d', 1.8, 0.9);
};
/** The big steel globe from Flushing Meadows. */
export const unisphere = (p: P, x: number, y: number, r: number, col: string) => {
  const lw = r * 0.06;
  p.circle(x, y, r, undefined, col, lw);
  for (const k of [0.36, 0.74]) oval(p, x, y, r * k, r, undefined, 0.35, col, lw * 0.7);
  for (const k of [-0.55, 0, 0.55]) oval(p, x + Math.sin(0.35) * k * -r, y + k * r, Math.sqrt(1 - k * k) * r, r * 0.13, undefined, 0.35, col, lw * 0.7);
  p.path('M20 20C30 8 48 10 52 20C50 30 40 34 38 46C36 54 28 48 26 40C22 34 16 28 20 20ZM58 46C66 42 76 48 74 58C70 70 64 80 60 84C56 74 54 56 58 46Z', x, y, r * 1.8, 100, col);
  oval(p, x, y, r * 1.28, r * 0.3, undefined, -0.4, col, lw * 0.8);
  p.path('M20 0L26 24H40L46 0M8 32H58', x, y + r * 1.22, r * 0.8, [66, 34], undefined, col, 5);
};
export const astroHead = (p: P, x: number, y: number, w: number) => {
  // the golden inflatable head you walk into
  p.path('M50 4C76 4 90 20 90 46C92 66 84 86 70 96H30C16 86 8 66 10 46C10 20 24 4 50 4Z', x, y, w, 100, '#d9a23a', '#5b3512', 2.4);
  for (let i = 0; i < 9; i++) p.path('M10 0C2 12 18 20 8 34C4 40 6 46 10 50', x - w * 0.36 + i * w * 0.09, y - w * (0.4 - Math.abs(i - 4) * 0.028), w * 0.07, [20, 50], undefined, '#5b3512', 6);
  for (const s of [-1, 1]) {
    oval(p, x + s * w * 0.17, y - w * 0.06, w * 0.09, w * 0.045, '#fff', 0, '#5b3512', w * 0.014);
    p.circle(x + s * w * 0.17, y - w * 0.06, w * 0.034, '#2a1608');
  }
  p.path('M44 0C42 16 36 24 40 28H60C64 24 58 16 56 0', x, y + w * 0.06, w * 0.24, [100, 28], undefined, '#5b3512', 9);
  p.path('M0 10C20 0 80 0 100 10C94 46 76 58 50 58C24 58 6 46 0 10Z', x, y + w * 0.3, w * 0.4, [100, 58], '#3a1a0c', '#5b3512', 3);
  p.path('M4 12C24 4 76 4 96 12L92 24H8Z', x, y + w * 0.235, w * 0.37, [100, 28], '#f6eede');
};

// ---------- Kapital ----------
export const gabbeh = (p: P, ground: string, warm: string, cool: string, cream: string) => {
  p.fill(ground);
  p.both(() => {
    const W = p.w, R = p.rng, all = [warm, cool, cream, shade(warm, 0.35), shade(cool, 0.3)];
    // chequered border, then a field of hills, huts, trees and goats
    for (let y = p.top; y < p.top + p.h; y += 1.5) for (const s of [-1, 1]) p.rect(s * (W / 2 - 1) - 1, y, 2, 1.25, all[Math.floor(R.next() * all.length)]);
    for (const [y, h, col] of [[0, 1.1, warm], [1.4, 0.6, cream], [p.h - 1.4, 1.4, warm], [p.h - 2.2, 0.5, cream]] as const) p.rect(-W / 2 + 2, p.top + y, W - 4, h, col);
    for (let j = 0; j < 4; j++) {
      const y = p.top + 5.6 + j * 6.4, col = j % 2 ? cool : warm;
      p.poly([[-W / 2 + 2, y + 2.2], [-W / 4, y + 0.6 + (j % 2)], [0, y + 2], [W / 4, y + 0.4], [W / 2 - 2, y + 2], [W / 2 - 2, y + 2.7], [-W / 2 + 2, y + 2.7]], mix(col, ground, 0.35));
      for (let i = 0; i < 4; i++) {
        const x = -W / 2 + 4.4 + i * 4.4, k = (i + j * 3) % 4;
        if (k === 0) p.rect(x - 1.2, y - 1.2, 2.4, 2.4, cream).poly([[x - 1.7, y - 1.2], [x, y - 3], [x + 1.7, y - 1.2]], warm).rect(x - 0.35, y, 0.7, 1.2, ground);
        if (k === 1) p.rect(x - 0.2, y - 1, 0.4, 2.2, cream).poly([[x - 1.2, y], [x, y - 1.6], [x + 1.2, y]], cool).poly([[x - 0.95, y - 1], [x, y - 2.6], [x + 0.95, y - 1]], shade(cool, 0.3));
        if (k === 2) {
          p.rect(x - 1.3, y - 1, 2.4, 1.1, cream).rect(x + 0.9, y - 1.9, 0.9, 1.1, cream);
          for (const l of [-1.2, -0.5, 0.3, 0.8]) p.rect(x + l, y, 0.28, 1.2, cream);
        }
        if (k === 3) smiley(p, x, y - 0.4, 3, '#f2c81e', ground);
      }
    }
  });
};

// ---------- Supreme x Nike NBA ----------
const TEAMS: [string, string, string, 0 | 1 | 2][] = [
  ['BULLS', '#c8102e', '#111111', 0], ['LAKERS', '#fdb927', '#552583', 1], ['CELTICS', '#007a33', '#ffffff', 0], ['KNICKS', '#f58426', '#006bb6', 2], ['WARRIORS', '#1d428a', '#ffc72c', 0], ['HEAT', '#98002e', '#f9a01b', 0],
  ['SPURS', '#c4ced4', '#111111', 1], ['NETS', '#111111', '#ffffff', 2], ['SUNS', '#1d1160', '#e56020', 1], ['HORNETS', '#00788c', '#ffffff', 1], ['RAPTORS', '#ce1141', '#ffffff', 0], ['BUCKS', '#00471b', '#eee1c6', 2],
  ['MAVS', '#00538c', '#ffffff', 2], ['MAGIC', '#0077c0', '#ffffff', 1], ['NUGGETS', '#0e2240', '#fec524', 0], ['ROCKETS', '#ce1141', '#ffffff', 1], ['JAZZ', '#002b5c', '#f9a01b', 1], ['SIXERS', '#006bb6', '#ed174c', 0],
];
export const nbaPatches = (p: P, s = 7.6) => p.both(() => p.tile(s, s * 0.8, (x, y, i, j) => {
  const [t, bg, fg, kind] = TEAMS[(i * 5 + j * 7) % TEAMS.length], cx = x + s / 2, cy = y + s * 0.4, r = s * 0.36;
  at(p, cx, cy, ((i * 3 + j) % 5) * 0.07 - 0.14, () => {
    if (kind === 0) p.circle(0, 0, r, bg, fg, r * 0.12);
    else if (kind === 1) {
      p.circle(0, -r * 0.1, r * 0.86, shade('#e0762b', 0.05), '#111', r * 0.06);
      line(p, [[-r * 0.86, -r * 0.1], [r * 0.86, -r * 0.1]], '#111', r * 0.05);
      line(p, [[0, -r * 0.94], [0, r * 0.74]], '#111', r * 0.05);
      p.rect(-r * 1.2, -r * 0.34, r * 2.4, r * 0.62, bg);
    } else p.poly([[-r, -r * 0.8], [r, -r * 0.8], [r * 0.9, r * 0.35], [0, r], [-r * 0.9, r * 0.35]], bg, fg, r * 0.12);
    p.text(t, 0, -r * 0.02, { font: 'cond', size: r * 0.66, color: fg, max: r * 1.7 });
  });
}, true));

// ---------- shoes ----------
/** One leather piece, given in the 100 x 42 shoe picture. */
export const panel = (p: P, d: string, col?: string, ln = '#00000088', lw = 0.5) => p.path(d, 50, 21, 100, [100, 42], col, ln, lw);
/** Draw inside one piece only. */
export const inPanel = (p: P, d: string, fn: () => void) => {
  p.ctx.save();
  p.ctx.clip(new Path2D(d));
  fn();
  p.ctx.restore();
};
/** Dotted stitch line along the same path. */
export const stitches = (p: P, d: string, col: string, lw = 0.35) => {
  p.ctx.setLineDash([1.1, 0.7]);
  p.path(d, 50, 21, 100, [100, 42], undefined, col, lw);
  p.ctx.setLineDash([]);
};
export const elephant = (p: P, x: number, y: number, w: number, h: number, a: string, b: string) => {
  p.rect(x, y, w, h, a);
  const c = p.ctx, R = p.rng;
  c.strokeStyle = b;
  c.lineCap = 'round';
  for (let i = 0; i < (w * h) / 2.4; i++) {
    let u = x + R.next() * w, v = y + R.next() * h, t = R.next() * 6.283;
    c.beginPath();
    c.moveTo(u, v);
    for (let k = 0; k < 5; k++) c.lineTo((u += Math.cos(t) * 0.9), (v += Math.sin((t += R.range(-0.9, 0.9))) * 0.9));
    c.lineWidth = R.range(0.25, 0.6);
    c.stroke();
  }
};
/** Big broken leopard rosettes on a tan ground. */
export const rosettes = (p: P, bg: string, ink: string, mid: string, s = 4.4) => {
  p.fill(bg);
  const R = p.rng, c = p.ctx;
  p.both(() => p.tile(s, s * 0.86, (x, y) => {
    const cx = x + s / 2 + R.gauss() * s * 0.1, cy = y + s * 0.43 + R.gauss() * s * 0.1, r = s * R.range(0.25, 0.34), a = R.next() * 6.283;
    oval(p, cx, cy, r * 1.05, r * 0.86, mid, a);
    c.strokeStyle = ink;
    c.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.lineWidth = s * R.range(0.12, 0.18);
      c.ellipse(cx, cy, r * 1.1, r * 0.92, a, k * 2.094 + 0.35, k * 2.094 + R.range(1.3, 1.75));
      c.stroke();
    }
    p.circle(cx + s * 0.5, cy + s * 0.36, s * R.range(0.05, 0.1), ink);
  }, true));
};
/** Friesian patches. */
export const cowSpots = (p: P, x: number, y: number, w: number, h: number, n: number, r: number, col = '#1b1b1d') => {
  const R = p.rng, c = p.ctx;
  for (let i = 0; i < n; i++) {
    const cx = x + R.next() * w, cy = y + R.next() * h, k = 8;
    const q = Array.from({ length: k }, (_, j): Pt => { const a = (j / k) * 6.283, m = r * R.range(0.55, 1.2); return [cx + Math.cos(a) * m * 1.3, cy + Math.sin(a) * m]; });
    c.beginPath();
    c.moveTo((q[0][0] + q[k - 1][0]) / 2, (q[0][1] + q[k - 1][1]) / 2);
    q.forEach((a, j) => { const b = q[(j + 1) % k]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); });
    c.fillStyle = col;
    c.fill();
  }
};
export const cloud = (p: P, x: number, y: number, w: number, col = '#ffffff') => {
  for (const [dx, dy, r] of [[-0.3, 0.05, 0.17], [-0.1, -0.05, 0.23], [0.14, -0.02, 0.2], [0.32, 0.06, 0.14]]) p.circle(x + dx * w, y + dy * w, r * w, col);
  p.rect(x - w * 0.38, y + w * 0.03, w * 0.76, w * 0.17, col);
};
/** Salomon's leaning S. */
export const salomonS = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M96 6C70 -4 36 2 26 18C20 30 34 38 52 42C62 46 60 54 48 56C32 58 14 54 2 48L0 62C20 72 56 72 74 58C88 46 78 34 60 29C48 25 46 18 58 16C70 13 84 16 94 20Z', x, y, w, [100, 70], col);
export const jumpman = (p: P, x: number, y: number, w: number, col: string) => {
  p.circle(x + w * 0.07, y - w * 0.24, w * 0.075, col).circle(x - w * 0.24, y - w * 0.47, w * 0.085, col);
  p.path('M27 6L33 4L46 26L58 28C62 38 62 46 58 54L74 62L98 78L100 84L92 86L66 72L50 64L36 78L16 90L8 98L2 94L8 84L26 70L38 54C36 46 38 40 40 34Z', x, y, w, 100, col);
  p.path('M56 30L78 42L88 40L90 44L78 48L56 40Z', x, y, w, 100, col);
};
export const patchLabel = (p: P, x: number, y: number, w: number, h: number, bg: string, fg: string, rows: string[], font: FontKey = 'narrow', rot = 0) =>
  at(p, x, y, rot, () => {
    p.rect(-w / 2, -h / 2, w, h, bg);
    p.poly([[-w / 2 + 0.2, -h / 2 + 0.2], [w / 2 - 0.2, -h / 2 + 0.2], [w / 2 - 0.2, h / 2 - 0.2], [-w / 2 + 0.2, h / 2 - 0.2]], undefined, seam(bg, 0.7), 0.1);
    rows.forEach((t, i) => p.text(t, 0, (i - (rows.length - 1) / 2) * (h / (rows.length + 0.4)), { font, size: (h / (rows.length + 0.4)) * 0.92, color: fg, max: w * 0.9 }));
  });
