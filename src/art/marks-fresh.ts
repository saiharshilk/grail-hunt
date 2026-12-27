import { mix, shade } from './color';
import { inPanel, panel } from './marks-street';
import type { Painter } from './painter';

type P = Painter;
const FULL: [number, number] = [100, 42];
/** A line drawn across the whole side of a shoe, in shoe space. */
export const ln = (p: P, d: string, col: string, w = 0.8) => p.path(d, 50, 21, 100, FULL, undefined, col, w);
/** Usual shoe pieces, heel at x 0 and toe at 100. */
export const Z = {
  toe: 'M76 0H100V42H84C82 30 80 14 76 0Z', guard: 'M100 20C90 18 82 27 74 34C69 38 66 42 62 42H100Z', heel: 'M0 0H9C8 12 12 22 20 28C22 34 22 40 22 42H0Z',
  eye: 'M36 0H70V7C62 11 54 17 47 27L38 25C40 17 38 11 36 7Z', tab: 'M0 0H9C9 8 10 14 13 18L0 20Z', foxing: 'M0 30C14 28 26 34 40 36C58 38 70 34 80 28C88 23 96 22 100 23V42H0Z', saddle: 'M34 12C40 22 40 32 36 42H60C56 30 54 20 58 8Z',
};
/** Open mesh. */
export const mesh = (p: P, s = 1.2, a = '38') => p.tile(s, s, (x, y) => { p.circle(x, y, s * 0.2, `#000000${a}`); }, true);
/** Colour running from the top line down to the sole. */
export const fadeDown = (p: P, a: string, b: string, n = 14) => { for (let i = 0; i < n; i++) p.rect(0, (42 * i) / n, 100, 42 / n + 0.2, mix(a, b, i / (n - 1))); };
export const fadeAlong = (p: P, cols: string[], n = 40) => { for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * (cols.length - 1), k = Math.min(cols.length - 2, Math.floor(t)); p.rect((100 * i) / n, 0, 100 / n + 0.3, 42, mix(cols[k], cols[k + 1], t - k)); } };
/** The crossed tiger stripes both ASICS and Onitsuka use. */
export const tigerStripes = (p: P, col: string, lw = 1.7) => { for (const d of ['M33 40C44 34 52 22 57 8', 'M42 41C52 34 60 24 66 12', 'M20 30C36 26 54 24 72 30', 'M24 35C38 32 52 31 66 35']) ln(p, d, col, lw); };
export const threeBars = (p: P, col: string, x = 42) => { for (let i = 0; i < 3; i++) p.poly([[x + i * 6, 41], [x + 3.4 + i * 6, 41], [x + 14 + i * 5, 8 - i], [x + 10.6 + i * 5, 8 - i]], col, shade(col, -0.3), 0.2); };
export const pumaStripe = (p: P, col: string) => panel(p, 'M16 42C24 30 40 22 56 14C62 11 66 7 68 3L73 5C70 12 66 18 58 23C46 30 34 34 30 42Z', col);
export const hokaWing = (p: P, x: number, y: number, w: number, col: string) => p.path('M0 30C16 22 30 10 44 0C44 12 40 18 34 24C46 20 58 10 70 2C68 18 58 28 44 34C30 38 14 36 0 30Z', x, y, w, [70, 38], col);
export const onMark = (p: P, x: number, y: number, w: number, col: string) => p.path('M20 44A20 20 0 1 1 46 32M52 44V22C52 10 72 10 72 22V44', x, y, w, [76, 48], undefined, col, 9);
export const sauconyWave = (p: P, col: string, dot: string) => { ln(p, 'M18 34C30 38 40 32 48 25C58 16 70 14 80 22', col, 2.6); ln(p, 'M22 40C36 40 44 36 52 30C60 24 70 22 78 28', col, 1.7); for (const [x, y] of [[46, 34], [54, 28.6], [62, 25.4]]) p.circle(x, y, 1.1, dot); };
export const brooksV = (p: P, col: string) => ln(p, 'M30 14C42 20 48 28 50 36C58 26 70 18 84 18', col, 2.4);
export const mizunoBird = (p: P, col: string) => p.path('M0 24C20 26 38 18 52 6C60 0 76 0 92 6C76 8 66 14 58 22C48 32 28 36 0 24Z', 46, 27, 44, [92, 34], col);
export const carbon = (p: P, d: string) => inPanel(p, d, () => p.tile(1.6, 1.6, (x, y, i, j) => { p.rect(x - 0.8, y - 0.8, 1.6, 1.6, (i + j) % 2 ? '#2c2d31' : '#17181a'); }));
/** The bomb with the raised eyebrow. */
export const adamBomb = (p: P, x: number, y: number, r: number, body = '#1b1b1d', ink = '#ffffff') => {
  p.poly([[x + r * 0.45, y - r * 0.8], [x + r * 0.95, y - r * 1.35]], undefined, '#8a6a3a', r * 0.14, false);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; p.poly([[x + r + Math.cos(a) * r * 0.12, y - r * 1.4 + Math.sin(a) * r * 0.12], [x + r + Math.cos(a) * r * 0.42, y - r * 1.4 + Math.sin(a) * r * 0.42]], undefined, i % 2 ? '#e8702a' : '#f2c81e', r * 0.1, false); }
  p.circle(x, y, r, body, ink, r * 0.06);
  for (const k of [-1, 1]) p.poly([[x + k * r * 0.62, y - r * 0.38], [x + k * r * 0.12, y - r * 0.12], [x + k * r * 0.2, y + r * 0.14], [x + k * r * 0.6, y + r * 0.08]], ink).circle(x + k * r * 0.34, y - r * 0.05, r * 0.08, body);
  p.path('M0 0C20 26 60 26 80 0C64 40 16 40 0 0Z', x, y + r * 0.42, r * 1.1, [80, 34], ink);
};
export const kanken = (p: P, x: number, y: number, r: number, col: string) => {
  p.circle(x, y, r, '#f1ede2', col, r * 0.12);
  p.path('M10 60C20 30 50 20 70 30C84 38 90 56 80 70C70 82 50 82 44 70C56 74 68 66 62 54C54 42 30 48 26 68Z', x, y, r * 1.25, [100, 100], col);
};
/** Trout, seen from the side, with mountains on its flank. */
export const trout = (p: P, x: number, y: number, w: number) => {
  p.path('M0 30C24 4 90 0 134 24L160 8L154 32L160 54L134 38C92 62 24 56 0 30Z', x, y, w, [160, 60], '#7c8f55', '#22261a', 2);
  p.path('M14 32L34 18L46 28L62 12L82 30L98 20L122 32C90 48 40 46 14 32Z', x - w * 0.06, y + w * 0.02, w * 0.68, [136, 50], '#d9764a');
  p.circle(x - w * 0.4, y - w * 0.015, w * 0.022, '#111');
};
