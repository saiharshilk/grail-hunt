import { shade } from './color';
import type { Painter } from './painter';

type P = Painter;
export const ovalD = (p: P, x: number, y: number, w: number, bg = '#c8102e', fg = '#ffffff') => {
  p.path('M0 25C0 10 18 0 50 0S100 10 100 25 82 50 50 50 0 40 0 25Z', x, y, w, [100, 50], bg, fg, 3);
  p.text('D', x, y + w * 0.012, { font: 'sansBold', size: w * 0.34, color: fg });
};
/** A heart over a capital A. */
export const amiHeart = (p: P, x: number, y: number, w: number, col = '#b5202c') => {
  p.path('M50 100L18 200H34L42 172H66L74 200H92L60 100ZM54 126L62 158H46ZM55 92C18 66 12 40 24 26C36 14 50 22 55 36C60 22 74 14 86 26C98 40 92 66 55 92Z', x, y, w, [110, 200], col);
};
export const foxHead = (p: P, x: number, y: number, w: number) => {
  p.path('M8 0L34 26H66L92 0L96 52L50 100L4 52Z', x, y, w, [100, 100], '#d9702a');
  p.path('M4 52L34 58L50 100ZM96 52L66 58L50 100Z', x, y, w, [100, 100], '#f6efe0');
  p.path('M44 90L56 90L50 100ZM26 48L40 54L28 56ZM74 48L60 54L72 56Z', x, y, w, [100, 100], '#1b1b1d');
};
export const butterfly = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M50 40C40 10 14 0 4 8C-2 22 12 44 40 46C20 50 14 66 24 76C36 82 46 66 50 54C54 66 64 82 76 76C86 66 80 50 60 46C88 44 102 22 96 8C86 0 60 10 50 40ZM48 34L40 18M52 34L60 18', x, y, w, [100, 80], col, col, 1.5);
export const guitar = (p: P, x: number, y: number, h: number, body: string, ink: string, rot = 0.35) => {
  const g = p.ctx;
  g.save(); g.translate(x, y); g.rotate(rot);
  p.path('M20 0H34V14H31V110C44 108 52 116 50 128C48 136 46 140 52 150C60 168 46 186 27 186S-6 168 2 150C8 140 6 136 4 128C2 116 10 108 23 110V14H20Z', 0, 0, h * 0.32, [54, 186], body, ink, 2.4);
  p.circle(0, h * 0.24, h * 0.045, ink);
  g.restore();
};
/** Clay court, net and an orange tree. */
export const tennis = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w / 2, y - w * 0.34, w, w * 0.4, '#a9d3e4').rect(x - w / 2, y + w * 0.06, w, w * 0.34, '#d9774a');
  p.circle(x + w * 0.24, y - w * 0.16, w * 0.09, '#f2c14a');
  p.poly([[x - w * 0.5, y + w * 0.06], [x - w * 0.24, y - w * 0.1], [x, y + w * 0.06]], '#5f8f6a').poly([[x - w * 0.1, y + w * 0.06], [x + w * 0.22, y - w * 0.07], [x + w * 0.5, y + w * 0.06]], '#7fae7c');
  p.rect(x - w * 0.42, y + w * 0.13, w * 0.84, w * 0.012, '#fff').rect(x - w * 0.36, y + w * 0.3, w * 0.72, w * 0.012, '#fff').rect(x - w * 0.008, y + w * 0.13, w * 0.016, w * 0.17, '#fff');
  p.rect(x - w * 0.46, y + w * 0.17, w * 0.92, w * 0.05, '#ffffffaa');
  for (const k of [-1, 1]) { p.rect(x + k * w * 0.4 - w * 0.012, y - w * 0.1, w * 0.024, w * 0.2, '#6b4a2e').circle(x + k * w * 0.4, y - w * 0.14, w * 0.085, '#2f6b45'); for (let i = 0; i < 4; i++) p.circle(x + k * w * 0.4 + Math.cos(i * 1.7) * w * 0.05, y - w * 0.14 + Math.sin(i * 1.7) * w * 0.05, w * 0.014, '#f0842a'); }
};
export const guessTri = (p: P, x: number, y: number, w: number, bg = '#f1efe8', ink = '#c8202e') => {
  p.poly([[x - w / 2, y - w * 0.4], [x + w / 2, y - w * 0.4], [x, y + w * 0.46]], bg, ink, w * 0.05);
  p.text('GUESS', x, y - w * 0.2, { font: 'futura', size: w * 0.2, color: ink }).text('?', x, y + w * 0.1, { font: 'futura', size: w * 0.32, color: ink });
};
export const medallion = (p: P, x: number, y: number, r: number, col: string) => {
  p.circle(x, y, r, undefined, col, r * 0.14);
  for (const k of [0, Math.PI]) p.path('M0 0H60V14H37V80H23V14H0Z', x, y + (k ? r * 0.3 : -r * 0.3), r * 0.95, [60, 80], col, undefined, 1, k);
};
/** Two people sitting back to back. */
export const omini = (p: P, x: number, y: number, w: number, col: string) => {
  for (const k of [-1, 1]) p.circle(x + k * w * 0.16, y - w * 0.3, w * 0.085, col).path('M0 0C10 14 12 40 14 60L60 74L58 86L4 80L0 60Z', x + k * w * 0.26, y + w * 0.05, w * 0.48, [60, 86], col, undefined, 1, 0, k < 0);
};
export const ellesseBall = (p: P, x: number, y: number, w: number) => {
  p.path('M0 50A50 50 0 0 1 100 50Z', x, y, w, [100, 50], '#d8501e').path('M14 50A36 36 0 0 1 86 50Z', x, y + w * 0.07, w * 0.72, [100, 50], '#f0a02a');
};
export const goldenStar = (p: P, col: string, edge: string) =>
  p.path('M50 0L64 34L100 38L72 60L80 98L50 78L16 100L28 62L0 40L36 34Z', 47, 27, 30, [100, 100], col, edge, 2);
export const smileyG = (p: P, x: number, y: number, r: number) => {
  p.circle(x, y, r, '#f2d13b', shade('#f2d13b', -0.4), r * 0.05);
  for (const k of [-1, 1]) p.circle(x + k * r * 0.34, y - r * 0.24, r * 0.1, '#1b1b1d');
  p.path('M0 0C12 26 48 26 60 0', x, y + r * 0.34, r * 1.1, [60, 26], undefined, '#1b1b1d', 5);
};
