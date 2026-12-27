/** Logos, knits and clip-art for the everyday pack, drawn in centimetres with the Painter. */
import { seam, shade } from './color';
import { F, type FontKey } from './fonts';
import type { Painter } from './painter';

type P = Painter;
type Pt = [number, number];
type Box = [number, number];

// ---------- ways of making a mark ----------
/** One glued-on stone, light catching the top left. */
export const gem = (p: P, x: number, y: number, r: number, col = '#e9edf2') =>
  void p.circle(x, y, r, col, shade(col, -0.45), r * 0.24).circle(x - r * 0.28, y - r * 0.3, r * 0.34, '#ffffff');
export const gemLine = (p: P, pts: Pt[], r: number, col?: string, close = false) => {
  const q = close ? [...pts, pts[0]] : pts;
  for (let i = 0; i + 1 < q.length; i++) {
    const [a, b] = [q[i], q[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r * 2.1)));
    for (let k = 0; k < n; k++) gem(p, a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, r, col);
  }
  if (!close) gem(p, ...q[q.length - 1], r, col);
};
/** Lettering filled with rhinestones. */
export const bling = (p: P, s: string, x: number, y: number, size: number, font: FontKey, col = '#e6eaf0', pitch = 0.62) => {
  p.text(s, x, y, { font, size, color: shade(col, -0.12), stroke: shade(col, -0.5), sw: size * 0.035 });
  const t = document.createElement('canvas');
  t.width = t.height = 32;
  const g = t.getContext('2d')!;
  for (const [cx, cy] of [[8, 8], [24, 24]]) {
    g.fillStyle = shade(col, -0.35); g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
    g.fillStyle = shade(col, 0.35); g.beginPath(); g.arc(cx - 0.6, cy - 0.6, 6.2, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx - 2, cy - 2, 2.6, 0, 7); g.fill();
  }
  const c = p.ctx, k = size / 100, pat = c.createPattern(t, 'repeat')!;
  pat.setTransform(new DOMMatrix().scale((pitch * 2) / k / 32));
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.font = F[font].replace('$', '100');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = pat;
  c.fillText(s, 0, 0);
  c.restore();
};
/** Knitted-in picture: one letter per stitch, dots are left alone. */
export const stitches = (p: P, rows: string[], x: number, y: number, s: number, cols: Record<string, string>) =>
  rows.forEach((r, j) => [...r].forEach((k, i) => cols[k] && p.rect(x + (i - r.length / 2) * s, y + (j - rows.length / 2) * s, s * 1.04, s * 1.04, cols[k])));
/** The same few stitches all the way round. */
export const fairIsle = (p: P, rows: string[], y: number, s: number, cols: Record<string, string>) =>
  p.both(() => { for (let x = -60; x < 60; x += rows[0].length * s) stitches(p, rows, x + (rows[0].length * s) / 2, y + (rows.length * s) / 2, s, cols); });
export const quilt = (p: P, s: number, col: string, lw = 0.16) =>
  p.both(() => { for (let i = -90; i < 90; i += s) p.poly([[i, p.top - 5], [i + p.h + 30, p.top + p.h + 25]], undefined, col, lw, false).poly([[i + p.h + 30, p.top - 5], [i, p.top + p.h + 25]], undefined, col, lw, false); });
/** Scatter a drawing evenly over the whole piece. */
export const sprinkle = (p: P, s: number, fn: (x: number, y: number, r: number, i: number) => void) =>
  p.both(() => { let n = 0; p.tile(s, s, (x, y) => fn(x + p.rng.range(-0.12, 0.12) * s, y + p.rng.range(-0.12, 0.12) * s, p.rng.range(-0.5, 0.5), n++), true); });
const oval = (p: P, x: number, y: number, rx: number, ry: number, col: string, rot = 0, stroke?: string, lw = 0.2) => {
  const c = p.ctx;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, 7);
  c.fillStyle = col;
  c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
};
export { oval };
export const heart = (p: P, x: number, y: number, w: number, col: string, stroke?: string, lw = 3) =>
  p.path('M50 92C20 70 2 48 6 26C10 6 36 4 50 26C64 4 90 6 94 26C98 48 80 70 50 92Z', x, y, w, 100, col, stroke, lw);

// ---------- brand marks ----------
export const crown = (p: P, x: number, y: number, w: number, col: string) => {
  p.path('M6 60L2 18L26 38L50 4L74 38L98 18L94 60Z', x, y, w, [100, 60], col);
  for (const [dx, dy] of [[-0.48, -0.14], [0, -0.3], [0.48, -0.14]]) gem(p, x + dx * w, y + dy * w, w * 0.045);
};
/** Two stacked diamonds, wider than tall. */
export const umbro = (p: P, x: number, y: number, w: number, col: string) => {
  for (const [k, lw] of [[1, 0.055], [0.56, 0.05]] as const) p.poly([[x - (w / 2) * k, y], [x, y - w * 0.27 * k], [x + (w / 2) * k, y], [x, y + w * 0.27 * k]], undefined, col, w * lw);
};
export const fila = (p: P, x: number, y: number, h: number, navy = '#14264a', red = '#c8202c') => {
  // the F: red cap over a navy hook
  p.path('M22 0H92V24H30C24 24 22 28 22 34Z', x - h * 1.02, y, h * 0.72, 100, red);
  p.path('M0 100V26C0 8 8 0 22 0V36H76V60H24V100Z', x - h * 1.02, y, h * 0.72, 100, navy);
  p.text('ILA', x + h * 0.3, y + h * 0.05, { font: 'futura', size: h * 1.02, color: navy });
};
export const fBox = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w * 0.54, y - w * 0.54, w * 1.08, w * 1.08, '#f1efe9').rect(x - w / 2, y - w / 2, w, w, '#14264a').rect(x - w * 0.28, y - w * 0.32, w * 0.62, w * 0.17, '#c8202c');
  p.path('M0 100V24C0 8 10 0 24 0H40V34H88V58H40V100Z', x + w * 0.02, y + w * 0.05, w * 0.6, 100, '#ffffff');
};
export const reebokVector = (p: P, x: number, y: number, w: number, col: string) => {
  p.path('M0 34C22 32 40 24 52 14L70 0H98C82 18 50 36 16 40Z', x, y, w, [100, 44], col);
  p.path('M20 6L58 20L46 26L8 12ZM62 28L96 44H70L48 33Z', x, y, w, [100, 44], col);
};
/** Side stripe that sweeps up from the heel. */
export const formstrip = (p: P, col: string) =>
  p.front(() => p.path('M4 42C28 40 44 26 50 0H68C64 24 50 40 34 42Z', 46, 21, 92, [92, 42], col, seam(col, 0.6), 0.5));
export const volcom = (p: P, x: number, y: number, w: number, col: string, bg: string) => {
  p.path('M50 0L100 46L50 100L0 46Z', x, y, w, 100, col);
  p.path('M50 0L42 34L0 46M42 34L62 58L100 46M62 58L50 100M42 34L30 62L50 100', x, y, w, 100, undefined, bg, 6);
};
export const dcShoes = (p: P, x: number, y: number, w: number, col: string) => {
  const c = p.ctx, r = w * 0.28, D = x - w * 0.36;
  c.strokeStyle = col;
  c.lineWidth = w * 0.13;
  c.lineCap = 'butt';
  c.lineJoin = 'miter';
  c.beginPath(); c.moveTo(D, y + r); c.lineTo(D, y - r); c.arc(x - w * 0.24, y, r, -1.571, 1.571); c.closePath(); c.stroke();
  c.beginPath(); c.arc(x + w * 0.34, y, r, -0.8, 0.8, true); c.stroke();
  p.poly(Array.from({ length: 10 }, (_, i): Pt => { const a = (i * Math.PI) / 5, q = i % 2 ? w * 0.05 : w * 0.12; return [x + w * 0.38 + Math.sin(a) * q, y - Math.cos(a) * q]; }), col);
};
export const rhino = (p: P, x: number, y: number, w: number, col: string, flip = false) =>
  p.path('M3 26C6 14 18 8 32 9C42 3 56 4 64 10C70 8 74 9 78 12L80 5L84 13L90 17L94 6L97 20L99 30C99 36 95 39 90 38C84 40 78 40 74 38L71 46L72 58H63L60 45C50 48 41 47 34 44L32 58H22L21 42C15 40 11 37 9 32L5 40L2 39Z', x, y, w, [100, 60], col, undefined, 1, 0, flip);
export const hardRock = (p: P, x: number, y: number, w: number, city: string, ink: string) => {
  oval(p, x, y, w * 0.54, w * 0.46, '#e7a23a', 0, '#5a3013', w * 0.012);
  p.rect(x - w * 0.6, y - w * 0.21, w * 1.2, w * 0.36, '#e7a23a').rect(x - w * 0.6, y - w * 0.21, w * 1.2, w * 0.012, '#5a3013').rect(x - w * 0.6, y + w * 0.14, w * 1.2, w * 0.012, '#5a3013');
  p.text('Hard Rock', x, y - w * 0.11, { font: 'script', size: w * 0.29, color: '#5a3013', max: w * 1.02 }).text('CAFE', x, y + w * 0.075, { font: 'futura', size: w * 0.15, color: '#5a3013', spacing: 0.12 });
  p.text(city, x, y + w * 0.64, { font: 'futura', size: w * 0.14, color: ink, spacing: 0.06, max: w * 1.2 });
};
export const spade = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M50 2C58 26 94 40 92 64C90 82 66 84 55 70C55 82 58 92 66 98H34C42 92 45 82 45 70C34 84 10 82 8 64C6 40 42 26 50 2Z', x, y, w, 100, col);
/** Letters locked in a ring, repeated in staggered rows. */
export const ringMono = (p: P, letters: string, bg: string, fg: string, s: number) => {
  p.fill(bg);
  p.both(() => p.tile(s * 1.2, s * 1.05, (x, y) => {
    p.circle(x, y, s * 0.4, undefined, fg, s * 0.05).text(letters, x, y + s * 0.03, { font: 'futura', size: s * 0.42, color: fg, spacing: -0.04 });
    for (const [dx, dy] of [[0.6, 0]]) p.circle(x + s * dx, y + s * dy, s * 0.06, fg);
  }, true));
};
export const duck = (p: P, x: number, y: number, w: number, col: string, head = col, flip = false) => {
  p.path('M4 40C10 30 22 30 34 32C44 34 52 32 56 26L72 24C82 36 78 54 60 58C40 64 14 60 4 40Z', x, y, w, [100, 64], col, undefined, 1, 0, flip);
  p.path('M56 28C52 14 60 4 70 4C80 4 84 10 84 16L98 20C94 25 88 26 82 24C80 30 76 34 70 36Z', x, y, w, [100, 64], head, undefined, 1, 0, flip);
};
export const dooneyPatch = (p: P, x: number, y: number, w: number) => {
  oval(p, x, y, w / 2, w * 0.36, '#b5793f', 0, '#5a3217', w * 0.02);
  duck(p, x, y + w * 0.02, w * 0.34, '#5a3217');
  p.text('DOONEY & BOURKE', x, y - w * 0.21, { font: 'serif', size: w * 0.075, color: '#5a3217', max: w * 0.66 }).text('ALL-WEATHER LEATHER', x, y + w * 0.21, { font: 'serif', size: w * 0.07, color: '#5a3217', max: w * 0.62 });
};
export const oshkosh = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w / 2, y - w * 0.3, w, w * 0.6, '#f2e9cf').poly([[x - w / 2, y - w * 0.3], [x + w / 2, y - w * 0.3], [x + w / 2, y + w * 0.3], [x - w / 2, y + w * 0.3]], undefined, '#1f3b6e', w * 0.03);
  p.text('OSHKOSH', x, y - w * 0.12, { font: 'sansBold', size: w * 0.17, color: '#b8232c', max: w * 0.88 }).text("B'GOSH", x, y + w * 0.06, { font: 'sansBold', size: w * 0.15, color: '#1f3b6e' }).text('UNION MADE', x, y + w * 0.21, { font: 'narrow', size: w * 0.09, color: '#1f3b6e' });
};
/** Old goalie mask with a bill, two sticks and a disc behind it. */
export const duckMask = (p: P, x: number, y: number, w: number) => {
  const K = '#1b1b1f';
  for (const s of [1, -1]) p.poly([[x + s * w * 0.46, y - w * 0.44], [x + s * w * 0.53, y - w * 0.38], [x - s * w * 0.36, y + w * 0.36], [x - s * w * 0.62, y + w * 0.46], [x - s * w * 0.62, y + w * 0.37], [x - s * w * 0.42, y + w * 0.29]], '#c9b06a', K, w * 0.012);
  oval(p, x, y, w * 0.43, w * 0.37, '#4b2a6b', 0, K, w * 0.03);
  p.poly([[x, y - w * 0.33], [x + w * 0.36, y + w * 0.16], [x - w * 0.36, y + w * 0.16]], '#0f7f80');
  p.path('M26 52C22 20 34 2 50 2C66 2 78 20 74 52C70 60 30 60 26 52Z', x, y - w * 0.06, w * 0.56, [100, 60], '#f3f1ea', K, 3);
  for (const s of [1, -1]) p.path('M4 4C18 0 34 8 36 24C22 26 6 20 4 4Z', x + s * w * 0.066, y - w * 0.1, w * 0.1, [38, 26], K, undefined, 1, 0, s > 0);
  p.path('M28 6C36 -2 64 -2 72 6C84 12 98 12 100 22C92 34 72 40 50 40C28 40 8 34 0 22C2 12 16 12 28 6Z', x, y + w * 0.13, w * 0.66, [100, 40], '#e9c65a', K, 3);
  p.path('M6 23C26 32 74 32 94 23', x, y + w * 0.13, w * 0.66, [100, 40], undefined, K, 2.4);
  for (const s of [1, -1]) oval(p, x + s * w * 0.05, y + w * 0.065, w * 0.013, w * 0.02, K);
};
/** Rainbow over blocky mountains, 1982. */
export const skyline = (p: P, x: number, y: number, w: number, ink: string) => {
  const c = p.ctx, bands = ['#c8282e', '#e2682a', '#f0a62c', '#f2d13b', '#4a9a4e', '#2a6fb5', '#5b3d86'], s = w / 26;
  const peak = [2, 3, 5, 6, 8, 7, 9, 11, 13, 12, 10, 9, 11, 14, 16, 15, 13, 11, 12, 10, 8, 9, 7, 5, 4, 2];
  const town = [1, 1, 2, 2, 4, 3, 5, 4, 6, 6, 3, 7, 8, 5, 9, 6, 4, 7, 5, 3, 5, 2, 3, 2, 1, 1];
  c.save();
  c.beginPath();
  peak.forEach((h, i) => c.rect(x - w / 2 + i * s, y - h * s * 0.72, s * 1.03, h * s * 0.72));
  c.clip();
  bands.forEach((b, i) => p.rect(x - w / 2, y - s * 12 + i * s * 1.72, w, s * 1.76, b));
  c.restore();
  town.forEach((h, i) => p.rect(x - w / 2 + i * s, y - h * s * 0.5, s * 1.03, h * s * 0.5, ink));
};
export const swirl = (p: P, x: number, y: number, w: number, col: string) => {
  const c = p.ctx;
  c.strokeStyle = col;
  c.lineWidth = w * 0.13;
  c.lineCap = 'round';
  for (const s of [0, Math.PI]) {
    c.beginPath();
    for (let a = 0; a < 3.6; a += 0.15) { const r = w * (0.06 + a * 0.115); c.lineTo(x + Math.cos(a + s) * r, y + Math.sin(a + s) * r); }
    c.stroke();
  }
};
/** Rows of curved topstitching up a cowboy boot shaft, heel to toe picture. */
export const bootStitch = (p: P, cols: string[]) => cols.forEach((col, i) => {
  const o = i * 1.5;
  p.path('M20 2C4 8 4 16 20 21C36 16 36 8 20 2ZM20 6C12 9 12 14 20 17C28 14 28 9 20 6ZM8 1C0 7 -1 14 8 22M32 1C40 7 41 14 32 22', 21, 11.5 + o * 0.12, 40 - o * 1.6, [40, 23], undefined, col, 0.55);
});
export const wingtip = (p: P, col: string, line: string) => {
  p.path('M100 6C90 5 82 8 76 12C80 16 74 20 64 24C74 26 72 32 60 42H100Z', 50, 21, 100, [100, 42], col, line, 0.4);
  for (const k of [0, 1.3]) p.path('M70 14C76 18 70 20 62 23C70 26 70 31 58 38', 50 - k, 21, 100, [100, 42], undefined, line, 0.35);
};
export const batwingBib = (p: P, x: number, y: number, w: number, h: number, fill: string, line: string) =>
  p.poly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h * 0.36], [x, y + h / 2], [x - w / 2, y + h * 0.36]], fill, line, 0.25);

// ---------- things people embroidered, ironed on or paid extra for ----------
export const pumpkin = (p: P, x: number, y: number, w: number, face = false) => {
  p.poly([[x - w * 0.04, y - w * 0.3], [x - w * 0.02, y - w * 0.5], [x + w * 0.1, y - w * 0.52], [x + w * 0.06, y - w * 0.3]], '#4a6b2f');
  for (const [dx, r] of [[-0.3, 0.2], [0.3, 0.2], [-0.16, 0.2], [0.16, 0.2], [0, 0.17]]) oval(p, x + dx * w, y, r * w, w * 0.34, dx ? '#e07a22' : '#ee9134', 0, '#a84f12', w * 0.018);
  p.path('M0 20C16 0 34 0 46 14C32 14 20 22 0 20Z', x + w * 0.24, y - w * 0.36, w * 0.34, [46, 22], '#4a8a3a');
  if (!face) return;
  for (const s of [-1, 1]) p.poly([[x + s * w * 0.15, y - w * 0.14], [x + s * w * 0.24, y], [x + s * w * 0.07, y]], '#241509');
  p.path('M0 0L14 10L26 2L38 10L50 2L62 10L74 2L86 10L100 0C88 34 12 34 0 0Z', x, y + w * 0.14, w * 0.52, [100, 30], '#241509');
};
export const apple = (p: P, x: number, y: number, w: number, col = '#c4262e') => {
  p.path('M50 26C40 14 8 14 6 48C4 78 28 100 42 96C48 94 52 94 58 96C72 100 96 78 94 48C92 14 60 14 50 26Z', x, y, w, 100, col, shade(col, -0.4), 3);
  p.path('M50 28C48 18 50 8 56 2', x, y, w, 100, undefined, '#5a3a1e', 6).path('M56 16C62 2 78 0 88 4C84 18 68 22 56 16Z', x, y, w, 100, '#4a8a3a');
  oval(p, x - w * 0.24, y - w * 0.08, w * 0.05, w * 0.11, 'rgba(255,255,255,.6)', 0.4);
};
export const schoolhouse = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w * 0.4, y - w * 0.1, w * 0.8, w * 0.5, '#b8323a').poly([[x - w * 0.5, y - w * 0.1], [x, y - w * 0.4], [x + w * 0.5, y - w * 0.1]], '#3b4a63');
  p.rect(x - w * 0.09, y - w * 0.56, w * 0.18, w * 0.24, '#f0ead8').poly([[x - w * 0.13, y - w * 0.55], [x, y - w * 0.7], [x + w * 0.13, y - w * 0.55]], '#3b4a63').circle(x, y - w * 0.43, w * 0.05, '#e0ab35');
  p.rect(x - w * 0.09, y + w * 0.12, w * 0.18, w * 0.28, '#f0ead8');
  for (const s of [-1, 1]) p.rect(x + s * w * 0.26 - w * 0.07, y + w * 0.04, w * 0.14, w * 0.16, '#f2d98a');
};
export const pencil = (p: P, x: number, y: number, w: number, rot = 0) => {
  p.path('M10 0H78V20H10Z', x, y, w, [100, 20], '#f0b92e', undefined, 1, rot).path('M0 0H10V20H0Z', x, y, w, [100, 20], '#e58fa0', undefined, 1, rot).path('M78 0L100 10L78 20Z', x, y, w, [100, 20], '#ecd3a4', undefined, 1, rot).path('M92 6L100 10L92 14Z', x, y, w, [100, 20], '#2a2a2c', undefined, 1, rot);
};
export const candyCane = (p: P, x: number, y: number, w: number, rot = 0) => {
  p.path('M30 96V36C30 10 74 10 74 40', x, y, w, 100, undefined, '#c4262e', 18, rot).path('M30 96V36C30 10 74 10 74 40', x, y, w, 100, undefined, '#ffffff', 13, rot);
  p.path('M23 88L37 78M23 70L37 60M23 52L37 42M28 28L42 24M50 11L56 24M68 34L81 28', x, y, w, 100, undefined, '#c4262e', 6, rot);
};
export const donut = (p: P, x: number, y: number, r: number, icing: string, hole: string) => {
  p.circle(x, y, r, '#d59a55').circle(x, y, r * 0.86, icing).circle(x, y, r * 0.32, '#d59a55').circle(x, y, r * 0.25, hole);
  ['#ffffff', '#f2d13b', '#4a9ac0', '#5aa65a', '#ffffff', '#e0503f', '#f2d13b'].forEach((c, i) => p.poly([[x + Math.cos(i * 0.9) * r * 0.5, y + Math.sin(i * 0.9) * r * 0.5], [x + Math.cos(i * 0.9 + 0.22) * r * 0.68, y + Math.sin(i * 0.9 + 0.22) * r * 0.68]], undefined, c, r * 0.11, false));
};
export const pineapple = (p: P, x: number, y: number, w: number) => {
  for (const [r, l] of [[-0.7, 0.5], [0.7, 0.5], [-0.35, 0.62], [0.35, 0.62], [0, 0.7]]) p.poly([[x - w * 0.09, y - w * 0.3], [x + Math.sin(r) * w * l * 1.1, y - w * 0.3 - Math.cos(r) * w * l], [x + w * 0.09, y - w * 0.3]], r ? '#3f8a4a' : '#5aa65a');
  oval(p, x, y + w * 0.12, w * 0.34, w * 0.46, '#eab038', 0, '#a86a1c', w * 0.04);
  for (const k of [-0.2, 0, 0.2]) p.poly([[x - w * 0.24, y + w * (0.12 + k - 0.14)], [x + w * 0.24, y + w * (0.12 + k + 0.14)]], undefined, '#a86a1c', w * 0.03, false).poly([[x + w * 0.24, y + w * (0.12 + k - 0.14)], [x - w * 0.24, y + w * (0.12 + k + 0.14)]], undefined, '#a86a1c', w * 0.03, false);
};
export const daisy = (p: P, x: number, y: number, r: number, petal = '#fbf8ee', eye = '#eab038', n = 9) => {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; oval(p, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.4, r * 0.18, petal, a); }
  p.circle(x, y, r * 0.3, eye);
};
/** Rounds of crochet seen from above or the side. */
export const granny = (p: P, x: number, y: number, r: number, cols: string[]) =>
  cols.forEach((c, i) => {
    const q = r * (1 - i / cols.length), n = 12;
    for (let k = 0; k < n; k++) p.circle(x + Math.cos((k / n) * 6.283) * q * 0.82, y + Math.sin((k / n) * 6.283) * q * 0.82, q * 0.24, c, shade(c, -0.3), r * 0.02);
    p.circle(x, y, q * 0.72, c);
  });
/** A pear-shaped little organ in a sweatband, going for it. */
export const gallbladder = (p: P, x: number, y: number, w: number) => {
  const line = '#2c4a1c';
  p.path('M36 78L18 92M62 80L74 98M26 52L8 44M76 50L94 56', x, y, w, 100, undefined, line, 5);
  p.path('M4 86L22 92L20 100L0 98ZM68 94L92 94L94 102H68Z', x, y, w, 100, '#e0503f', line, 1.6);
  p.path('M52 6C58 0 66 4 64 14C62 22 76 30 78 50C80 74 66 86 50 86C32 86 20 72 24 50C27 30 46 28 48 16Z', x, y, w, 100, '#8ab63c', line, 3);
  p.path('M30 36C44 30 62 30 74 38L76 46C62 38 42 38 27 45Z', x, y, w, 100, '#ffffff', line, 1.6);
  for (const s of [-1, 1]) oval(p, x + s * w * 0.09 + w * 0.02, y + w * 0.02, w * 0.055, w * 0.075, '#fff', 0, line, w * 0.012), p.circle(x + s * w * 0.09 + w * 0.035, y + w * 0.03, w * 0.028, '#1c1c1c');
  p.path('M40 64Q52 78 66 62', x, y, w, 100, '#7a2130', line, 2.4);
  p.path('M84 26Q90 22 88 16Q94 22 92 28Q88 32 84 26ZM14 26Q10 20 14 14Q18 22 18 26Q16 30 14 26Z', x, y, w, 100, '#6fb3d9');
};
export const vhs = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w / 2, y - w * 0.29, w, w * 0.58, '#1f2023').rect(x - w * 0.42, y - w * 0.22, w * 0.84, w * 0.3, '#e9e4d6');
  for (const s of [-1, 1]) p.circle(x + s * w * 0.2, y - w * 0.07, w * 0.1, '#1f2023').circle(x + s * w * 0.2, y - w * 0.07, w * 0.045, '#e9e4d6');
  p.rect(x - w * 0.42, y + w * 0.13, w * 0.84, w * 0.08, '#d8463a');
};
export const barn = (p: P, x: number, y: number, w: number, col: string, trim: string) => {
  p.poly([[x - w / 2, y + w * 0.4], [x - w / 2, y - w * 0.06], [x - w * 0.34, y - w * 0.3], [x, y - w * 0.44], [x + w * 0.34, y - w * 0.3], [x + w / 2, y - w * 0.06], [x + w / 2, y + w * 0.4]], col, trim, w * 0.04);
  p.poly([[x - w * 0.18, y + w * 0.4], [x - w * 0.18, y + w * 0.02], [x + w * 0.18, y + w * 0.02], [x + w * 0.18, y + w * 0.4]], undefined, trim, w * 0.035);
  p.poly([[x - w * 0.18, y + w * 0.02], [x + w * 0.18, y + w * 0.4]], undefined, trim, w * 0.03, false).poly([[x + w * 0.18, y + w * 0.02], [x - w * 0.18, y + w * 0.4]], undefined, trim, w * 0.03, false);
};
export const moose = (p: P, x: number, y: number, w: number, col: string) => {
  p.path('M40 40C30 38 24 30 22 20C14 24 4 20 0 6C6 12 10 10 12 4C16 12 20 10 22 6C28 18 34 26 44 28H56C66 26 72 18 78 6C80 10 84 12 88 4C90 10 94 12 100 6C96 20 86 24 78 20C76 30 70 38 60 40Z', x, y - w * 0.18, w, [100, 44], col);
  p.path('M38 30H62L66 46L62 60C66 74 60 88 50 88C40 88 34 74 38 60L34 46ZM36 38L22 36L30 46ZM64 38L78 36L70 46Z', x, y + w * 0.08, w * 0.9, 100, col);
};
export const eiffel = (p: P, x: number, y: number, h: number, col: string) => {
  p.path('M29 0H33L35 34L40 62L56 100H44C42 88 38 84 31 84C24 84 20 88 18 100H6L22 62L27 34Z', x, y, h * 0.62, [62, 100], col);
  p.path('M20 36H42M14 64H48', x, y, h * 0.62, [62, 100], undefined, col, 4);
};
/** Shield with laurels, for club and office blazers. */
export const crest = (p: P, x: number, y: number, w: number, bg: string, fg: string, top: string) => {
  p.path('M6 6C24 12 36 8 50 0C64 8 76 12 94 6C100 50 84 82 50 100C16 82 0 50 6 6Z', x, y, w, 100, bg, fg, 4);
  p.path('M30 58V40L50 24L70 40V58H56V46H44V58Z', x, y, w, 100, fg).text(top, x, y + w * 0.2, { font: 'serif', size: w * 0.15, color: fg, max: w * 0.7 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) oval(p, x + s * w * (0.6 + i * 0.015), y - w * 0.2 + i * w * 0.18, w * 0.05, w * 0.1, fg, s * 0.5);
};
export const liftTicket = (p: P, x: number, y: number, col: string, a: string, b: string, rot = 0) => {
  const c = p.ctx;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  p.poly([[-1.2, -3.6], [0, -6], [1.2, -3.6]], undefined, '#b9bcc2', 0.25, false).rect(-2.7, -3.6, 5.4, 8, col).rect(-2.7, -3.6, 5.4, 2.2, '#22304f');
  p.text(a, 0, -2.4, { font: 'cond', size: 1.5, color: '#fff', max: 5 }).text(b, 0, 0.2, { font: 'cond', size: 2.2, color: '#22304f', max: 5 });
  for (let i = 0; i < 10; i++) p.rect(-2.2 + i * 0.45, 2, i % 3 ? 0.18 : 0.3, 1.8, '#222');
  c.restore();
};
/** Sixteen-hole lace edge along a line. */
export const lace = (p: P, x0: number, x1: number, y: number, r: number, col: string) => {
  p.rect(x0, y - r * 1.1, x1 - x0, r * 1.1, col);
  for (let x = x0 + r; x < x1; x += r * 1.8) p.circle(x, y, r, col).circle(x, y + r * 0.25, r * 0.28, seam(col, 0.6)).circle(x + r * 0.9, y - r * 0.6, r * 0.16, seam(col, 0.6));
};
export const REINDEER = [
  'h...h.....h...h', 'h.h.h.....h.h.h', 'hhh.h.....h.hhh', '..hhh.....hhh..', '....hh...hh....', '.....h...h.....',
  '.bb..bbbbb..bb.', '..bbbbbbbbbbb..', '...bbbbbbbbb...', '...bbkbbbkbb...', '...bbkbbbkbb...', '...bbbbbbbbb...', '....bblllbb....', '....blrrrlb....', '....llrrrll....', '....llrrrll....', '.....lllll.....', '......lll......',
];
export const FLAKE = ['...w...w...', '...ww.ww...', '....w.w....', 'ww..www..ww', '.wwww.wwww.', '..ww.w.ww..', '.wwww.wwww.', 'ww..www..ww', '....w.w....', '...ww.ww...', '...w...w...'];
export const TREE = ['...g...', '..ggg..', '..ggg..', '.ggggg.', '..ggg..', '.ggggg.', 'ggggggg', '...t...'];
/** Eight-petal rose from a Setesdal yoke. */
export const ROSE = ['.....w.....', 'ww..www..ww', 'www.www.www', '.www.w.www.', '..ww...ww..', 'www..w..www', '..ww...ww..', '.www.w.www.', 'www.www.www', 'ww..www..ww', '.....w.....'];
export type { Box };
