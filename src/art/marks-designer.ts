/** Logos, prints and hardware for the designer pack, drawn in centimetres with the Painter. */
import { mix, shade } from './color';
import { chromeCross, rose, skull } from './marks';
import type { Painter } from './painter';

type P = Painter;
type Pt = [number, number];

// ---------- cloth and leather ----------
/** Outlines pattern pieces, for braid, piping and grosgrain. Pieces a shape does not have are skipped. */
export const edge = (p: P, names: string[], col: string, lw = 0.6) =>
  p.both(() => names.forEach((n) => p.piece(n).forEach((q) => p.poly(q, undefined, col, lw))));
/** Runs once per pattern piece with its centre and size, so trims land wherever the pockets really are. */
export const onPieces = (p: P, names: string[], fn: (x: number, y: number, w: number, h: number) => void) =>
  p.front(() => names.forEach((n) => p.piece(n).forEach((q) => {
    const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    fn(x0 + w / 2, y0 + h / 2, w, h);
  })));
/** Puffed diamond quilting. */
export const quilt = (p: P, col: string, s = 4) => {
  p.fill(col);
  p.both(() => p.tile(s, s, (x, y) => {
    const cx = x + s / 2, cy = y + s / 2, g = p.ctx.createRadialGradient(cx - s * 0.1, cy - s * 0.14, 0, cx, cy, s * 0.56);
    g.addColorStop(0, shade(col, 0.2));
    g.addColorStop(0.55, col);
    g.addColorStop(1, shade(col, -0.42));
    p.ctx.fillStyle = g;
    p.ctx.beginPath();
    p.ctx.moveTo(cx, cy - s / 2);
    for (const [a, b] of [[0.5, 0], [0, 0.5], [-0.5, 0]]) p.ctx.lineTo(cx + a * s, cy + b * s);
    p.ctx.fill();
  }));
  p.both(() => p.tile(s, s, (x, y) => {
    const cx = x + s, cy = y + s, g = p.ctx.createRadialGradient(cx - s * 0.1, cy - s * 0.14, 0, cx, cy, s * 0.56);
    g.addColorStop(0, shade(col, 0.2));
    g.addColorStop(0.55, col);
    g.addColorStop(1, shade(col, -0.42));
    p.ctx.fillStyle = g;
    p.ctx.beginPath();
    p.ctx.moveTo(cx, cy - s / 2);
    for (const [a, b] of [[0.5, 0], [0, 0.5], [-0.5, 0]]) p.ctx.lineTo(cx + a * s, cy + b * s);
    p.ctx.fill();
  }));
};
/** Flecked boucle: short yarn ends in every colour, crossed by a loose check. */
export const tweed = (p: P, cols: string[], line: string) => {
  p.fill(cols[0]);
  p.both(() => {
    const r = p.rng;
    for (let y = p.top; y < p.top + p.h; y += 0.62) for (let x = -p.w / 2; x < p.w / 2; x += 0.95) if (r.chance(0.72)) p.rect(x + r.next() * 0.4, y + r.next() * 0.3, r.range(0.35, 0.95), r.range(0.2, 0.42), r.pick(cols));
    for (let o = -60; o < 110; o += 3.6) for (let k = -60; k < 110; k += 0.8) {
      p.rect(o, k, 0.3, 0.5, line);
      p.rect(k, o, 0.5, 0.3, line);
    }
  });
};
/** Long brushed hairs over a knit. */
export const mohair = (p: P, n = 2600, a = 0.2) =>
  p.both(() => {
    const c = p.ctx, r = p.rng;
    c.lineWidth = 0.07;
    for (let i = 0; i < n; i++) {
      const x = -p.w / 2 + r.next() * p.w, y = p.top + r.next() * p.h, t = r.next() * 6.28, L = r.range(0.7, 1.9);
      c.strokeStyle = i % 3 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.7})`;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(t) * L * 0.6, y + Math.sin(t) * L * 0.6 - 0.2, x + Math.cos(t + 0.5) * L, y + Math.sin(t + 0.5) * L);
      c.stroke();
    }
  });
/** Uneven knitted stripes on body and arms: colour, width, colour, width... */
export const knitStripes = (p: P, bands: [string, number][]) => {
  const run = (from: number, to: number, x: number, w: number) => {
    for (let y = from, i = 0; y < to; i++) {
      const [col, h] = bands[i % bands.length];
      p.rect(x, y, w, h + 0.05, col);
      y += h;
    }
  };
  p.both(() => run(p.top, p.top + p.h, -100, 200));
  p.onSleeves((_, L) => run(-14, L + 6, -20, 40));
};
/** Space-dyed zigzag knit. */
export const zigzag = (p: P, cols: string[], amp = 2, period = 5.2, lw = 1.1) => {
  p.fill(cols[0]);
  p.both(() => {
    const c = p.ctx;
    c.lineJoin = 'miter';
    let i = 0;
    for (let y = p.top - amp; y < p.top + p.h + amp; y += lw * 0.94, i++) {
      c.beginPath();
      for (let k = 0, x = -p.w / 2 - period; x < p.w / 2 + period; x += period / 2, k++) c.lineTo(x, y + (k % 2 ? -amp : amp));
      c.strokeStyle = cols[i % cols.length];
      c.lineWidth = lw;
      c.stroke();
    }
    for (let x = -p.w / 2; x < p.w / 2; x += 0.42) p.rect(x, p.top, 0.12, p.h, 'rgba(0,0,0,.1)');
  });
};
export const splatter = (p: P, cols: string[], n = 160, big = 1.1) =>
  p.both(() => {
    const r = p.rng;
    for (let i = 0; i < n; i++) {
      const x = r.range(-27, 27), y = p.top + r.next() * p.h, q = r.next() ** 4 * big + 0.1, col = r.pick(cols);
      p.circle(x, y, q, col);
      if (q > 0.4) for (let k = 0; k < 5; k++) p.circle(x + r.gauss() * q * 1.6, y + r.gauss() * q * 1.6, q * r.range(0.1, 0.3), col);
      if (r.chance(0.12)) p.poly([[x, y], [x + r.gauss() * 2, y + r.range(1, 5)]], undefined, col, 0.16, false);
    }
  });
/** Haymarket check in any colours. */
export const haymarket = (p: P, bg: string, pale: string, ink: string, red: string, s = 11) => {
  p.fill(bg);
  p.both(() => {
    const c = p.ctx;
    for (const d of [0, 1]) for (let o = -66; o < 130; o += s) {
      const band = (at: number, w: number, col: string, a: number) => {
        c.globalAlpha = a;
        d ? p.rect(-60, o + at, 200, w, col) : p.rect(o + at, p.top, w, p.h, col);
      };
      band(0, s * 0.355, pale, 0.55);
      for (const k of [0, 0.132, 0.264]) band(k * s, s * 0.09, ink, 0.6);
      band(s * 0.645, s * 0.03, red, 0.85);
    }
    c.globalAlpha = 1;
  });
};
export const fringe = (p: P, bg: string, cols: string[], y = 27.4) =>
  p.both(() => {
    const y0 = p.top + p.h;
    p.rect(-60, y, 120, 20, shade(bg, -0.35));
    for (let x = -12; x < 12; x += 0.34) p.rect(x, y, 0.24, y0 - y, p.rng.pick(cols));
  });

// ---------- all-over prints ----------
/** The Christian Dior Daily, set in columns. */
export const newsprint = (p: P, paper: string, ink: string, heads: string[]) => {
  p.fill(paper);
  p.both(() => {
    const r = p.rng, W = 8.4;
    for (let x = -p.w / 2 - 2, k = 0; x < p.w / 2; x += W, k++) {
      let y = p.top + (k % 2) * -4;
      while (y < p.top + p.h) {
        const kind = r.next(), cx = x + W / 2;
        if (kind < 0.42) {
          const font = r.pick(['black', 'didone', 'cond', 'serif'] as const), h = r.range(2, 3.4);
          p.text(r.pick(heads), cx, y + h * 0.6, { font, size: h, color: ink, max: W - 0.7 });
          y += h * 1.15;
          p.rect(x + 0.3, y, W - 0.6, 0.12, ink);
          y += 0.5;
        } else if (kind < 0.56) {
          const h = r.range(5, 7);
          p.rect(x + 0.4, y, W - 0.8, h, mix(paper, ink, 0.35));
          p.poly([[cx - 2.4, y + h], [cx - 1.2, y + h * 0.5], [cx + 1.2, y + h * 0.5], [cx + 2.4, y + h]], ink).circle(cx, y + h * 0.36, 0.95, mix(paper, ink, 0.12)).poly([[cx - 2, y + h * 0.24], [cx + 2, y + h * 0.18], [cx + 0.8, y + 0.6], [cx - 0.9, y + 0.7]], ink);
          y += h + 0.6;
        }
        const lines = r.int(5, 12);
        for (let i = 0; i < lines; i++, y += 0.52) for (const s of [0, 1]) p.rect(x + 0.35 + s * (W / 2 - 0.1), y, (W / 2 - 0.65) * (i === lines - 1 ? 0.5 : r.range(0.88, 1)), 0.2, mix(paper, ink, 0.62));
        y += 0.6;
      }
      p.rect(x, p.top, 0.09, p.h, mix(paper, ink, 0.5));
    }
  });
};
/** Handwritten verse wrapping the whole garment. */
export const verse = (p: P, lines: string[], col: string, size = 3.4, step = 4.1) =>
  p.both(() => {
    let i = p.rng.int(0, lines.length - 1);
    for (let y = 7; y < p.top + p.h; y += step, i++) p.text(`${lines[i % lines.length]}  ${lines[(i + 3) % lines.length]}  ${lines[(i + 5) % lines.length]}`, -30 - (i % 4) * 5, y, { font: 'hand', size, color: col, align: 'left', sx: 1.1 });
  });
const scroll = (p: P, x: number, y: number, w: number, col: string, line: string, flip = false, rot = 0) => {
  p.path('M4 92C2 58 20 30 52 26C78 24 92 42 84 58C78 70 60 68 58 56C56 48 64 44 68 50C74 42 58 34 46 44C32 56 38 82 62 86C40 98 14 84 4 92Z', x, y, w, 100, col, line, 2, rot, flip);
  p.path('M22 48C10 40 6 24 14 8C26 16 34 28 32 38ZM46 26C44 14 52 4 66 2C66 14 60 22 54 25ZM76 32C82 22 92 20 99 24C94 34 88 38 82 38ZM12 72C2 70 -2 60 0 52C10 54 16 62 17 68Z', x, y, w, 100, col, line, 2, rot, flip);
};
/** Gold acanthus scrolls mirrored left and right, the way the silk shirts run. */
export const barocco = (p: P, bg: string, gold: string, s = 13) => {
  p.fill(bg);
  const line = shade(gold, -0.6), hi = shade(gold, 0.4);
  p.both(() => {
    p.tile(s * 2, s * 1.5, (x, y) => {
      for (const f of [false, true]) {
        const k = f ? 1 : -1, cx = x + s;
        scroll(p, cx + k * s * 0.5, y + s * 0.5, s * 0.92, gold, line, f);
        scroll(p, cx + k * s * 0.46, y + s * 1.16, s * 0.56, gold, line, !f, k * 0.5);
        p.path('M20 60C16 44 28 34 48 32', cx + k * s * 0.5, y + s * 0.5, s * 0.92, 100, undefined, hi, 3, 0, f);
      }
      p.path('M50 0C62 16 62 30 50 44C38 30 38 16 50 0ZM50 40C70 38 84 48 90 64C72 66 58 58 50 44C42 58 28 66 10 64C16 48 30 38 50 40ZM50 56C58 70 58 86 50 100C42 86 42 70 50 56Z', x + s, y + s * 0.98, s * 0.42, 100, gold, line, 3);
    });
  });
};
export const greekKey = (p: P, x: number, y: number, w: number, s: number, col: string) => {
  const c = p.ctx;
  c.beginPath();
  for (let k = x; k < x + w; k += s * 1.25) for (const [a, b] of [[0, 1], [0, 0], [1, 0], [1, 0.72], [0.42, 0.72], [0.42, 0.36], [0.68, 0.36]] as Pt[]) (a === 0 && b === 1 ? c.moveTo : c.lineTo).call(c, k + a * s, y + b * s);
  c.moveTo(x, y + s);
  c.lineTo(x + w, y + s);
  c.strokeStyle = col;
  c.lineWidth = s * 0.15;
  c.stroke();
};
export const medusa = (p: P, x: number, y: number, r: number, gold: string, dark: string) => {
  p.circle(x, y, r, dark, gold, r * 0.1).circle(x, y, r * 0.8, undefined, gold, r * 0.05);
  for (let i = 0; i < 24; i++) p.rect(x + Math.cos(i * 0.262) * r * 0.88 - r * 0.04, y + Math.sin(i * 0.262) * r * 0.88 - r * 0.04, r * 0.08, r * 0.08, gold);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 0.86 + i * 0.407;
    p.path('M10 50C10 10 60 0 70 30C76 50 50 60 44 44', x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.44, [80, 60], undefined, gold, 13, a);
  }
  p.path('M50 0C80 0 90 24 84 50C78 78 64 98 50 98C36 98 22 78 16 50C10 24 20 0 50 0Z', x, y + r * 0.08, r * 0.72, 100, gold);
  p.path('M26 42C32 34 40 36 44 42C38 48 30 48 26 42ZM74 42C68 34 60 36 56 42C62 48 70 48 74 42ZM22 32C30 24 40 26 46 34L44 36C38 30 30 30 24 35ZM78 32C70 24 60 26 54 34L56 36C62 30 70 30 76 35ZM46 42L44 62H56L54 42ZM36 74C44 68 56 68 64 74C56 82 44 82 36 74Z', x, y + r * 0.08, r * 0.72, 100, dark);
};
/** Oil-painted roses in a wicker of dark leaves, after Fantin-Latour. */
export const stillLife = (p: P, x: number, y: number, w: number, h: number) => {
  const r = p.rng, c = p.ctx;
  p.clip([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], () => {
    const g = c.createLinearGradient(x - w / 2, y - h / 2, x + w / 2, y + h / 2);
    g.addColorStop(0, '#8d8372');
    g.addColorStop(1, '#4f463c');
    c.fillStyle = g;
    c.fillRect(x - w / 2, y - h / 2, w, h);
    p.poly([[x - w * 0.3, y + h * 0.22], [x + w * 0.3, y + h * 0.22], [x + w * 0.22, y + h * 0.44], [x - w * 0.22, y + h * 0.44]], '#7a5a34', '#4a3218', 0.3);
    for (let i = 0; i < 10; i++) p.poly([[x - w * 0.28 + i * w * 0.062, y + h * 0.22], [x - w * 0.2 + i * w * 0.046, y + h * 0.44]], undefined, '#b08a52', 0.22, false);
    for (let i = 0; i < 46; i++) {
      const a = r.next() * 6.28, d = Math.sqrt(r.next());
      p.path('M50 0C74 24 74 70 50 100C26 70 26 24 50 0Z', x + Math.cos(a) * d * w * 0.46, y - h * 0.06 + Math.sin(a) * d * h * 0.38, w * 0.15, 100, r.pick(['#2f3a26', '#46512f', '#59653c']), undefined, 1, r.next() * 6);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, d = Math.sqrt(i / 26), R = w * r.range(0.055, 0.085), col = r.pick(['#ecdcc6', '#f2ead8', '#dba79a', '#e9c6b0', '#c9736b', '#e8d08a']);
      const X = x + Math.cos(a) * d * w * 0.38, Y = y - h * 0.07 + Math.sin(a) * d * h * 0.31;
      for (let k = 5; k > 0; k--) p.circle(X + Math.sin(k * 2.2 + i) * R * 0.1 * k, Y + Math.cos(k * 2.2 + i) * R * 0.1 * k, (R * k) / 5, shade(col, k % 2 ? 0 : -0.16), shade(col, -0.35), R * 0.04);
    }
  });
};
/** A Boucher pastoral, painted loosely: she naps, he stares, the sheep mind their business. */
export const pastoral = (p: P, y: number, h: number) => {
  const c = p.ctx, r = p.rng;
  c.save();
  c.translate(0, y);
  c.scale(h / 50, h / 50);
  const g = c.createLinearGradient(0, 0, 0, 50);
  for (const [t, col] of [[0, '#6f8a9a'], [0.35, '#d8c79c'], [0.55, '#8a8a56'], [1, '#4d4a2c']] as const) g.addColorStop(t, col);
  c.fillStyle = g;
  c.fillRect(-40, 0, 80, 50);
  const daub = (n: number, x0: number, x1: number, y0: number, y1: number, cols: string[], R: number) => {
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.ellipse(r.range(x0, x1), r.range(y0, y1), r.range(R * 0.5, R), r.range(R * 0.25, R * 0.6), r.next() * 3, 0, 7);
      c.fillStyle = r.pick(cols);
      c.fill();
    }
  };
  daub(30, -20, 20, 2, 15, ['#e9dcbc66', '#c9c4ae44', '#f4ead055', '#8fa3ab55'], 6);
  daub(30, -14, 14, 17, 24, ['#7f8f6a88', '#93986a88', '#6d7f7088'], 3);
  p.path('M36 100C44 74 38 52 14 32C34 40 46 48 52 58C56 40 68 24 92 12C72 34 62 56 66 100Z', -12.6, 17, 15, 100, '#3a2a1a');
  daub(150, -19, -7, -1, 19, ['#2f3a22', '#43502c', '#5e6a3a', '#7c8248'], 2.2);
  daub(110, 9.6, 18, 0, 20, ['#39462a', '#55613a', '#7a8050', '#8f9058'], 2);
  daub(110, -18, 18, 36, 50, ['#6a6636', '#85803f', '#3f3d22', '#a19452', '#5a5a30'], 2.2);
  const skin = '#ecc09a', line = '#5a3424';
  // he kneels: breeches, coat, arm, head
  p.path('M0 30C16 6 48 0 66 14C84 26 98 44 100 60C80 70 60 60 48 56C36 72 14 74 2 66Z', -6.2, 37.4, 13, [100, 72], '#4f6f96', '#28405e', 1.6);
  p.path('M22 100C10 74 12 34 34 10C48 0 70 2 80 16C90 40 82 74 74 100C58 108 38 108 22 100Z', -6.6, 28.4, 11.4, 100, '#a8493a', '#5a2018', 2);
  p.path('M44 4C52 30 52 66 48 100', -6.6, 28.4, 11.4, 100, undefined, '#e9d9b8', 3);
  p.poly([[-4.6, 25], [-2.6, 23.6], [4.4, 28.4], [3.6, 30]], '#a8493a', '#5a2018', 0.2).poly([[3.8, 28], [6.4, 29.4], [6, 30.6], [3.3, 29.8]], skin, line, 0.12);
  p.poly([[-6.6, 20.6], [-4.4, 20.6], [-4, 24], [-7, 24]], skin).poly([[-7.6, 23], [-3.6, 22.8], [-5, 25.4]], '#efe6d2');
  p.path('M20 60C10 30 30 6 58 8C82 12 92 34 86 56C82 80 66 94 52 94C36 94 26 80 20 60Z', -5, 19.2, 4.6, 100, skin, line, 3);
  p.path('M8 70C-8 30 20 -4 62 4C86 8 96 22 92 36C74 26 52 30 44 44C44 58 34 74 24 88C16 86 10 80 8 70Z', -5.6, 18.9, 5.6, 100, '#4a2c18');
  p.circle(-4, 19.4, 0.24, line).poly([[-3.4, 21.2], [-2.8, 21]], undefined, '#a8493a', 0.2, false);
  // she sleeps against the bank: skirts, bodice, shoulders, head
  p.path('M0 76C8 40 34 10 58 4C78 10 94 40 100 80C76 104 22 104 0 76Z', 5.4, 39.6, 20, 100, '#e0a9a4', '#9a5a5a', 1.4);
  p.path('M10 84C26 62 40 38 56 8M30 94C40 66 52 40 60 8M58 98C62 70 62 40 64 8M82 90C80 64 72 34 66 8', 5.4, 39.6, 20, 100, undefined, '#b97a78', 1.6);
  p.path('M0 40C20 8 60 0 100 34C74 62 26 66 0 40Z', 3.6, 45.6, 15, [100, 60], '#f0e4cc', '#b09a78', 1.4);
  p.path('M18 100C10 70 14 40 30 24C44 34 60 34 74 22C90 40 92 70 84 100Z', 8.4, 31.6, 7.4, 100, '#86a9b4', '#4a6a78', 2);
  p.path('M10 60C14 26 34 10 52 10C72 10 90 28 92 60C74 48 62 62 50 62C38 62 26 48 10 60Z', 8.4, 28.4, 8.2, 100, skin, line, 1.6);
  p.poly([[5.2, 29.4], [6.8, 28.8], [5.4, 34.6], [1.8, 37], [1.3, 35.8], [3.9, 33.6]], skin, line, 0.14);
  p.path('M14 50C10 22 30 4 54 6C80 8 92 30 86 56C80 80 64 96 48 94C30 92 18 74 14 50Z', 9.4, 23.4, 4.8, 100, skin, line, 3, 0.35);
  p.path('M4 60C-6 20 26 -8 62 0C96 8 108 44 92 76C86 60 84 40 66 30C44 22 26 30 18 46C16 58 12 66 4 60Z', 9.9, 22.6, 6.4, 100, '#a8784a', '#6a4424', 2, 0.35);
  for (const [dx, dy, col] of [[7.6, 20.6, '#d9707a'], [9.4, 19.6, '#f2ead8'], [11.3, 19.9, '#7a9ac0'], [12.6, 21.2, '#d9707a']] as const) p.circle(dx, dy, 0.72, col);
  p.poly([[7.9, 23.4], [8.8, 23.7]], undefined, line, 0.2, false).poly([[10, 24.1], [10.8, 24.5]], undefined, line, 0.2, false).circle(8.9, 25.4, 0.32, '#c0504a').circle(7.8, 24.6, 0.5, '#e08a7a66').circle(10.6, 25.4, 0.5, '#e08a7a66');
  // sheep
  for (const [x, v, w] of [[-13, 44, 7], [-8, 46.6, 6], [13.6, 34.4, 5]] as const) p.path('M10 50C2 30 20 14 40 20C56 10 82 16 86 36C100 40 98 56 86 56C80 72 60 74 50 68C30 76 14 68 10 50Z', x, v, w, 100, '#e6dcc4', '#8f8262', 3).path('M70 0C90 -4 100 10 98 26C94 40 80 40 74 30C66 24 62 8 70 0Z', x + w * 0.1, v - w * 0.02, w, 100, '#6a5a44');
  // crackle of old varnish
  c.lineWidth = 0.04;
  c.strokeStyle = 'rgba(60,40,20,.22)';
  for (let i = 0; i < 90; i++) {
    let X = r.range(-20, 20), V = r.range(0, 50);
    c.beginPath();
    c.moveTo(X, V);
    for (let q = 0; q < 4; q++) c.lineTo((X += r.gauss()), (V += r.gauss()));
    c.stroke();
  }
  c.restore();
};
/** Flash-sheet tattoos for the sheer tops. */
export const tattoos = (p: P, ink: string, red: string, blue: string) => {
  const swallow = (x: number, y: number, w: number, f: boolean, a = 0) => p.path('M2 20C18 12 34 18 44 30C48 14 62 2 84 0C72 14 68 26 68 38C80 40 90 46 98 56L78 54L92 74L70 60C54 66 38 58 34 44C26 34 14 26 2 20Z', x, y, w, [100, 76], blue, ink, 3, a, f);
  const tribal = (x: number, y: number, w: number, f: boolean, a = 0) => p.path('M0 50C20 20 46 14 66 26C54 26 44 32 42 40C60 28 84 30 100 46C84 42 70 46 64 54C76 54 86 60 90 72C76 62 60 62 50 66C34 74 14 68 0 50ZM30 46C24 48 18 50 14 52C24 58 34 58 40 54C34 54 30 50 30 46Z', x, y, w, [100, 80], ink, undefined, 1, a, f);
  const heart = (x: number, y: number, w: number, word: string) => {
    for (let i = 0; i < 14; i++) p.poly([[x, y], [x + Math.cos(i * 0.449) * w * 0.86, y + Math.sin(i * 0.449) * w * 0.86]], undefined, ink, i % 2 ? 0.14 : 0.3, false);
    p.path('M50 92C20 70 2 48 6 26C10 6 36 4 50 26C62 2 92 6 95 28C97 50 78 72 50 92Z', x, y, w, 100, red, ink, 4);
    p.path('M0 14L70 10L70 2L76 2L76 9L92 8L100 13L92 18L76 17L76 26L70 26L70 18Z', x, y, w * 1.8, [100, 28], '#c9ccd0', ink, 1.4, 0.7);
    p.path('M0 6C24 -4 76 16 100 6L94 14L100 22C76 32 24 12 0 22L6 14Z', x, y + w * 0.16, w * 1.5, [100, 28], '#f0e4c4', ink, 2).text(word, x, y + w * 0.17, { font: 'black', size: w * 0.26, color: ink, max: w * 1.1 });
  };
  p.front(() => {
    heart(0, 25, 12, 'Gaultier');
    for (const s of [-1, 1]) {
      swallow(s * 15, 15, 9, s > 0, s * -0.2);
      tribal(s * 15, 42, 15, s < 0, s * 0.9);
      rose(p, s * 9, 52, 2.6, red);
    }
    p.path('M46 0H54V20H70V28H54V100H46V28H30V20H46Z', 0, 47, 9, 100, ink).text('Paris', 0, 61, { font: 'black', size: 5, color: ink });
  });
  p.back(() => {
    tribal(-11, 18, 22, true, 0.1);
    tribal(11, 18, 22, false, -0.1);
    p.circle(0, 38, 9.4, blue, ink, 0.6);
    for (let i = 0; i < 12; i++) p.path('M50 0C66 30 66 70 50 100C34 70 34 30 50 0Z', Math.sin(i * 0.524) * 12.5, 38 - Math.cos(i * 0.524) * 12.5, 6, 100, i % 2 ? red : '#e0b040', ink, 4, i * 0.524);
    skull(p, 0, 38, 11, '#efe6cf', ink);
    p.text('SAFE SEX FOREVER', 0, 58, { font: 'black', size: 4.4, color: ink });
  });
  p.onSleeves((s, L) => {
    tribal(0, L * 0.16, 13, s > 0, 1.57);
    for (const k of [0.36, 0.42]) p.rect(-20, L * k, 40, 0.7, ink);
    for (let x = -12; x < 12; x += 2.2) p.poly([[x, L * 0.37], [x + 1.1, L * 0.412], [x + 2.2, L * 0.37]], ink);
    rose(p, 0, L * 0.56, 3, red);
    swallow(0, L * 0.74, 9, s > 0);
  });
};

// ---------- logos and hardware ----------
export const cc = (p: P, x: number, y: number, s: number, col: string, lw = 0.13) => {
  const c = p.ctx;
  for (const [k, w, q] of [[0, lw * 1.6, 'rgba(0,0,0,.35)'], [1, lw, col]] as const) for (const d of [1, -1]) {
    c.beginPath();
    c.arc(x + d * s * 0.2, y, s * 0.34, d > 0 ? 0.8 : Math.PI + 0.8, d > 0 ? 5.48 : Math.PI + 5.48);
    c.strokeStyle = q;
    c.lineWidth = s * w;
    c.lineCap = k ? 'butt' : 'round';
    c.stroke();
  }
  c.lineCap = 'butt';
};
/** Polished plate: bright top edge, dark rim. */
const plate = (p: P, pts: Pt[], col: string) => {
  const ys = pts.map((q) => q[1]), c = p.ctx, g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, shade(col, 0.55));
  g.addColorStop(0.45, col);
  g.addColorStop(1, shade(col, -0.35));
  p.poly(pts, undefined, 'rgba(0,0,0,.45)', 0.24);
  c.fillStyle = g;
  c.fill();
};
export const hPlate = (p: P, x: number, y: number, w: number, h: number, col: string) => {
  const a = w * 0.3, b = h * 0.36;
  plate(p, [[x - w / 2, y - h / 2], [x - w / 2 + a, y - h / 2], [x - w / 2 + a, y - b / 2], [x + w / 2 - a, y - b / 2], [x + w / 2 - a, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x + w / 2 - a, y + h / 2], [x + w / 2 - a, y + b / 2], [x - w / 2 + a, y + b / 2], [x - w / 2 + a, y + h / 2], [x - w / 2, y + h / 2]], col);
};
export const ggBuckle = (p: P, x: number, y: number, s: number, col: string) => {
  const c = p.ctx;
  for (const [w, q] of [[0.2, shade(col, -0.66)], [0.13, col], [0.04, shade(col, 0.5)]] as const) for (const d of [-1, 1]) {
    c.save();
    c.translate(x + d * s * 0.31, y);
    if (d > 0) c.rotate(Math.PI);
    c.beginPath();
    c.arc(0, 0, s * 0.37, 5.35, 0, true);
    c.lineTo(s * 0.02, 0);
    c.strokeStyle = q;
    c.lineWidth = s * w;
    c.stroke();
    c.restore();
  }
};
export const saddleStitch = (p: P, pts: Pt[], col: string, lw = 0.12) => {
  p.ctx.setLineDash([0.42, 0.22]);
  p.poly(pts, undefined, col, lw, false);
  p.ctx.setLineDash([]);
};
/** Notched flap, two sangles and a turnlock. */
export const birkinFront = (p: P, col: string, metal: string, stitch: string) => {
  const dark = shade(col, -0.45), w = p.w / 2;
  p.front(() => {
    p.path('M0 0H100V34H81L77 26C76 24 74 24 73 26L70 34H30L27 26C26 24 24 24 23 26L19 34H0Z', 0, 5.2, p.w, [100, 34], shade(col, 0.05), dark, 0.7);
    saddleStitch(p, [[-w, 9.6], [-9.8, 9.6]], stitch);
    saddleStitch(p, [[9.8, 9.6], [w, 9.6]], stitch);
    saddleStitch(p, [[-6, 9.8], [6, 9.8]], stitch);
    p.rect(-w, 11.2, p.w, 1.9, shade(col, 0.08)).rect(-w, 13.1, p.w, 0.2, dark).rect(-w, 11, p.w, 0.16, dark);
    saddleStitch(p, [[-w, 11.5], [w, 11.5]], stitch, 0.1);
    saddleStitch(p, [[-w, 12.8], [w, 12.8]], stitch, 0.1);
    for (const s of [-1, 1]) {
      plate(p, [[s * 8 - 1.5, 10.9], [s * 8 + 1.5, 10.9], [s * 8 + 1.5, 13.4], [s * 8 - 1.5, 13.4]], metal);
      p.circle(s * 8, 12.2, 0.3, shade(metal, -0.5));
      p.circle(s * (w - 1.6), p.h - 1.4, 0.5, metal);
    }
    plate(p, [[-1.7, 11], [1.7, 11], [1.7, 13.3], [-1.7, 13.3]], metal);
    p.circle(0, 12.2, 0.85, shade(metal, 0.3), shade(metal, -0.5), 0.14).rect(-0.16, 11.4, 0.32, 1.6, shade(metal, -0.4));
    p.text('HERMÈS', 0, 6.9, { font: 'serif', size: 1, color: stitch }).text('PARIS', 0, 7.9, { font: 'serif', size: 0.6, color: stitch });
    saddleStitch(p, [[-w + 0.8, p.h - 0.8], [w - 0.8, p.h - 0.8]], stitch);
  });
};
export const horse = (p: P, x: number, y: number, w: number, flip: boolean, col: string, tack: string, line: string) => {
  p.path('M12 100C10 78 12 56 24 40C28 30 36 22 44 17L45 4L54 12L61 3L63 17C71 26 80 42 90 58C94 66 92 75 85 78C78 82 71 78 67 72C60 66 54 64 50 62C50 76 54 88 62 100Z', x, y, w, 100, col, line, 1.6, 0, flip);
  p.path('M24 40C14 46 6 62 4 84L12 100C10 78 14 56 30 36ZM44 17C40 26 34 32 26 38L24 40C30 28 36 20 44 14Z', x, y, w, 100, line, undefined, 1, 0, flip);
  p.path('M44 18C50 22 58 22 64 18M50 21C52 36 56 50 62 66M62 66C70 66 78 62 84 50M56 46C64 46 72 42 77 36M62 66C48 74 34 86 26 100', x, y, w, 100, undefined, tack, 3.4, 0, flip);
  p.circle(x + (flip ? -1 : 1) * w * 0.12, y + w * 0.16, w * 0.045, tack, line, w * 0.01).circle(x + (flip ? -1 : 1) * w * 0.12, y - w * 0.15, w * 0.018, '#17120e');
};
/** Two bridled horses inside a ribboned border. */
export const carre = (p: P, ground: string, border: string, gold: string) => {
  const line = shade(border, -0.5);
  p.fill(border);
  p.both(() => {
    p.rect(-11, 0, 22, 30, border);
    p.poly([[-10, 1], [10, 1], [10, 29], [-10, 29]], undefined, gold, 0.24).poly([[-9.2, 1.8], [9.2, 1.8], [9.2, 28.2], [-9.2, 28.2]], ground, gold, 0.3);
    for (let y = 3.2; y < 28; y += 2) for (const s of [-1, 1]) p.circle(s * 9.6, y, 0.24, gold);
    // crossed reins
    for (const k of [0, 1]) p.path('M0 0C40 10 60 40 50 62C42 80 20 76 24 60C30 42 70 40 100 100', 0, 15, 17, 100, undefined, k ? border : gold, k ? 1.4 : 4.2).path('M0 0C40 10 60 40 50 62C42 80 20 76 24 60C30 42 70 40 100 100', 0, 15, 17, 100, undefined, k ? border : gold, k ? 1.4 : 4.2, 0, true);
    horse(p, 4.2, 9.4, 9.4, false, '#f0e6d2', gold, line);
    horse(p, -4.2, 9.4, 9.4, true, '#c9b08a', gold, line);
    horse(p, 4.2, 22.4, 8, false, '#a87a4e', gold, line);
    horse(p, -4.2, 22.4, 8, true, '#efe4cf', gold, line);
    for (const y of [4, 15.4, 26.2]) for (let i = 0; i < 10; i++) p.circle(Math.cos(i * 0.628) * 1.05, y + Math.sin(i * 0.628) * 1.05, 0.42, i % 2 ? border : gold, line, 0.05);
    for (const y of [4, 15.4, 26.2]) p.circle(0, y, 0.8, gold, line, 0.1);
    p.text('HERMÈS-PARIS', 5.4, 27.5, { font: 'serif', size: 0.62, color: line });
  });
};
export const anagram = (p: P, x: number, y: number, s: number, col: string, lw = 5) => {
  for (let i = 0; i < 4; i++) p.path('M43 57C52 46 63 24 60 10C58 1 48 1 47 11C46 26 54 42 66 45C76 47 80 38 73 34C67 31 62 37 66 43', x, y, s, 100, undefined, col, lw, i * 1.571);
};
export const rottweiler = (p: P, x: number, y: number, w: number) => {
  const B = '#262124', T = '#b06a2c', H = '#5a5157';
  p.path('M18 22C4 24 2 44 10 56C18 52 22 42 26 34ZM82 22C96 24 98 44 90 56C82 52 78 42 74 34Z', x, y, w, 100, '#312b2e', H, 1.4);
  p.path('M22 24C32 8 68 8 78 24C88 38 88 56 82 68C78 86 66 98 50 98C34 98 22 86 18 68C12 56 12 38 22 24Z', x, y, w, 100, B, H, 1.6);
  p.path('M30 32C34 27 42 28 44 34C40 38 33 38 30 32ZM70 32C66 27 58 28 56 34C60 38 67 38 70 32Z', x, y, w, 100, T);
  p.path('M20 60C28 54 36 58 38 68C36 78 40 86 46 92C32 92 22 80 20 60ZM80 60C72 54 64 58 62 68C64 78 60 86 54 92C68 92 78 80 80 60Z', x, y, w, 100, T);
  p.path('M34 58C40 48 60 48 66 58C72 70 64 78 50 78C36 78 28 70 34 58Z', x, y, w, 100, '#2a2427', H, 1);
  p.path('M30 70C36 82 64 82 70 70C74 86 64 95 50 95C36 95 26 86 30 70Z', x, y, w, 100, '#5a1418', B, 1.4);
  p.path('M38 84C42 92 58 92 62 84C58 79 42 79 38 84Z', x, y, w, 100, '#d0525a');
  p.path('M32 73L36 87L40 77ZM68 73L64 87L60 77ZM42 78L44 83L46 78.6ZM48 78.8L50 83L52 78.8ZM54 78.6L56 83L58 78ZM38 93L41 85L44 94ZM62 93L59 85L56 94Z', x, y, w, 100, '#f4efe2');
  p.path('M41 54C44 50 56 50 59 54C58 62 54 65 50 65C46 65 42 62 41 54Z', x, y, w, 100, '#0a090a').circle(x - w * 0.02, y + w * 0.05, w * 0.012, '#8a8486');
  p.path('M28 42C32 38 40 40 42 46C36 48 30 47 28 42ZM72 42C68 38 60 40 58 46C64 48 70 47 72 42Z', x, y, w, 100, '#e8b04a').circle(x - w * 0.142, y - w * 0.07, w * 0.024, '#0a090a').circle(x + w * 0.142, y - w * 0.07, w * 0.024, '#0a090a');
  p.path('M44 20L48 40M56 20L52 40M36 52C30 50 26 52 22 54M64 52C70 50 74 52 78 54', x, y, w, 100, undefined, H, 1.6);
};
/** Tilted colour-shaded triangles, one lit side each. */
export const prisms = (p: P, col: string, s = 4) => {
  p.fill(shade(col, -0.5));
  p.both(() => p.tile(s, s, (x, y) => {
    const tri = (a: Pt, b: Pt, c: Pt) => p.poly([a, b, c], shade(col, p.rng.range(-0.2, 0.34)), shade(col, -0.55), s * 0.05);
    const c: Pt = [x + s / 2, y + s / 2], q: Pt[] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
    for (let i = 0; i < 4; i++) tri(q[i], q[(i + 1) % 4], c);
  }));
};
/** Licks of fire running from the heel towards the toe. */
export const shoeFlames = (p: P, cols: string[]) =>
  p.front(() => cols.forEach((col, i) => {
    const k = 1 - i * 0.24;
    p.path('M0 0H12C26 0 40 2 58 4C46 6 38 9 36 13C50 11 70 12 88 18C70 17 54 19 46 24C58 23 70 26 78 32C62 29 44 30 34 36C24 41 12 42 0 42Z', 39 * k - 2, 21, 82 * k, [88, 42 / Math.max(k, 0.5)], col);
  }));
export const heartShape = 'M50 92C20 70 2 48 6 26C10 6 36 4 50 26C62 2 92 6 95 28C97 50 78 72 50 92Z';
/** Sewn-on heart with whip stitches. */
export const heartPatch = (p: P, x: number, y: number, w: number, col: string, thread: string, rot = 0) => {
  p.path(heartShape, x, y, w, 100, col, shade(col, -0.45), 3, rot);
  const c = p.ctx;
  c.save();
  c.setLineDash([5, 5]);
  p.path(heartShape, x, y, w * 1.02, 100, undefined, thread, 5, rot);
  c.restore();
};
export const pearls = (p: P, y: number, r: number, bow: number, col = '#f1eadb', x = 10) => {
  const n = Math.round((x * 2) / (r * 2));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1, X = t * x, Y = y - t * t * bow;
    p.circle(X, Y, r, col, shade(col, -0.35), r * 0.12).circle(X - r * 0.3, Y - r * 0.3, r * 0.32, '#ffffff');
  }
};
export const crossPendant = (p: P, x: number, y: number, w: number, silver: string) => {
  chromeCross(p, x, y, w * 1.12, '#1a1a1c');
  chromeCross(p, x, y, w, silver, '#3a3a3e');
};
/** A ragged tear on the current side; `inside` paints whatever shows through. */
export const torn = (p: P, x: number, y: number, w: number, h: number, thread: string, inside: () => void, tilt = 0.7, strands = 0.6) => {
  const r = p.rng, c = p.ctx, N = 13;
  const lip = (s: number) => Array.from({ length: N }, (_, i): Pt => {
    const t = (i / (N - 1)) * 2 - 1;
    return [x + (t * w) / 2, y + t * tilt + (s * h * Math.sqrt(1 - t * t) * r.range(0.62, 1.12)) / 2];
  });
  const top = lip(-1), low = lip(1);
  p.clip([...top, ...[...low].reverse()], () => {
    inside();
    c.globalAlpha = 0.85;
    for (let q = -h / 2; q < h / 2; q += 0.34) if (r.chance(strands)) {
      c.beginPath();
      c.moveTo(x - w / 2, y + q - tilt);
      c.quadraticCurveTo(x + r.range(-3, 3), y + q + r.range(0, 1), x + w / 2, y + q + tilt + r.range(-0.4, 0.4));
      c.strokeStyle = r.chance(0.8) ? thread : shade(thread, -0.3);
      c.lineWidth = r.range(0.08, 0.2);
      c.stroke();
    }
    c.globalAlpha = 1;
  });
  for (const L of [top, low]) L.forEach(([X, Y], i) => {
    const [X2, Y2] = L[Math.min(N - 1, i + 1)];
    for (let q = 0; q < 9; q++) {
      const t = r.next(), a = X + (X2 - X) * t, b = Y + (Y2 - Y) * t;
      p.poly([[a, b], [a + r.gauss() * 0.35, b + r.gauss() * 0.42]], undefined, thread, r.range(0.07, 0.18), false);
    }
  });
};
export const slashes = (p: P, spots: [number, number, number, number][], under: string[], thread = '#dfe6ec') =>
  p.front(() => spots.forEach(([x, y, w, h], n) => torn(p, x, y, w, h, thread, () => p.rect(-40, 0, 80, 120, under[n % under.length]), n % 2 ? 0.7 : -0.7)));
/** Barbed feather hanging from its quill. */
export const feather = (p: P, x: number, y: number, len: number, rot: number, col: string, tip: string) => {
  const c = p.ctx, W = len * 0.17;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  p.poly([[0, -0.6], [0, len]], undefined, shade(col, -0.55), 0.18, false);
  for (let t = 0.1; t < 1; t += 0.028) for (const s of [-1, 1]) {
    const w = W * Math.sin(Math.min(1, t * 1.25) * 2.6) * (0.85 + 0.15 * Math.sin(t * 40)) + 0.15;
    p.poly([[0, t * len], [s * w, t * len + w * 0.9]], undefined, t > 0.72 ? tip : t % 0.2 < 0.05 ? shade(col, -0.25) : col, 0.3, false);
  }
  c.restore();
};
/** Seed-bead rosette. */
export const beadFlower = (p: P, x: number, y: number, r: number, cols: string[]) => {
  cols.forEach((col, k) => {
    const R = r * (1 - k / cols.length), n = Math.max(1, Math.round((R * 6.28) / 0.66));
    for (let i = 0; i < n; i++) p.circle(x + Math.cos((i / n) * 6.283) * R, y + Math.sin((i / n) * 6.283) * R, 0.34, col, shade(col, -0.4), 0.05);
  });
  p.circle(x, y, 0.4, '#f0c832');
};
export const zipLine = (p: P, a: Pt, b: Pt, metal: string, w = 0.7) => {
  p.poly([a, b], undefined, '#0e0e10', w * 1.9, false).poly([a, b], undefined, shade(metal, -0.25), w, false);
  p.ctx.setLineDash([0.22, 0.2]);
  p.poly([a, b], undefined, shade(metal, 0.4), w * 0.8, false);
  p.ctx.setLineDash([]);
  p.circle(a[0], a[1], w * 0.8, metal, shade(metal, -0.5), 0.1);
};
/** Sole that has melted up the side of the shoe. */
export const creep = (p: P, col: string) =>
  p.front(() => {
    const c = p.ctx, bumps: Pt[] = [[4, 31], [12, 36], [21, 28], [30, 36.5], [39, 26.5], [50, 36.5], [59, 30], [68, 36], [77, 29], [87, 36], [96, 31], [106, 35]];
    c.beginPath();
    c.moveTo(-2, 46);
    c.lineTo(-2, 35);
    bumps.forEach(([x, y], i) => {
      const [X, Y] = i ? bumps[i - 1] : [-2, 35], m = (x + X) / 2;
      c.bezierCurveTo(m, Y, m, y, x, y);
    });
    c.lineTo(106, 46);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = shade(col, -0.35);
    c.lineWidth = 0.5;
    c.stroke();
  });
