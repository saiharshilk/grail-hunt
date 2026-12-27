import * as THREE from 'three';
import { Rng } from '../sim/rng';

const hash = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Smooth value noise, 0-1. */
const noise = (x: number, y: number, s: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
};

/** A garment folded flat on an imaginary table: x to the right, z towards you, h upwards. */
export interface Folded {
  n: number;
  /** x, h, z for every vertex; h is 0 or more */
  pos: Float32Array;
  /** sideways lean of the original surface, so flattened seams and pockets still catch light */
  relief: Float32Array;
  /** vertices split only for their texture share one normal */
  weld: Uint32Array;
  uv: THREE.BufferAttribute;
  color: THREE.BufferAttribute;
  index: THREE.BufferAttribute;
}

/** Vertex soup that can be cut along lines, so folds land on clean edges and not across triangles. */
class Sheet {
  constructor(public v: number[][], public tri: number[]) {}
  cut(f: (p: number[]) => number) {
    const d = this.v.map(f), made = new Map<number, number>(), out: number[] = [];
    const mid = (a: number, b: number) => {
      const lo = Math.min(a, b), hi = Math.max(a, b), k = lo * 1e6 + hi;
      let m = made.get(k);
      if (m === undefined) {
        const t = d[lo] / (d[lo] - d[hi]), A = this.v[lo], B = this.v[hi];
        m = this.v.push(A.map((x, i) => x + (B[i] - x) * t)) - 1;
        made.set(k, m);
      }
      return m;
    };
    for (let i = 0; i < this.tri.length; i += 3) {
      const t = [this.tri[i], this.tri[i + 1], this.tri[i + 2]], up = t.map((k) => d[k] > 0), n = up.filter(Boolean).length;
      if (n === 0 || n === 3) { out.push(...t); continue; }
      // the corner on its own side of the line goes first
      const k = up.indexOf(n === 1), a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3];
      const ab = mid(a, b), ac = mid(a, c);
      out.push(a, ab, ac, ab, b, c, ab, c, ac);
    }
    this.tri = out;
  }
  /** Roll everything beyond a line round to the underside, or over the top. */
  fold(dx: number, dy: number, c: number, over: boolean) {
    let lo = 1e9, hi = -1e9;
    for (const p of this.v) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
    const gap = 0.003, r = gap + (hi - lo) / 2, L = Math.PI * r, at = (p: number[]) => p[0] * dx + p[1] * dy - c;
    for (let k = 0; k <= 4; k++) this.cut((p) => at(p) - (L * k) / 4);
    for (const p of this.v) {
      const s = at(p);
      if (s <= 0) continue;
      const h = over ? hi + gap - p[2] : p[2] - lo + gap, a = Math.min(Math.PI, s / r);
      const to = s < L ? h * Math.sin(a) : L - s, z = h * Math.cos(a);
      p[0] += dx * (to - s);
      p[1] += dy * (to - s);
      p[2] = over ? hi + gap - z : lo - gap + z;
    }
  }
}

const SCALE = 0.73;
/**
 * Fold a hanging garment the way it lands in a bin: sleeves tucked or flopped over, the
 * bottom turned under, creased all over. Every layer gets the same creases and keeps its
 * place in the stack, so the cloth can never cut through itself.
 */
export function crumple(src: THREE.BufferGeometry, seed: number, o: { neat: boolean; puff: number }): Folded {
  const r = new Rng(seed * 7 + 3), s = seed % 97;
  src.computeBoundingBox();
  const b = src.boundingBox!, W = ((b.max.x - b.min.x) / 2) * SCALE, H = (b.max.y - b.min.y) * SCALE, cx = (b.min.x + b.max.x) / 2;
  const P = src.getAttribute('position'), N = src.getAttribute('normal'), U = src.getAttribute('uv'), C = src.getAttribute('color');
  const flat = 0.013 / Math.max(0.05, b.max.z - b.min.z);
  const v = Array.from({ length: P.count }, (_, i) => {
    const front = N.getZ(i) > 0 ? 1 : 0;
    return [(P.getX(i) - cx) * SCALE, (P.getY(i) - b.max.y) * SCALE, P.getZ(i) * flat, U.getX(i), U.getY(i), C.getX(i), N.getX(i) * front, -N.getY(i) * front];
  });
  const S = new Sheet(v, Array.from(src.index!.array));
  const body = 0.245 * SCALE, keep = Math.min(H * 0.66, 0.33);
  // short sleeves stay out; long ones get tucked behind, or on junk thrown across the front
  if (W - body > 0.15) for (const side of [1, -1]) {
    const lean = r.range(-0.08, 0.08);
    S.fold(side * Math.cos(lean), Math.sin(lean), body + r.range(0, 0.02), !o.neat && r.next() < 0.35);
  }
  if (H - keep > 0.06) {
    const lean = r.range(-0.13, 0.13) * (o.neat ? 0.5 : 1);
    S.fold(Math.sin(lean), -Math.cos(lean), keep, false);
  }
  let lo = 1e9, hi = -1e9;
  for (const p of S.v) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
  const thick = 0.013 * o.puff, zs = thick / Math.max(0.001, hi - lo), amp = (o.neat ? 0.011 : 0.02) * (o.puff > 1 ? 0.8 : 1), bend = o.neat ? 0.035 : 0.075, twist = r.range(-0.3, 0.3) * (o.neat ? 0.4 : 1);
  const n = S.v.length, pos = new Float32Array(n * 3), relief = new Float32Array(n * 2), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), weld = new Uint32Array(n), seen = new Map<string, number>();
  // faces folded away underneath cost nothing, and what stays under a pocket or collar sinks clear of it
  const under = covered(S.v, S.tri), tri: number[] = [];
  for (let i = 0; i < S.tri.length; i += 3) if (!(under[S.tri[i]] && under[S.tri[i + 1]] && under[S.tri[i + 2]])) tri.push(S.tri[i], S.tri[i + 1], S.tri[i + 2]);
  S.v.forEach((p, i) => {
    const key = `${Math.round(p[0] * 2e4)},${Math.round(p[1] * 2e4)},${Math.round(p[2] * 2e5)}`;
    weld[i] = seen.get(key) ?? i;
    seen.set(key, weld[i]);
    let x = p[0], z = -p[1] - keep / 2;
    const a = x * 9 + 9, c = z * 9 + 5;
    // long soft folds running one way, broken up by a second set of smaller ones
    const big = 1 - Math.abs(noise(a * 0.55 + c * 0.35, c * 1.1 - a * 0.5, s) * 2 - 1), fine = 1 - Math.abs(noise(a * 1.7, c * 1.5, s + 3) * 2 - 1);
    const rise = big ** 3 + 0.3 * fine ** 2;
    const k = p[5] * (0.74 + 0.26 * Math.min(1, big * 0.85 + fine * 0.3));
    x += (noise(a * 0.6, c * 0.6, s + 5) - 0.5) * bend + z * twist * 0.5;
    z += (noise(a * 0.6, c * 0.6, s + 9) - 0.5) * bend + x * twist * 0.4;
    pos.set([x, Math.max(0, (p[2] - lo) * zs + amp * rise - (under[i] ? 0.007 : 0)), z], i * 3);
    relief.set([p[6], p[7]], i * 2);
    uv.set([p[3], p[4]], i * 2);
    col.set([k, k, k], i * 3);
  });
  return { n, pos, relief, weld, uv: new THREE.BufferAttribute(uv, 2), color: new THREE.BufferAttribute(col, 3), index: new THREE.BufferAttribute(new Uint32Array(tri), 1) };
}

/** Which corners have another layer lying over them. */
function covered(v: number[][], tri: number[]) {
  const cell = 0.02, grid = new Map<number, number[]>(), key = (i: number, j: number) => (i + 500) * 1000 + j + 500;
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [v[tri[t]], v[tri[t + 1]], v[tri[t + 2]]];
    for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / cell); i <= Math.floor(Math.max(a[0], b[0], c[0]) / cell); i++)
      for (let j = Math.floor(Math.min(a[1], b[1], c[1]) / cell); j <= Math.floor(Math.max(a[1], b[1], c[1]) / cell); j++) {
        const k = key(i, j), l = grid.get(k);
        l ? l.push(t) : grid.set(k, [t]);
      }
  }
  return v.map((p) => {
    for (const t of grid.get(key(Math.floor(p[0] / cell), Math.floor(p[1] / cell))) ?? []) {
      const a = v[tri[t]], b = v[tri[t + 1]], c = v[tri[t + 2]], D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(D) < 1e-10) continue;
      const u = ((b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])) / D, w = ((c[1] - a[1]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[1])) / D;
      if (u >= 0 && w >= 0 && u + w <= 1 && u * a[2] + w * b[2] + (1 - u - w) * c[2] > p[2] + 2e-5) return true;
    }
    return false;
  });
}

/** Height of whatever is lying in the bin so far, on a small grid. */
export class Heights {
  readonly nx: number;
  readonly nz: number;
  h: Float32Array;
  constructor(readonly hx: number, readonly hz: number, readonly cell = 0.02) {
    this.nx = Math.ceil((2 * hx) / cell) + 1;
    this.nz = Math.ceil((2 * hz) / cell) + 1;
    this.h = new Float32Array(this.nx * this.nz);
  }
  at(x: number, z: number, h = this.h) {
    const u = Math.max(0, Math.min(this.nx - 1.001, (x + this.hx) / this.cell)), v = Math.max(0, Math.min(this.nz - 1.001, (z + this.hz) / this.cell));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.nx + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + this.nx] * (1 - a) + h[k + this.nx + 1] * a) * b;
  }
  /** Add a piece on top. */
  raise(p: ArrayLike<number>, tri: ArrayLike<number>) {
    const { nx, nz, h, cell, hx, hz } = this;
    const put = (i: number, j: number, y: number) => { if (i >= 0 && j >= 0 && i < nx && j < nz && h[j * nx + i] < y) h[j * nx + i] = y; };
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
      const ax = (p[a] + hx) / cell, az = (p[a + 2] + hz) / cell, bx = (p[b] + hx) / cell, bz = (p[b + 2] + hz) / cell, qx = (p[c] + hx) / cell, qz = (p[c + 2] + hz) / cell;
      put(Math.round(ax), Math.round(az), p[a + 1]);
      const D = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz);
      if (Math.abs(D) < 1e-9) continue;
      const x1 = Math.floor(Math.max(ax, bx, qx)), z1 = Math.floor(Math.max(az, bz, qz));
      for (let j = Math.ceil(Math.min(az, bz, qz)); j <= z1; j++) for (let i = Math.ceil(Math.min(ax, bx, qx)); i <= x1; i++) {
        const u = ((bz - qz) * (i - qx) + (qx - bx) * (j - qz)) / D, v = ((qz - az) * (i - qx) + (ax - qx) * (j - qz)) / D;
        if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) put(i, j, u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1]);
      }
    }
  }
  /**
   * The surface a cloth would make lying over all this: bridges the dips, slides off steps
   * gently, and is nowhere lower than what is under it.
   */
  over(x: number, z: number, reach: number) {
    const { nx, nz, cell } = this, r = 2, R = reach + 0.03, clamp = (v: number, n: number) => Math.max(0, Math.min(n - 1, v));
    // only the part under the piece, plus what the filters reach for
    const i0 = clamp(Math.floor((x - R + this.hx) / cell) - 4, nx), i1 = clamp(Math.ceil((x + R + this.hx) / cell) + 4, nx), j0 = clamp(Math.floor((z - R + this.hz) / cell) - 4, nz), j1 = clamp(Math.ceil((z + R + this.hz) / cell) + 4, nz);
    let src = this.h;
    for (let step = 0; step < 4; step++) {
      const out = new Float32Array(src.length), wide = step % 2 === 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        let top = -1e9, sum = 0;
        for (let k = -r; k <= r; k++) {
          let u = wide ? i + k : i, v = wide ? j : j + k;
          if (u < i0) u = i0; else if (u > i1) u = i1;
          if (v < j0) v = j0; else if (v > j1) v = j1;
          const q = src[v * nx + u];
          if (q > top) top = q;
          sum += q;
        }
        out[j * nx + i] = step < 2 ? top : sum / (2 * r + 1);
      }
      src = out;
    }
    return src;
  }
}

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
/** Smooth normals for a draped piece, leaning with the relief of the original garment. */
export function shadeCloth(f: Folded, p: Float32Array, out: Float32Array, yaw: number) {
  const { weld, relief, n } = f, tri = f.index.array, cs = Math.cos(yaw), sn = Math.sin(yaw);
  out.fill(0);
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    B.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
    C.set(p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]);
    B.cross(C);
    for (const k of [tri[t], tri[t + 1], tri[t + 2]]) {
      const w = weld[k] * 3;
      out[w] += B.x; out[w + 1] += B.y; out[w + 2] += B.z;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    const w = weld[i] * 3;
    A.set(out[w], out[w + 1], out[w + 2]);
    if (w !== i * 3) out.set([A.x, A.y, A.z], i * 3);
  }
  for (let i = 0; i < n; i++) {
    A.set(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]).normalize();
    const rx = relief[i * 2] * 0.5, rz = relief[i * 2 + 1] * 0.5;
    A.x += rx * cs + rz * sn;
    A.z += -rx * sn + rz * cs;
    A.normalize();
    out[i * 3] = A.x; out[i * 3 + 1] = A.y; out[i * 3 + 2] = A.z;
  }
}
