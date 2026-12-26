export type RGB = [number, number, number];
export const rgb = (h: string): RGB => {
  const s = h.slice(1);
  const f = s.length === 3 ? [...s].map((c) => c + c).join('') : s;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as RGB;
};
export const hex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** t in -1..1: towards black or white */
export const shade = (h: string, t: number) => hex(rgb(h).map((v) => (t < 0 ? v * (1 + t) : v + (255 - v) * t)));
export const mix = (a: string, b: string, t: number) => {
  const x = rgb(a), y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};
export const lum = (h: string) => {
  const [r, g, b] = rgb(h);
  return (0.3 * r + 0.59 * g + 0.11 * b) / 255;
};
/** a line colour that shows on the given cloth */
export const seam = (h: string, a = 0.38) => (lum(h) > 0.22 ? `rgba(0,0,0,${a * 0.75})` : `rgba(255,255,255,${a * 0.5})`);
