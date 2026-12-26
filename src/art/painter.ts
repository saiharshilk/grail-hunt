import META from '../data/garment-meta.json';
import { Rng } from '../sim/rng';
import { seam, shade } from './color';
import { F, type FontKey } from './fonts';

type Pt = [number, number];
interface Meta {
  box: number[];
  parts: Record<string, Pt[][]>;
  kind?: string;
  hood?: boolean;
  sleeves?: boolean;
  neckF?: Pt[];
  neckB?: Pt[];
  sh?: Pt[]; co?: Pt[]; ci?: Pt[]; pit?: Pt[]; hem?: Pt[];
  ho?: Pt[]; hi?: Pt[]; hip?: Pt[]; w?: Pt[]; crotch?: Pt[];
}
const simple = (w: number, h: number): Meta => ({ box: [-w / 2, -h, w / 2, 0], parts: {} });
const METAS: Record<string, Meta> = {
  ...(META as unknown as Record<string, Meta>),
  tote: simple(0.36, 0.3), duffel: simple(0.46, 0.25), flapbag: simple(0.26, 0.17), backpack: simple(0.3, 0.42),
  cap: simple(0.176, 0.125), beanie: simple(0.189, 0.175), bucket: simple(0.3, 0.15),
};
const SHOES = new Set(['lowtop', 'hightop', 'runner', 'boot', 'loafer']);
export const isShoe = (m: string) => SHOES.has(m);

export interface TextOpt {
  size?: number; font?: FontKey; color?: string; stroke?: string; sw?: number; spacing?: number; rot?: number; arc?: number; sx?: number; skew?: number; align?: CanvasTextAlign; alpha?: number; max?: number;
}

/**
 * Paints one garment. Everything is in centimetres on the flat pattern: x is centred,
 * y runs down from the neck (or the top edge). Shoes use 0-100 heel to toe and
 * 0-42 from the laces down to the sole (same unit both ways).
 */
export class Painter {
  readonly ctx: CanvasRenderingContext2D;
  readonly meta: Meta;
  readonly shoe: boolean;
  readonly w: number;
  readonly h: number;
  readonly top: number;
  base = '#888888';
  private side: 'front' | 'back' = 'front';

  constructor(readonly canvas: HTMLCanvasElement, readonly model: string, readonly rng: Rng) {
    this.ctx = canvas.getContext('2d')!;
    this.shoe = isShoe(model);
    this.meta = METAS[model] ?? simple(1, 1);
    const b = this.meta.box;
    this.w = this.shoe ? 100 : (b[2] - b[0]) * 100;
    this.h = this.shoe ? 42 : (b[3] - b[1]) * 100;
    this.top = this.shoe ? 0 : -b[3] * 100;
  }

  /** Metres covered by the full texture, for tiling the fabric detail. */
  get span(): [number, number] {
    return this.shoe ? [0.3, 0.16] : [this.w / 50, this.h / 100];
  }

  on(side: 'front' | 'back', fn: () => void) {
    const { ctx, canvas } = this;
    const half = this.shoe ? canvas.width : canvas.width / 2;
    if (this.shoe && side === 'back') return this;
    this.side = side;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(side === 'front' ? 0 : half, 0, half, canvas.height);
    ctx.clip();
    if (this.shoe) ctx.setTransform(half / 100, 0, 0, canvas.height / 42, 0, 0);
    else ctx.setTransform(half / this.w, 0, 0, canvas.height / this.h, side === 'front' ? half / 2 : half * 1.5, -this.top * (canvas.height / this.h));
    fn();
    ctx.restore();
    return this;
  }
  front(fn: () => void) { return this.on('front', fn); }
  back(fn: () => void) { return this.on('back', fn); }
  both(fn: () => void) { return this.front(fn).back(fn); }

  fill(color: string) {
    this.base = color;
    return this.both(() => this.rect(-200, -100, 500, 400, color));
  }
  rect(x: number, y: number, w: number, h: number, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
    return this;
  }
  poly(pts: Pt[], color?: string, stroke?: string, lw = 0.2, close = true) {
    const c = this.ctx;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    if (close) c.closePath();
    if (color) { c.fillStyle = color; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
    return this;
  }
  circle(x: number, y: number, r: number, color?: string, stroke?: string, lw = 0.3) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    if (color) { c.fillStyle = color; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
    return this;
  }
  /** SVG path drawn in a box of `vb` units, scaled so its width is w, centred on x,y. */
  path(d: string, x: number, y: number, w: number, vb: number | [number, number], color?: string, stroke?: string, lw = 1, rot = 0, flip = false) {
    const c = this.ctx;
    const [vw, vh] = typeof vb === 'number' ? [vb, vb] : vb;
    const k = w / vw;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(flip ? -k : k, k);
    c.translate(-vw / 2, -vh / 2);
    const p = new Path2D(d);
    if (color) { c.fillStyle = color; c.fill(p, 'evenodd'); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
    c.restore();
    return this;
  }

  text(s: string, x: number, y: number, o: TextOpt = {}) {
    const c = this.ctx;
    const size = o.size ?? 5;
    // canvas text is unreliable at tiny sizes, so draw at 100 units and scale down
    const k = size / 100;
    c.save();
    c.translate(x, y);
    if (o.rot) c.rotate(o.rot);
    if (o.skew) c.transform(1, 0, o.skew, 1, 0, 0);
    c.scale(k * (o.sx ?? 1), k);
    c.font = F[o.font ?? 'sansBold'].replace('$', '100');
    c.textAlign = o.arc ? 'center' : (o.align ?? 'center');
    c.textBaseline = 'middle';
    c.letterSpacing = `${(o.spacing ?? 0) * 100}px`;
    c.fillStyle = o.color ?? '#fff';
    c.globalAlpha = o.alpha ?? 1;
    c.lineJoin = 'round';
    if (o.max) {
      const mw = c.measureText(s).width * k * (o.sx ?? 1);
      if (mw > o.max) c.scale(o.max / mw, o.max / mw);
    }
    const put = (t: string, px: number, py: number) => {
      if (o.stroke) {
        c.strokeStyle = o.stroke;
        c.lineWidth = ((o.sw ?? 0.3) / size) * 200;
        c.strokeText(t, px, py);
      }
      c.fillText(t, px, py);
    };
    if (o.arc) {
      // positive arc bows upwards like a varsity print; value is the radius in cm
      const R = Math.abs(o.arc) / k;
      const dir = Math.sign(o.arc);
      c.letterSpacing = '0px';
      const ws = [...s].map((ch) => c.measureText(ch).width + (o.spacing ?? 0) * 100);
      const total = ws.reduce((a, b) => a + b, 0);
      let a = -total / 2 / R;
      [...s].forEach((ch, i) => {
        a += ws[i] / 2 / R;
        c.save();
        c.translate(Math.sin(a) * R, dir * (R - Math.cos(a) * R));
        c.rotate(a * dir);
        put(ch, 0, 0);
        c.restore();
        a += ws[i] / 2 / R;
      });
    } else put(s, 0, 0);
    c.restore();
    c.letterSpacing = '0px';
    return this;
  }

  /** Repeat a tile painter across the current side. */
  tile(tw: number, th: number, fn: (x: number, y: number, i: number, j: number) => void, brick = false) {
    const y0 = this.top - th, y1 = this.top + this.h + th;
    const x0 = this.shoe ? 0 : -this.w / 2;
    let j = 0;
    for (let y = y0; y < y1; y += th, j++) {
      let i = 0;
      for (let x = x0 - tw * (brick && j % 2 ? 0.5 : 1); x < x0 + this.w + tw; x += tw, i++) fn(x, y, i, j);
    }
    return this;
  }

  // ---- pattern pieces ----
  private cm = (p: Pt): Pt => [p[0] * 100 * (this.side === 'back' ? -1 : 1), -p[1] * 100];
  piece(name: string) {
    const key = (this.side === 'back' ? 'b_' : '') + name;
    return (this.meta.parts[key] ?? []).map((q) => q.map(this.cm));
  }
  part(name: string, color: string) {
    return this.both(() => this.piece(name).forEach((q) => this.poly(q, color, color, 0.5)));
  }
  clipPart(name: string, fn: () => void) {
    return this.both(() => {
      for (const q of this.piece(name)) this.clip(q, fn);
    });
  }
  clip(q: Pt[], fn: () => void) {
    const c = this.ctx;
    c.save();
    c.beginPath();
    q.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.clip();
    fn();
    c.restore();
  }
  private pt(k: 'sh' | 'co' | 'ci' | 'pit' | 'hem' | 'ho' | 'hi' | 'hip' | 'w' | 'crotch'): Pt {
    const p = this.meta[k]?.[0] ?? [0, 0];
    return [p[0] * 100, -p[1] * 100];
  }
  /** Sleeve quad for one side of the body (s = 1 or -1), between two fractions of its length. */
  sleeve(s: number, a = 0, b = 1): Pt[] {
    const [sh, co, ci, pit] = (['sh', 'co', 'ci', 'pit'] as const).map((k) => this.pt(k));
    const l = (p: Pt, q: Pt, t: number): Pt => [s * (p[0] + (q[0] - p[0]) * t), p[1] + (q[1] - p[1]) * t];
    const g = b >= 1 ? 1.08 : b;
    const out = (p: Pt, k: number): Pt => [p[0] + s * k, p[1] - k * 0.4];
    return [out(l(sh, co, a), 2), out(l(sh, co, g), 2), l(ci, pit, 1 - g), l(ci, pit, 1 - a)];
  }
  sleeves(color: string, a = 0, b = 1) {
    if (!this.meta.sleeves) return this;
    return this.both(() => [1, -1].forEach((s) => this.poly(this.sleeve(s, a, b), color)));
  }
  onSleeves(fn: (s: number, len: number) => void) {
    if (!this.meta.sleeves) return this;
    const [sh, co, ci, pit] = (['sh', 'co', 'ci', 'pit'] as const).map((k) => this.pt(k));
    const a: Pt = [(sh[0] + pit[0]) / 2, (sh[1] + pit[1]) / 2], b: Pt = [(co[0] + ci[0]) / 2, (co[1] + ci[1]) / 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return this.both(() => [1, -1].forEach((s) => {
      this.clip(this.sleeve(s), () => {
        this.ctx.save();
        this.ctx.translate(s * a[0], a[1]);
        this.ctx.rotate(Math.atan2(b[1] - a[1], s * (b[0] - a[0])) - Math.PI / 2);
        fn(s, len);
        this.ctx.restore();
      });
    }));
  }
  /** Lines down the outside of the arms or legs, as on a track suit. */
  sideStripes(colors: string[], width = 1, gap = 0.8) {
    const c = this.ctx;
    const pants = this.meta.kind === 'pants';
    const P: Pt[] = pants ? [this.pt('w'), this.pt('hip'), this.pt('ho')] : [[9, 0], this.pt('sh'), this.pt('co')];
    return this.both(() => [1, -1].forEach((s) => colors.forEach((col, i) => {
      const o = 0.6 + i * (width + gap) + width / 2;
      c.beginPath();
      P.forEach((p, k) => {
        const q = P[Math.min(P.length - 1, k + 1)], r = P[Math.max(0, k - 1)];
        const dx = q[0] - r[0], dy = q[1] - r[1], L = Math.hypot(dx, dy) || 1;
        const x = s * (p[0] - (dy / L) * o), y = p[1] + (dx / L) * o;
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      });
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    })));
  }
  rib(q: Pt[], color: string, horizontal = false, step = 0.45) {
    this.clip(q, () => {
      const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      this.rect(x0, y0, x1 - x0, y1 - y0, color);
      const d = seam(color, 0.34);
      if (horizontal) for (let y = y0; y < y1; y += step) this.rect(x0, y, x1 - x0, step * 0.4, d);
      else for (let x = x0; x < x1; x += step) this.rect(x, y0, step * 0.4, y1 - y0, d);
    });
  }
  /** Ribbed hem, cuffs and neck in one colour. */
  ribs(color: string, stripes: string[] = [], depth = 6) {
    const hem = this.pt('hem');
    const len = this.meta.sleeves ? Math.hypot(this.pt('co')[0] - this.pt('sh')[0], this.pt('co')[1] - this.pt('sh')[1]) : 1;
    this.both(() => {
      const y = hem[1] - depth;
      this.rib([[-60, y], [60, y], [60, hem[1] + 4], [-60, hem[1] + 4]], color);
      stripes.forEach((c, i) => this.rect(-60, y + 1.3 + i * 1.6, 120, 0.8, c));
      this.rect(-60, y, 120, 0.18, seam(color, 0.6));
      this.piece('neckrib').forEach((q) => this.rib(q, color));
      this.piece('collar').forEach((q) => {
        this.rib(q, color);
        stripes.slice(0, 1).forEach((c) => this.poly(q, undefined, c, 1.2));
      });
    });
    return this.onSleeves((_, L) => {
      const f = L * (1 - depth / len);
      this.rib([[-14, f], [14, f], [14, L + 5], [-14, L + 5]], color);
      stripes.forEach((c, i) => this.rect(-14, f + 1.3 + i * 1.6, 28, 0.8, c));
      this.rect(-14, f, 28, 0.18, seam(color, 0.6));
    });
  }

  /** Seams and stitching that every garment gets on top of its artwork. */
  construct(stitch?: string, ribbed = false) {
    const m = this.meta;
    const c = this.ctx;
    const line = seam(this.base, 0.5);
    const st = stitch ?? seam(this.base, 0.42);
    const dash = (pts: Pt[], close = false, lw = 0.13) => {
      c.setLineDash([0.42, 0.2]);
      this.poly(pts, undefined, st, lw, close);
      c.setLineDash([]);
    };
    this.both(() => {
      if (m.kind === 'top') {
        const [sh, pit, hem] = [this.pt('sh'), this.pt('pit'), this.pt('hem')];
        if (m.sleeves) for (const s of [1, -1]) {
          this.poly([[s * sh[0], sh[1] - 2], [s * (sh[0] - 1.2), (sh[1] + pit[1]) / 2], [s * pit[0], pit[1]]], undefined, line, 0.22, false);
          dash([[s * (sh[0] - 0.7), sh[1] - 2], [s * (sh[0] - 1.9), (sh[1] + pit[1]) / 2], [s * (pit[0] - 0.7), pit[1]]]);
        }
        if (!ribbed) {
          dash([[-60, hem[1] - 2], [60, hem[1] - 2]]);
          dash([[-60, hem[1] - 1.5], [60, hem[1] - 1.5]]);
          c.save();
          for (const s of [1, -1]) {
            const q = this.sleeve(s, 0.93, 0.935);
            if (m.sleeves) dash([q[0], q[3]]);
          }
          c.restore();
        }
        if (this.side === 'back') dash([[-24, 5.5], [0, 7], [24, 5.5]]);
      }
      if (m.kind === 'pants' || m.kind === 'skirt') {
        const [ho, hi, cr, hip] = [this.pt('ho'), this.pt('hi'), this.pt('crotch'), this.pt('hip')];
        if (m.kind === 'pants') {
          this.poly([[0, 0], [0, cr[1]]], undefined, line, 0.25, false);
          dash([[0.7, 4], [0.7, cr[1] - 1]]);
          for (const s of [1, -1]) {
            dash([[s * 0.8, cr[1] + 1.2], [s * (hi[0] + 0.8), ho[1]]]);
            dash([[s * (hip[0] - 1.1), hip[1]], [s * (ho[0] - 1.1), ho[1]]]);
            dash([[s * (hi[0] - 3), ho[1] - 2.2], [s * (ho[0] + 3), ho[1] - 2.2]]);
          }
          if (this.side === 'front' && this.piece('loop').length) {
            c.setLineDash([0.42, 0.2]);
            for (const s of [1, -1]) for (const o of [0, 0.6]) {
              c.beginPath();
              c.moveTo(s * (10 + o), 3.8);
              c.quadraticCurveTo(s * (11 + o), 11, s * (hip[0] + 1), 11.5 + o);
              c.strokeStyle = st;
              c.lineWidth = 0.13;
              c.stroke();
            }
            c.beginPath();
            c.moveTo(4.2, 3.8);
            c.lineTo(4.2, 15);
            c.quadraticCurveTo(4, 19, 0, 20);
            c.stroke();
            c.setLineDash([]);
          }
          if (this.side === 'back' && this.piece('backpocket').length) dash([[-30, 7.2], [0, 9.5], [30, 7.2]]);
        }
      }
      for (const name of ['pocket', 'chest', 'flap', 'backpocket', 'cargo', 'cargoflap', 'placket', 'hemband', 'waistband', 'collar', 'lapel', 'belt', 'loop', 'welt', 'front', 'zip'])
        for (const q of this.piece(name)) {
          this.poly(q, undefined, line, 0.35);
          const cx = q.reduce((s, p) => s + p[0], 0) / q.length, cy = q.reduce((s, p) => s + p[1], 0) / q.length;
          const inset = (d: number) => q.map(([x, y]): Pt => {
            const l = Math.hypot(x - cx, y - cy);
            return [x + ((cx - x) / l) * d, y + ((cy - y) / l) * d];
          });
          if (name !== 'zip' && !(ribbed && name === 'collar')) dash(inset(0.75), true);
        }
    });
    return this;
  }

  /** Soft fabric mottling, so nothing looks like a flat fill. */
  mottle(a = 0.05) {
    return this.both(() => {
      const c = this.ctx, r = this.rng;
      const x0 = this.shoe ? 0 : -this.w / 2;
      for (let i = 0; i < 46; i++) {
        const x = x0 + r.next() * this.w, y = this.top + r.next() * this.h, R = r.range(4, 16) * (this.w / 60);
        const g = c.createRadialGradient(x, y, 0, x, y, R);
        const d = r.chance(0.5) ? '0,0,0' : '255,255,255';
        g.addColorStop(0, `rgba(${d},${a})`);
        g.addColorStop(1, `rgba(${d},0)`);
        c.fillStyle = g;
        c.fillRect(x - R, y - R, R * 2, R * 2);
      }
    });
  }
  /** Washed-out thighs and seat on denim. */
  fade(color: string, a = 0.5) {
    return this.both(() => {
      const c = this.ctx;
      for (const s of [1, -1]) for (const [y, ry, k] of [[34, 26, 1], [62, 16, 0.6]] as const) {
        c.save();
        c.translate(s * 14, y);
        c.scale(8, ry);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, color + Math.round(a * k * 255).toString(16).padStart(2, '0'));
        g.addColorStop(1, color + '00');
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      // whiskers
      c.strokeStyle = color + '55';
      c.lineWidth = 0.7;
      if (this.side === 'front') for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(s * 5, 21 + i * 3);
        c.quadraticCurveTo(s * 14, 20 + i * 4.4, s * 23, 16 + i * 4);
        c.stroke();
      }
    });
  }
  /** Marks left by the previous owner. */
  wear(kind: 'stain' | 'hole' | 'fade' | 'crack' | 'pill') {
    const r = this.rng, c = this.ctx;
    const y0 = this.top, H = this.h;
    if (kind === 'fade') return this.both(() => this.rect(-200, -60, 500, 300, shade(this.base, 0.5) + '40'));
    return this.front(() => {
      const mid = this.shoe ? 50 : 0;
      const X = mid + r.range(-0.18, 0.18) * this.w, Y = y0 + H * r.range(0.4, 0.75);
      if (kind === 'stain') for (let i = 0; i < 7; i++) {
        const R = r.range(1, 3.6);
        const g = c.createRadialGradient(X, Y, 0, X, Y, R);
        const x = X + r.gauss() * 1.6, y = Y + r.gauss() * 1.4;
        g.addColorStop(0, 'rgba(110,72,30,0)');
        c.fillStyle = 'rgba(112,74,32,.13)';
        c.beginPath();
        c.ellipse(x, y, R, R * r.range(0.6, 1), r.next() * 3, 0, 7);
        c.fill();
      }
      if (kind === 'hole') for (let i = 0; i < 3; i++) this.circle(X + i * 1.3, Y + r.gauss(), r.range(0.25, 0.6), '#1a1614', 'rgba(255,255,255,.35)', 0.12);
      if (kind === 'pill') for (let i = 0; i < 260; i++) this.circle(mid + r.gauss() * this.w * 0.2, y0 + r.next() * H, r.range(0.08, 0.2), i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(0,0,0,.2)');
      if (kind === 'crack') {
        c.strokeStyle = this.base;
        c.lineWidth = 0.09;
        for (let i = 0; i < 150; i++) {
          let x = mid + r.range(-15, 15), y = y0 + H * r.range(0.14, 0.6);
          c.beginPath();
          c.moveTo(x, y);
          for (let k = 0; k < 4; k++) c.lineTo((x += r.range(-1, 1)), (y += r.range(-1, 1)));
          c.stroke();
        }
      }
    });
  }
}
