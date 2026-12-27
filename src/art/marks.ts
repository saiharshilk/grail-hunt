/** Logos, all-over patterns and clip-art, drawn in centimetres with the Painter. */
import { mix, seam, shade } from './color';
import type { FontKey } from './fonts';
import type { Painter, TextOpt } from './painter';

export type Art = (p: Painter) => void;
type P = Painter;

// ---------- all-over patterns ----------
export const stripesH = (p: P, c: string[], size = 2, on: 'both' | 'front' = 'both') =>
  p[on](() => {
    let i = 0;
    for (let y = p.top; y < p.top + p.h; y += size, i++) {
      const col = c[i % c.length];
      if (col) p.rect(-100, y, 300, size, col);
    }
  });
export const stripesV = (p: P, c: string[], size = 1) =>
  p.both(() => {
    let i = 0;
    for (let x = -60; x < 110; x += size, i++) if (c[i % c.length]) p.rect(x, p.top, size, p.h, c[i % c.length]);
  });
/** Woven plaid: bands crossing at half strength. */
export const plaid = (p: P, bands: [number, number, string][], size = 12) =>
  p.both(() => {
    const c = p.ctx;
    for (const dir of [0, 1])
      for (let o = -60; o < 130; o += size)
        for (const [at, w, col] of bands) {
          c.globalAlpha = 0.52;
          dir ? p.rect(-60, o + at, 200, w, col) : p.rect(o + at, p.top, w, p.h, col);
        }
    c.globalAlpha = 1;
  });
export const burberry = (p: P) => {
  p.fill('#cdb084');
  p.both(() => {
    const c = p.ctx, s = 11;
    for (const d of [0, 1]) for (let o = -66; o < 130; o += s) {
      const r = (at: number, w: number, col: string, a: number) => {
        c.globalAlpha = a;
        d ? p.rect(-60, o + at, 200, w, col) : p.rect(o + at, p.top, w, p.h, col);
      };
      r(0, 3.9, '#f3ead6', 0.55);
      for (const k of [0, 1.45, 2.9]) r(k, 1.0, '#1c1a19', 0.6);
      r(7.1, 0.32, '#b3222b', 0.85);
    }
    c.globalAlpha = 1;
  });
};
const blob = (p: P, x: number, y: number, r: number, col: string, wob = 0.45) => {
  const c = p.ctx, n = 9, R = p.rng;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.283, k = r * (1 - wob / 2 + R.next() * wob);
    return [x + Math.cos(a) * k * 1.35, y + Math.sin(a) * k] as const;
  });
  c.beginPath();
  c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  pts.forEach((q, i) => {
    const t = pts[(i + 1) % n];
    c.quadraticCurveTo(q[0], q[1], (q[0] + t[0]) / 2, (q[1] + t[1]) / 2);
  });
  c.fillStyle = col;
  c.fill();
};
export const camo = (p: P, cols: string[], size = 5) => {
  p.fill(cols[0]);
  p.both(() => {
    for (const col of cols.slice(1)) for (let i = 0; i < (p.w * p.h) / (size * size * 2.6); i++)
      blob(p, (p.shoe ? 0 : -p.w / 2) + p.rng.next() * p.w, p.top + p.rng.next() * p.h, size * p.rng.range(0.55, 1.25), col, 0.75);
  });
};
export const apeHead = (p: P, x: number, y: number, w: number, dark: string, light: string) => {
  // profile facing right: skull, brow, muzzle, ear
  p.path('M14 58C6 40 12 16 36 10C56 5 78 12 84 28C92 30 95 38 90 44C97 50 98 62 91 70C84 80 66 84 54 80C48 90 30 90 24 80C18 74 17 66 14 58Z', x, y, w, 100, dark);
  p.path('M58 34C66 28 80 28 84 34C90 36 90 42 86 45C94 52 94 63 88 68C80 76 64 78 56 72C48 66 48 56 54 50C50 46 52 38 58 34Z', x, y, w, 100, light);
  p.path('M62 40C66 36 72 37 74 41C70 44 65 44 62 40ZM78 40C81 37 86 38 87 41C84 44 80 43 78 40ZM60 62C70 66 80 66 90 61C86 68 68 70 60 62ZM76 52C78 50 82 50 84 52C82 55 78 55 76 52Z', x, y, w, 100, dark);
  p.path('M26 46C32 38 42 42 40 52C39 60 30 62 26 56Z', x, y, w, 100, light);
};
export const bapeCamo = (p: P, cols: string[], size = 7) => {
  camo(p, cols, size);
  p.both(() => {
    let k = 0;
    p.tile(size * 2.5, size * 2, (x, y, i, j) => {
      if ((i + j * 2) % 3 !== 0) return;
      apeHead(p, x + size * 0.8, y + size, size * 1.35, cols[1 + (k++ % (cols.length - 1))], cols[0]);
    }, true);
  });
};
/** Shark mouth on the hood with the WGM lettering, one half each side of the opening. */
export const sharkHood = (p: P, a: string, b: string) => {
  p.front(() => {
    for (const s of [1, -1]) {
      const c = p.ctx;
      c.save();
      c.scale(s, 1);
      p.path('M0 10C16 -2 40 0 56 12L52 26C36 16 18 16 2 26Z', 11.3, -19, 5.4, [56, 26], '#fff', '#111', 3, 1.25);
      p.circle(11.6, -19.2, 1.15, '#111').circle(11.9, -19.6, 0.4, '#fff');
      p.poly([[8.6, -13], [14.6, -10], [12, 0], [8.7, -1]], s > 0 ? a : b);
      for (let i = 0; i < 5; i++) p.poly([[8.4, -12 + i * 2.3], [10.9, -11 + i * 2.2], [8.4, -9.8 + i * 2.3]], '#fff', '#111', 0.16);
      for (let i = 0; i < 4; i++) p.poly([[14.2 - i * 0.45, -9.5 + i * 2.2], [11.8, -8.4 + i * 2.2], [14 - i * 0.5, -7.4 + i * 2.2]], '#fff', '#111', 0.16);
      c.restore();
    }
  });
  p.back(() => p.text('WGM', 0, -10, { font: 'heavy', size: 7, color: '#fff', stroke: '#111', sw: 0.3 }));
};
const quatrefoil = (p: P, x: number, y: number, r: number, col: string, kind: number, bg: string) => {
  if (kind === 0) {
    p.circle(x, y, r, col);
    for (let i = 0; i < 4; i++) p.circle(x + Math.cos(i * 1.571) * r * 0.45, y + Math.sin(i * 1.571) * r * 0.45, r * 0.3, bg);
    p.circle(x, y, r * 0.16, bg);
  } else if (kind === 1) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785;
      p.poly([[x, y], [x + Math.cos(a - 0.45) * r * 0.85, y + Math.sin(a - 0.45) * r * 0.85], [x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35], [x + Math.cos(a + 0.45) * r * 0.85, y + Math.sin(a + 0.45) * r * 0.85]], col);
    }
    p.circle(x, y, r * 0.17, bg);
  } else {
    p.poly([[x, y - r * 1.35], [x + r * 1.1, y], [x, y + r * 1.35], [x - r * 1.1, y]], undefined, col, r * 0.16);
    for (let i = 0; i < 4; i++) p.circle(x + Math.cos(i * 1.571) * r * 0.34, y + Math.sin(i * 1.571) * r * 0.42, r * 0.26, col);
  }
};
export const lvMark = (p: P, x: number, y: number, s: number, col: string) => {
  p.text('L', x - s * 0.14, y + s * 0.12, { font: 'didone', size: s, color: col, skew: -0.22 });
  p.text('V', x + s * 0.16, y - s * 0.08, { font: 'didone', size: s, color: col });
};
export const lvMono = (p: P, bg = '#4a2e1e', fg = '#b98f55', s = 5, multi?: string[]) => {
  p.fill(bg);
  let k = 0;
  const pick = () => (multi ? multi[k++ % multi.length] : fg);
  p.both(() => p.tile(s * 1.7, s, (x, y, i, j) => {
    if (j % 2 === 0) {
      lvMark(p, x + s * 0.4, y + s * 0.5, s * 0.72, pick());
      quatrefoil(p, x + s * 1.25, y + s * 0.5, s * 0.25, pick(), 2, bg);
    } else {
      quatrefoil(p, x + s * 0.4, y + s * 0.5, s * 0.25, pick(), 1, bg);
      quatrefoil(p, x + s * 1.25, y + s * 0.5, s * 0.25, pick(), 0, bg);
    }
    void i;
  }));
};
export const damier = (p: P, a: string, b: string, s = 2.5) => {
  p.fill(a);
  p.both(() => p.tile(s * 2, s, (x, y, _i, j) => { p.rect(x + (j % 2) * s, y, s, s, b); }));
};
export const oblique = (p: P, bg = '#d9cfbd', fg = '#22304f', s = 5) => {
  p.fill(bg);
  p.both(() => {
    const c = p.ctx;
    c.save();
    c.transform(1, 0, -0.35, 1, 0, 0);
    p.tile(s * 1.5, s * 0.8, (x, y) => {
      p.text('Dior', x + 6, y + s * 0.4, { font: 'didone', size: s * 0.86, color: fg, sx: 0.8 });
    }, true);
    c.globalAlpha = 0.16;
    for (let x = -90; x < 90; x += 0.36) p.rect(x, p.top, 0.13, p.h, bg);
    c.globalAlpha = 1;
    c.restore();
  });
};
export const interlock = (p: P, letter: string, bg: string, fg: string, s = 3.4, font: FontKey = 'didone') => {
  p.fill(bg);
  p.both(() => p.tile(s * 1.5, s * 1.25, (x, y) => {
    p.text(letter, x + s * 0.45, y + s * 0.6, { font, size: s * 0.8, color: fg });
    p.text(letter, x + s * 0.85, y + s * 0.6, { font, size: s * 0.8, color: fg, rot: Math.PI });
  }, true));
};
export const fendiFF = (p: P, bg = '#b08a5a', fg = '#3b2517', s = 4) => {
  p.fill(bg);
  p.both(() => p.tile(s * 2, s, (x, y, _i, j) => {
    const o = (j % 2) * s;
    p.text('F', x + o + s * 0.45, y + s * 0.5, { font: 'heavy', size: s * 0.95, color: fg });
    p.text('F', x + o + s * 1.35, y + s * 0.5, { font: 'heavy', size: s * 0.95, color: fg, rot: Math.PI });
  }));
};
export const triomphe = (p: P, bg = '#5a3b26', fg = '#d3b17c', s = 4.4) => {
  p.fill(bg);
  p.both(() => p.tile(s * 1.5, s, (x, y) => {
    const cx = x + s * 0.7, cy = y + s * 0.5;
    const c = p.ctx;
    c.strokeStyle = fg;
    c.lineWidth = s * 0.09;
    for (const d of [1, -1]) {
      c.beginPath();
      c.arc(cx + d * s * 0.16, cy, s * 0.27, d > 0 ? -1.15 : 2, d > 0 ? 1.15 : 4.28);
      c.stroke();
      c.beginPath();
      c.arc(cx - d * s * 0.05, cy, s * 0.3, d > 0 ? 2.2 : -0.94, d > 0 ? 4.08 : 0.94);
      c.stroke();
    }
  }, true));
};
export const weaveLeather = (p: P, col: string, s = 2.4) => {
  p.fill(col);
  p.both(() => {
    const c = p.ctx;
    c.save();
    c.rotate(0.785);
    for (let x = -80; x < 80; x += s) for (let y = -80; y < 80; y += s) {
      const v = (Math.round(x / s) + Math.round(y / s)) % 2 === 0;
      const g = v ? c.createLinearGradient(x, 0, x + s, 0) : c.createLinearGradient(0, y, 0, y + s);
      g.addColorStop(0, shade(col, -0.45));
      g.addColorStop(0.35, shade(col, 0.12));
      g.addColorStop(1, shade(col, -0.35));
      c.fillStyle = g;
      c.fillRect(x, y, s * 0.96, s * 0.96);
    }
    c.restore();
  });
};
export const tieDye = (p: P, cols: string[]) => {
  p.fill(cols[0]);
  p.both(() => {
    const c = p.ctx;
    const cx = 0, cy = p.top + p.h * 0.42;
    for (let r = 62; r > 1; r -= 0.8) {
      for (let k = 0; k < cols.length; k++) {
        const a = r * 0.13 + (k / cols.length) * 6.283;
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, r, a, a + 6.4 / cols.length + 0.12);
        c.fillStyle = cols[k];
        c.globalAlpha = 0.5;
        c.fill();
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 900; i++) {
      const a = p.rng.next() * 6.28, r = Math.sqrt(p.rng.next()) * 60;
      blob(p, cx + Math.cos(a) * r, cy + Math.sin(a) * r, p.rng.range(0.2, 0.9), 'rgba(255,255,255,.22)');
    }
  });
};
export const floral = (p: P, cols: string[], leaf: string, size = 5) =>
  p.both(() => {
    for (let i = 0; i < (p.w * p.h) / (size * size * 2.2); i++) {
      const x = -p.w / 2 + p.rng.next() * p.w, y = p.top + p.rng.next() * p.h, r = size * p.rng.range(0.25, 0.55), a = p.rng.next() * 6;
      const col = p.rng.pick(cols);
      const c = p.ctx;
      for (const s of [-1, 1]) {
        c.save();
        c.translate(x, y);
        c.rotate(a + s * 1.9);
        c.beginPath();
        c.ellipse(r * 1.7, 0, r * 1.1, r * 0.36, 0, 0, 7);
        c.fillStyle = leaf;
        c.fill();
        c.restore();
      }
      for (let k = 0; k < 5; k++) p.circle(x + Math.cos(a + k * 1.257) * r * 0.62, y + Math.sin(a + k * 1.257) * r * 0.62, r * 0.55, k % 2 ? col : mix(col, '#ffffff', 0.14));
      p.circle(x, y, r * 0.3, '#f2c545');
    }
  });
export const paisley = (p: P, bg: string, fg: string, s = 6) => {
  p.fill(bg);
  p.both(() => p.tile(s, s, (x, y, i, j) => {
    const f = (i + j) % 2 ? 1 : -1;
    p.path('M50 8C78 8 92 34 84 60C76 88 40 94 24 74C10 56 22 36 40 38C54 40 56 56 46 60C50 50 40 46 34 54C30 66 46 74 58 64C74 50 66 24 50 8Z', x + s / 2, y + s / 2, s * 0.62, 100, fg, undefined, 1, f * 0.5, f < 0);
    for (let k = 0; k < 8; k++) p.circle(x + s / 2 + Math.cos(k * 0.785) * s * 0.46, y + s / 2 + Math.sin(k * 0.785) * s * 0.46, s * 0.025, fg);
  }));
};
export const leopard = (p: P, bg = '#c99a5b') => {
  p.fill(bg);
  p.both(() => {
    for (let i = 0; i < (p.w * p.h) / 9; i++) {
      const x = (p.shoe ? 0 : -p.w / 2) + p.rng.next() * p.w, y = p.top + p.rng.next() * p.h, r = p.rng.range(0.7, 1.2);
      blob(p, x, y, r, '#241812');
      blob(p, x + r * 0.2, y, r * 0.55, '#8f5a2c');
    }
  });
};
export const dots = (p: P, col: string, s = 3, r = 0.5) => p.both(() => p.tile(s, s, (x, y) => { p.circle(x, y, r, col); }, true));
export const argyle = (p: P, a: string, b: string, line: string, s = 9) =>
  p.front(() => p.tile(s, s * 1.5, (x, y, i, j) => {
    const cx = x + s / 2, cy = y + s * 0.75;
    p.poly([[cx, cy - s * 0.75], [cx + s / 2, cy], [cx, cy + s * 0.75], [cx - s / 2, cy]], (i + j) % 2 ? a : b);
    p.poly([[cx - s / 2, cy - s * 0.75], [cx + s / 2, cy + s * 0.75]], undefined, line, 0.18, false);
    p.poly([[cx + s / 2, cy - s * 0.75], [cx - s / 2, cy + s * 0.75]], undefined, line, 0.18, false);
  }));

// ---------- logos ----------
export const boxLogo = (p: P, s: string, x: number, y: number, w: number, bg: string, fg: string, font: FontKey = 'futuraIt', o: TextOpt = {}) => {
  const h = w * 0.27;
  p.rect(x - w / 2, y - h / 2, w, h, bg);
  p.text(s, x, y + h * 0.03, { font, size: h * 0.86, color: fg, max: w * 0.9, spacing: -0.03, ...o });
};
export const swoosh = (p: P, x: number, y: number, w: number, col: string, rot = 0, stroke?: string) =>
  p.path('M100 0L27 31C21 33.5 16 35 12 35C7 35 4 33 3 30C1 25 4 17 12 8C6 11 0 19 0 27C0 35 5 41 13 41C17 41 22 40 28 37.5Z', x, y, w, [100, 41], col, stroke, 2, rot);
export const trefoil = (p: P, x: number, y: number, w: number, col: string, bg: string) => {
  p.path('M50 4C62 14 66 30 62 44C70 32 82 24 96 24C98 42 88 60 70 66C64 68 56 69 50 69C44 69 36 68 30 66C12 60 2 42 4 24C18 24 30 32 38 44C34 30 38 14 50 4ZM36 69C40 78 45 81 50 84C55 81 60 78 64 69Z', x, y, w, 100, col);
  for (const k of [50, 57, 64]) p.rect(x - w * 0.42, y + ((k - 50) / 100) * w, w * 0.84, w * 0.028, bg);
};
export const wings = (p: P, x: number, y: number, w: number, col: string) => {
  for (const s of [1, -1]) {
    p.path('M0 30C20 10 50 4 100 2C92 12 84 16 74 18C82 18 86 18 90 17C82 28 70 30 60 30C68 31 72 31 76 30C66 42 46 44 30 42C16 42 6 38 0 30Z', x + s * w * 0.33, y, w * 0.36, [100, 46], col, undefined, 1, 0, s < 0);
  }
  p.circle(x, y, w * 0.12, undefined, col, w * 0.02);
  p.circle(x, y, w * 0.115, col).text('AIR', x, y - w * 0.035, { font: 'cond', size: w * 0.06, color: '#fff' }).text('JORDAN', x, y + w * 0.035, { font: 'cond', size: w * 0.055, color: '#fff' });
};
export const carharttC = (p: P, x: number, y: number, w: number, bg = '#d08a2e', fg = '#f7efe0', name = 'carhartt') => {
  p.rect(x - w / 2, y - w * 0.56, w, w * 1.12, bg);
  p.path('M88 30C74 6 34 4 16 28C2 48 10 80 36 90C56 97 78 88 88 72L68 60C60 72 44 72 38 60C32 48 40 34 54 36C62 37 66 42 68 46Z', x, y - w * 0.12, w * 0.62, 100, fg);
  p.text(name, x, y + w * 0.4, { font: 'sansBold', size: w * 0.19, color: fg });
};
export const batwing = (p: P, x: number, y: number, w: number, col = '#c41230', txt = "LEVI'S") => {
  p.path('M0 6C16 4 34 4 50 0C66 4 84 4 100 6C98 18 96 30 88 38C76 30 62 32 50 42C38 32 24 30 12 38C4 30 2 18 0 6Z', x, y, w, [100, 42], col);
  p.text(txt, x, y - w * 0.045, { font: 'sansBold', size: w * 0.19, color: '#fff' });
};
export const pony = (p: P, x: number, y: number, w: number, col: string) => {
  p.path('M8 62C12 50 22 44 34 44C40 44 46 46 52 45L60 34L66 30L74 34L80 42L74 44L68 42L64 54C64 62 70 66 78 70L74 80L70 74C62 72 56 68 50 66C42 68 36 68 30 66L22 78L26 92L20 92L15 76L20 64C14 64 10 70 8 80L4 78C4 72 5 66 8 62Z', x, y, w, 100, col);
  p.path('M44 44L42 26C42 20 48 18 52 22L58 34L54 38L52 32L52 46ZM46 16A5 5 0 1 0 56 16A5 5 0 1 0 46 16ZM54 26L86 4L88 7L56 30Z', x, y, w, 100, col);
};
export const croc = (p: P, x: number, y: number, w: number, col = '#1f7a3e') => {
  p.path('M2 34C10 28 20 30 28 28C44 22 62 22 76 30C88 36 96 30 94 20C100 28 98 42 86 44C78 45 72 42 68 42L74 52L64 50L56 42C46 42 40 44 34 42L36 52L26 50L24 40C16 40 8 42 2 42L14 38Z', x, y, w, [100, 56], col);
  p.path('M4 34L26 32', x, y, w, [100, 56], undefined, '#fff', 1.4);
  p.circle(x - w * 0.28, y - w * 0.02, w * 0.014, '#fff');
};
export const tommy = (p: P, x: number, y: number, w: number, txt = false) => {
  const h = w * 0.6;
  p.rect(x - w / 2, y - h / 2, w, h, '#14213d').rect(x - w / 2, y - h * 0.3, w / 2, h * 0.6, '#fff').rect(x, y - h * 0.3, w / 2, h * 0.6, '#c8102e');
  if (txt) p.text('TOMMY', x, y - h * 0.8, { font: 'narrow', size: w * 0.24, color: '#14213d' }).text('HILFIGER', x, y + h * 0.82, { font: 'narrow', size: w * 0.24, color: '#14213d' });
};
export const northFace = (p: P, x: number, y: number, w: number, col: string) => {
  ['THE', 'NORTH', 'FACE'].forEach((t, i) => p.text(t, x - w * 0.02, y + (i - 1) * w * 0.17, { font: 'heavy', size: w * 0.19, color: col, align: 'right' }));
  const c = p.ctx;
  for (const r of [0.44, 0.33, 0.22]) {
    c.beginPath();
    c.arc(x + w * 0.04, y + w * 0.23, w * r, -1.571, 0);
    c.strokeStyle = col;
    c.lineWidth = w * 0.066;
    c.stroke();
  }
};
export const patagonia = (p: P, x: number, y: number, w: number) => {
  const h = w * 0.5;
  const g = p.ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, '#1d2a5c'); g.addColorStop(0.45, '#5b4a92'); g.addColorStop(0.7, '#e08a3c'); g.addColorStop(1, '#1b1b1f');
  p.ctx.fillStyle = g;
  p.ctx.fillRect(x - w / 2, y - h / 2, w, h);
  p.path('M0 40L10 30L18 33L28 18L34 24L44 6L52 20L60 14L70 28L80 24L100 40Z', x, y + h * 0.03, w, [100, 40], '#111118');
  p.rect(x - w / 2, y + h * 0.2, w, h * 0.3, '#111118').text('patagonia', x, y + h * 0.33, { font: 'sansBold', size: w * 0.15, color: '#fff' });
};
export const championC = (p: P, x: number, y: number, w: number, a = '#c8102e', b = '#1c3f94', c0 = '#fff') => {
  p.path('M90 30C78 8 46 2 24 16C2 30 0 66 20 84C42 102 78 94 90 70L66 62C60 74 42 76 34 64C26 52 32 34 46 32C56 31 62 36 66 42Z', x, y, w, 100, c0, b, 5);
  p.path('M60 52L96 46L92 60L58 62Z', x, y, w, 100, a);
};
export const harley = (p: P, x: number, y: number, w: number, top = 'HARLEY-DAVIDSON', bottom = 'MOTORCYCLES') => {
  p.path('M50 2C64 8 84 10 92 8C96 40 90 74 50 98C10 74 4 40 8 8C16 10 36 8 50 2Z', x, y, w, 100, '#17171a', '#e8762b', 5);
  p.rect(x - w * 0.6, y - w * 0.15, w * 1.2, w * 0.27, '#e8762b').rect(x - w * 0.575, y - w * 0.125, w * 1.15, w * 0.22, '#17171a');
  p.text(top, x, y - w * 0.01, { font: 'cond', size: w * 0.15, color: '#fff', max: w * 1.08 });
  p.text('MOTOR', x, y - w * 0.27, { font: 'cond', size: w * 0.13, color: '#e8762b' }).text('CYCLES', x, y + w * 0.24, { font: 'cond', size: w * 0.13, color: '#e8762b' });
  if (bottom !== 'MOTORCYCLES') p.text(bottom, x, y + w * 0.72, { font: 'western', size: w * 0.13, color: '#e8762b' });
};
export const chromeCross = (p: P, x: number, y: number, w: number, col: string, inner?: string, rot = 0) => {
  const d = 'M50 0C54 8 60 12 68 13C62 20 58 28 58 40C70 40 78 36 85 30C86 40 92 47 100 50C92 53 86 60 85 70C78 64 70 60 58 60C58 78 62 92 72 104C62 106 54 112 50 122C46 112 38 106 28 104C38 92 42 78 42 60C30 60 22 64 15 70C14 60 8 53 0 50C8 47 14 40 15 30C22 36 30 40 42 40C42 28 38 20 32 13C40 12 46 8 50 0Z';
  p.path(d, x, y, w, [100, 122], col, undefined, 1, rot);
  if (inner) {
    p.path(d, x, y - w * 0.02 * Math.cos(rot), w * 0.66, [100, 122], undefined, inner, 5, rot);
    p.circle(x, y - w * 0.11, w * 0.09, inner);
  }
};
export const chromeHorseshoe = (p: P, x: number, y: number, w: number, col: string) => {
  p.text('Chrome Hearts', x, y - w * 0.34, { font: 'black', size: w * 0.2, color: col, arc: w * 0.52 });
  p.path('M20 96L8 96C-6 40 20 0 50 0C80 0 106 40 92 96L80 96L82 88C92 42 74 14 50 14C26 14 8 42 18 88Z', x, y + w * 0.04, w * 0.6, [100, 96], undefined, col, 4);
  chromeCross(p, x, y + w * 0.06, w * 0.26, col);
  p.text('Hollywood', x, y + w * 0.4, { font: 'black', size: w * 0.13, color: col }).text('USA', x, y + w * 0.52, { font: 'black', size: w * 0.1, color: col });
};
export const stussy = (p: P, x: number, y: number, size: number, col: string, stroke?: string) => {
  p.text('Stussy', x, y, { font: 'hand', size, color: col, stroke, sw: size * 0.07, sx: 1.1, skew: -0.12 });
  p.circle(x - size * 0.07, y - size * 0.45, size * 0.045, col).circle(x + size * 0.07, y - size * 0.47, size * 0.045, col);
};
export const stoneIsland = (p: P, x: number, y: number, w: number) => {
  p.rect(x - w / 2, y - w * 0.62, w, w * 1.24, '#16181a');
  p.circle(x, y, w * 0.4, undefined, '#e0c23a', w * 0.045);
  for (let i = 0; i < 4; i++) p.path('M50 0L60 40L50 50L40 40Z', x + Math.cos(i * 1.571) * w * 0.17, y + Math.sin(i * 1.571) * w * 0.17, w * 0.36, [100, 50], i % 2 ? '#e0c23a' : '#4a9a5b', undefined, 1, i * 1.571 + 1.571);
  p.text('STONE', x, y - w * 0.25, { font: 'narrow', size: w * 0.13, color: '#fff' }).text('ISLAND', x, y + w * 0.27, { font: 'narrow', size: w * 0.13, color: '#fff' });
  for (const s of [1, -1]) p.circle(x + s * w * 0.42, y - w * 0.54, w * 0.045, '#8f7f56').circle(x + s * w * 0.42, y + w * 0.54, w * 0.045, '#8f7f56');
};
export const triFerg = (p: P, x: number, y: number, w: number, col: string, word = 'PALACE') => {
  const R = w / 2;
  for (const [k, lw] of [[1, 0.055], [0.66, 0.04], [0.34, 0.03]] as const)
    p.poly([0, 1, 2].map((i) => [x + Math.sin(i * 2.094) * R * k, y - Math.cos(i * 2.094) * R * k]), undefined, col, w * lw);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 1.047;
    p.text(word, x + Math.sin(a) * R * 0.415, y - Math.cos(a) * R * 0.415, { font: 'heavy', size: w * 0.11, color: col, rot: a + (i === 1 ? Math.PI : 0) });
  }
};
export const arcteryx = (p: P, x: number, y: number, w: number, col: string, word = true) => {
  p.path('M4 60C14 46 30 42 44 44C52 34 64 24 80 20C74 28 70 32 66 36C78 32 88 32 96 36C84 38 74 42 66 48C74 50 82 56 88 64C76 58 66 56 56 58C48 66 34 70 24 66C34 64 40 60 44 54C30 50 16 52 4 60ZM40 72C52 72 62 68 68 62C66 72 56 80 44 80ZM52 28C50 20 54 10 62 4C60 14 60 20 60 26Z', x, y, w, [100, 84], col);
  if (word) p.text("ARC'TERYX", x, y + w * 0.56, { font: 'sansBold', size: w * 0.18, color: col });
};
export const pradaTri = (p: P, x: number, y: number, w: number, bg = '#17171a', fg = '#e9e6de') => {
  p.poly([[x - w / 2, y - w * 0.32], [x + w / 2, y - w * 0.32], [x, y + w * 0.42]], bg, '#a9a49a', w * 0.035);
  p.text('PRADA', x, y - w * 0.17, { font: 'didone', size: w * 0.17, color: fg }).text('MILANO', x, y - w * 0.02, { font: 'futura', size: w * 0.07, color: fg });
};
export const heartEyes = (p: P, x: number, y: number, w: number, col = '#d0202e') => {
  p.path('M50 92C20 70 2 48 6 26C10 6 36 4 50 26C62 2 92 6 95 28C97 50 78 72 50 92Z', x, y, w, 100, col);
  for (const s of [-1, 1]) {
    const c = p.ctx;
    c.beginPath();
    c.ellipse(x + s * w * 0.17, y - w * 0.1, w * 0.12, w * 0.085, s * 0.1, 0, 7);
    c.fillStyle = '#fff';
    c.fill();
    p.circle(x + s * w * 0.15, y - w * 0.09, w * 0.05, '#111');
  }
};
export const orb = (p: P, x: number, y: number, w: number, col: string, jewel = '#b3202c') => {
  p.circle(x, y, w * 0.3, col, shade(col, -0.4), w * 0.02).rect(x - w * 0.3, y - w * 0.03, w * 0.6, w * 0.06, shade(col, -0.45));
  p.path('M46 0H54V8H62V16H54V28H46V16H38V8H46Z', x, y - w * 0.42, w * 0.5, [100, 28], col);
  const c = p.ctx;
  c.beginPath();
  c.ellipse(x, y, w * 0.5, w * 0.15, -0.25, 0, 7);
  c.strokeStyle = col;
  c.lineWidth = w * 0.045;
  c.stroke();
  for (let i = 0; i < 5; i++) p.circle(x - w * 0.24 + i * w * 0.12, y, w * 0.022, i % 2 ? jewel : '#fff');
};
export const trueHorseshoe = (p: P, x: number, y: number, w: number, col: string, lw = 0.32) => {
  for (const k of [1, 0.84]) p.path('M4 0C-6 70 20 100 50 100C80 100 106 70 96 0', x, y, w * k, 100, undefined, col, (lw / (w * k)) * 100);
};
export const gull = (p: P, x: number, y: number, w: number, col: string) =>
  p.path('M2 12C12 0 26 2 36 12C44 20 48 28 50 40C52 28 56 20 64 12C74 2 88 0 98 12C90 10 80 12 74 18C64 28 58 44 56 66C54 74 46 74 44 66C42 44 36 28 26 18C20 12 10 10 2 12Z', x, y, w, [100, 74], col);
export const skull = (p: P, x: number, y: number, w: number, col: string, bg: string) => {
  p.path('M50 2C78 2 96 22 94 48C93 60 88 66 82 70L80 86L68 84L66 94L56 92L50 96L44 92L34 94L32 84L20 86L18 70C12 66 7 60 6 48C4 22 22 2 50 2Z', x, y, w, 100, col);
  p.path('M20 50C20 40 40 38 42 50C43 62 24 66 20 50ZM80 50C80 40 60 38 58 50C57 62 76 66 80 50ZM50 58L56 70L50 68L44 70ZM34 80L34 90M42 80V90M50 80V92M58 80V90M66 80V90', x, y, w, 100, bg, bg, 1.6);
};
export const rose = (p: P, x: number, y: number, r: number, col: string) => {
  p.poly([[x - r * 2, y + r * 0.6], [x - r * 0.8, y - r * 0.2], [x - r * 0.6, y + r * 0.8]], '#2f6b3a').poly([[x + r * 2, y + r * 0.6], [x + r * 0.8, y - r * 0.2], [x + r * 0.6, y + r * 0.8]], '#2f6b3a');
  for (let i = 5; i > 0; i--) p.circle(x + Math.sin(i * 2.4) * r * 0.1 * i * 0.4, y + Math.cos(i * 2.4) * r * 0.1 * i * 0.4, (r * i) / 5, i % 2 ? col : shade(col, -0.3), shade(col, -0.55), r * 0.05);
};
export const tiger = (p: P, x: number, y: number, w: number) => {
  p.path('M50 6C70 6 78 14 84 6C94 8 96 22 90 32C96 52 88 80 50 96C12 80 4 52 10 32C4 22 6 8 16 6C22 14 30 6 50 6Z', x, y, w, 100, '#e8892b', '#1a1412', 3);
  p.path('M50 56C66 54 74 66 68 78C60 90 40 90 32 78C26 66 34 54 50 56Z', x, y, w, 100, '#f6ead2', '#1a1412', 2);
  p.path('M40 74C46 82 54 82 60 74L56 88H44ZM22 40L42 46L36 52L24 48ZM78 40L58 46L64 52L76 48ZM44 58H56L50 66ZM50 8V26M40 10L44 26M60 10L56 26M12 40L22 44M10 52L22 54M88 40L78 44M90 52L78 54M16 66L26 64M84 66L74 64', x, y, w, 100, '#1a1412', '#1a1412', 3);
  p.circle(x - w * 0.17, y - w * 0.035, w * 0.03, '#f4e04a').circle(x + w * 0.17, y - w * 0.035, w * 0.03, '#f4e04a');
};
export const web = (p: P, x: number, y: number, r: number, col: string, lw = 0.3) => {
  const c = p.ctx, n = 12;
  c.strokeStyle = col;
  c.lineWidth = lw;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.stroke();
    for (let k = 1; k < 7; k++) {
      const q = (k / 6.4) * r, b = ((i + 1) / n) * 6.283, m = (a + b) / 2;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      c.quadraticCurveTo(x + Math.cos(m) * q * 0.8, y + Math.sin(m) * q * 0.8, x + Math.cos(b) * q, y + Math.sin(b) * q);
      c.stroke();
    }
  }
};
export const star = (p: P, x: number, y: number, r: number, col: string, stroke?: string, pts = 5, inner = 0.42, lw = 0.3) =>
  p.poly(Array.from({ length: pts * 2 }, (_, i) => {
    const a = (i * Math.PI) / pts, q = i % 2 ? r * inner : r;
    return [x + Math.sin(a) * q, y - Math.cos(a) * q];
  }), col, stroke, lw);

// ---------- thrift-store clip art ----------
export const wolfMoon = (p: P, x: number, y: number, w: number) => {
  p.circle(x, y - w * 0.12, w * 0.42, '#dfe6f2');
  p.circle(x - w * 0.1, y - w * 0.2, w * 0.07, '#c3cde0').circle(x + w * 0.16, y - w * 0.05, w * 0.05, '#c3cde0');
  p.path('M10 100C12 78 24 66 34 56C40 48 44 36 54 22L58 4L64 18L74 14C76 24 74 32 70 38L78 60C82 74 86 88 92 100Z', x, y + w * 0.1, w * 0.85, 100, '#2a3247');
  p.path('M54 24L62 10L66 20L60 40L52 60L44 84L40 100L34 84Z', x, y + w * 0.1, w * 0.85, 100, '#7f8dab');
  for (let i = 0; i < 6; i++) p.poly([[x - w * 0.6 + i * w * 0.2, y + w * 0.62], [x - w * 0.5 + i * w * 0.2, y + w * (0.3 + (i % 2) * 0.1)], [x - w * 0.4 + i * w * 0.2, y + w * 0.62]], '#16202b');
};
export const sunset = (p: P, x: number, y: number, w: number, cols = ['#f7c948', '#f28c38', '#e0503f', '#a83266']) => {
  const c = p.ctx;
  c.save();
  c.beginPath();
  c.arc(x, y, w / 2, 0, 7);
  c.clip();
  cols.forEach((col, i) => p.rect(x - w / 2, y - w / 2 + (i * w) / cols.length, w, w / cols.length + 0.05, col));
  c.restore();
  palm(p, x + w * 0.22, y + w * 0.12, w * 0.8, '#1f2430');
};
export const palm = (p: P, x: number, y: number, h: number, col: string) => {
  p.path('M48 100C46 70 48 50 54 32L58 33C54 52 54 72 56 100Z', x, y, h, 100, col);
  for (const [r, f] of [[0, false], [0, true], [-0.6, false], [0.6, true], [-1.2, false], [1.2, true]] as const)
    p.path('M0 30C20 4 60 0 100 26C70 14 40 16 0 30Z', x + (f ? -1 : 1) * h * 0.17 * Math.cos(r) + h * 0.05, y - h * 0.2 + Math.sin(f ? -r : r) * h * 0.12, h * 0.36, [100, 30], col, undefined, 1, r * 0.6, f);
};
export const fish = (p: P, x: number, y: number, w: number, col = '#5b8a72') => {
  p.path('M2 34C22 8 56 4 78 26L98 8C94 24 94 40 98 56L78 40C56 62 22 58 2 34Z', x, y, w, [100, 62], col, shade(col, -0.5), 2);
  p.path('M36 14C44 2 56 0 62 10ZM8 34C16 38 22 38 26 34M34 20C40 30 40 40 34 50', x, y, w, [100, 62], shade(col, -0.25), shade(col, -0.5), 1.6);
  p.circle(x - w * 0.32, y - w * 0.04, w * 0.025, '#fff').circle(x - w * 0.32, y - w * 0.04, w * 0.013, '#111');
};
export const mountains = (p: P, x: number, y: number, w: number, a = '#3f5e6b', b = '#eef3f4') => {
  p.path('M0 60L26 20L38 34L58 4L100 60Z', x, y, w, [100, 60], a);
  p.path('M26 20L33 30L27 33L22 29ZM58 4L70 21L62 26L56 20L50 24L47 20Z', x, y, w, [100, 60], b);
};
export const cat = (p: P, x: number, y: number, w: number, col = '#e09a4a') => {
  p.path('M14 8L34 24C44 20 56 20 66 24L86 8L88 48C90 74 70 90 50 90C30 90 10 74 12 48Z', x, y, w, 100, col, shade(col, -0.6), 2.5);
  p.circle(x - w * 0.17, y - w * 0.03, w * 0.07, '#cfe08a').circle(x + w * 0.17, y - w * 0.03, w * 0.07, '#cfe08a');
  p.circle(x - w * 0.17, y - w * 0.03, w * 0.032, '#111').circle(x + w * 0.17, y - w * 0.03, w * 0.032, '#111');
  p.path('M46 60H54L50 66ZM50 66V72M50 72C46 78 40 76 38 72M50 72C54 78 60 76 62 72M34 66L10 62M34 70L10 72M66 66L90 62M66 70L90 72', x, y, w, 100, '#d86a7a', '#3a2418', 1.6);
};
export const dog = (p: P, x: number, y: number, w: number) => {
  p.path('M20 20C36 8 64 8 80 20C96 24 98 56 88 64C86 82 68 94 50 94C32 94 14 82 12 64C2 56 4 24 20 20Z', x, y, w, 100, '#c68a4e', '#4a2d18', 2.5);
  p.path('M20 20C6 26 4 54 12 64C22 58 26 40 28 26ZM80 20C94 26 96 54 88 64C78 58 74 40 72 26Z', x, y, w, 100, '#7a4a28');
  p.path('M34 62C40 54 60 54 66 62C70 78 60 88 50 88C40 88 30 78 34 62Z', x, y, w, 100, '#f2e3cd');
  p.circle(x - w * 0.15, y - w * 0.05, w * 0.045, '#1c1410').circle(x + w * 0.15, y - w * 0.05, w * 0.045, '#1c1410');
  p.path('M42 60H58L50 70ZM50 70V78', x, y, w, 100, '#1c1410', '#1c1410', 2);
};
export const pin = (p: P, x: number, y: number, w: number) => {
  p.circle(x + w * 0.16, y + w * 0.1, w * 0.3, '#22314f').circle(x + w * 0.1, y, w * 0.03, '#0c1220').circle(x + w * 0.2, y - w * 0.03, w * 0.03, '#0c1220');
  for (const [dx, r] of [[-0.24, -0.35], [-0.02, 0.1]] as const) p.path('M50 0C62 0 66 10 62 22C58 34 72 46 72 66C72 84 64 100 50 100C36 100 28 84 28 66C28 46 42 34 38 22C34 10 38 0 50 0Z', x + dx * w, y - w * 0.04, w * 0.72, 100, '#fbf7ec', '#333', 2, r);
};
export const flames = (p: P, y: number, h: number, cols = ['#d7301f', '#f58220', '#fdd23a']) =>
  cols.forEach((col, k) => {
    const c = p.ctx;
    c.beginPath();
    c.moveTo(-60, y);
    for (let x = -60; x <= 60; x += 6) c.quadraticCurveTo(x + 1, y - h * (1 - k * 0.26) * (0.6 + 0.4 * Math.abs(Math.sin(x * 1.7))), x + 4, y - h * 0.24 * (1 - k * 0.3));
    c.lineTo(60, y);
    c.fillStyle = col;
    c.fill();
  });

// ---------- shoe panels (0-100 heel to toe, 0-42 laces to sole) ----------
export const shoePanels = (p: P, o: { base: string; toe?: string; heel?: string; eye?: string; swoosh?: string; guard?: string; tongue?: string }) => {
  p.fill(o.base);
  p.front(() => {
    const ln = seam(o.base, 0.6);
    const panel = (d: string, col?: string) => p.path(d, 50, 21, 100, [100, 42], col, ln, 0.5);
    if (o.tongue) p.rect(36, 0, 16, 5, o.tongue);
    if (o.toe) panel('M74 0H100V42H86C82 30 78 14 74 0Z', o.toe);
    if (o.guard) panel('M100 26C88 22 80 30 72 36C68 40 66 42 64 42H100Z', o.guard);
    if (o.heel) panel('M0 0H9C8 12 12 24 20 30C22 34 22 40 22 42H0Z', o.heel);
    if (o.eye) panel('M36 0H67V8C60 12 52 18 46 28L38 26C40 18 38 12 36 8Z', o.eye);
    if (o.toe) for (let i = 0; i < 9; i++) p.circle(82 + (i % 3) * 3.4, 3 + Math.floor(i / 3) * 3.4, 0.5, ln);
  });
};
export const shoeStripes = (p: P, col: string) =>
  p.front(() => [0, 1, 2].forEach((i) => p.poly([[38 + i * 8, 12 + i * 2.4], [42 + i * 8, 11 + i * 2.4], [55 + i * 6.4, 42], [50 + i * 6.4, 42]], col, seam(col), 0.25)));
export const bapestar = (p: P, col: string) =>
  p.front(() => {
    p.path('M0 30C20 24 34 18 46 8L52 0L58 11L74 9L64 19L72 32L56 26C40 40 20 42 0 30Z', 46, 25, 52, [74, 40], col, seam(col, 0.7), 0.8, 0.04);
  });
export const clipSquare = (p: P, x: number, y: number, w: number, h: number, fn: () => void) => p.clip([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fn);
/** One side only, for patchwork panels painted inside front() or back(). */
export const paisleyTile = (p: P, bg: string, fg: string, s = 6) => {
  p.rect(-60, -10, 140, 140, bg);
  p.tile(s, s, (x, y) => {
    p.path('M50 8C78 8 92 34 84 60C76 88 40 94 24 74C10 56 22 36 40 38C54 40 56 56 46 60C50 50 40 46 34 54C30 66 46 74 58 64C74 50 66 24 50 8Z', x + s / 2, y + s / 2, s * 0.6, 100, fg);
    p.circle(x, y, s * 0.07, fg);
  });
};
export const interlockMark = (p: P, letter: string, x: number, y: number, s: number, col: string) => {
  p.text(letter, x - s * 0.2, y, { font: 'didone', size: s, color: col }).text(letter, x + s * 0.2, y, { font: 'didone', size: s, color: col, rot: Math.PI });
};

/** Teddy in a navy blazer, tie and chinos. About 34 cm tall, centred on x, y. */
export const poloBear = (p: P, x: number, y: number) => {
  const F = '#b98849', D = '#5f3d1c', L = '#e3c48f';
  for (const s of [-1, 1]) {
    p.circle(x + s * 5.4, y - 15.6, 2.7, F, D, 0.3).circle(x + s * 5.4, y - 15.6, 1.4, L);
    p.poly([[x + s * 5.5, y - 3], [x + s * 10.6, y + 5], [x + s * 8.6, y + 7.4], [x + s * 4, y + 3]], '#2f4f86', '#16253f', 0.3).circle(x + s * 10, y + 6.8, 1.9, F, D, 0.3);
    p.poly([[x + s * 0.4, y + 7], [x + s * 6.4, y + 7], [x + s * 5.8, y + 14.6], [x + s * 1, y + 14.6]], '#d9c79c', '#8a744a', 0.3).poly([[x + s * 0.8, y + 14.4], [x + s * 7.4, y + 14.4], [x + s * 7.6, y + 16.8], [x + s * 0.8, y + 16.8]], '#6b3a1e');
  }
  p.poly([[x - 6, y - 4.6], [x + 6, y - 4.6], [x + 7, y + 8.2], [x - 7, y + 8.2]], '#2f4f86', '#16253f', 0.35);
  p.poly([[x - 2.8, y - 4.6], [x + 2.8, y - 4.6], [x, y + 4]], '#f4f0e6').poly([[x - 0.9, y - 4.2], [x + 0.9, y - 4.2], [x + 1.1, y + 1.6], [x, y + 3.2], [x - 1.1, y + 1.6]], '#a8262f');
  for (const k of [4.6, 6.6]) p.circle(x + 1.6, y + k, 0.42, '#d9b65a');
  p.circle(x, y - 10.6, 6.6, F, D, 0.3).circle(x, y - 8.7, 3.1, L);
  p.circle(x - 2.4, y - 11.8, 0.62, '#1c1410').circle(x + 2.4, y - 11.8, 0.62, '#1c1410');
  p.path('M10 0H90L50 60ZM50 60V100', x, y - 9.1, 2, 100, '#1c1410', '#1c1410', 14);
};
