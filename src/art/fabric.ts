import * as THREE from 'three';
import type { Fabric } from '../data/types';

const N = 128;
/** Height functions on a 0-1 tile. Each returns roughly 0-1. */
const H: Record<Fabric, (x: number, y: number, r: () => number) => number> = {
  jersey: (x, y) => 0.5 + 0.5 * Math.sin(x * 6.283 * 16) * Math.abs(Math.sin(y * 6.283 * 12)),
  fleece: (_x, _y, r) => r(),
  knit: (x, y) => { const c = (x * 10) % 1, s = c < 0.5 ? c : 1 - c; return Math.abs(Math.sin((y * 14 + s * 1.6) * 3.1416)) * (0.4 + s); },
  cable: (x, y) => { const c = (x * 3) % 1, w = 0.5 + 0.22 * Math.sin(y * 6.283 * 2 + Math.floor(x * 3) * 3.14); const d = Math.min(Math.abs(c - w), Math.abs(c - 1 + w)); return d < 0.14 ? 1 - d * 3 : 0.32 + 0.15 * Math.sin(x * 6.283 * 18) * Math.sin(y * 6.283 * 14); },
  denim: (x, y, r) => 0.5 + 0.42 * Math.sin((x + y) * 6.283 * 14) + 0.2 * (r() - 0.5),
  twill: (x, y) => 0.5 + 0.35 * Math.sin((x + y) * 6.283 * 18),
  flannel: (x, y, r) => 0.35 * r() + 0.3 * Math.abs(Math.sin(x * 6.283 * 12) * Math.sin(y * 6.283 * 12)),
  nylon: (x, y) => ((x * 6) % 1 < 0.06 || (y * 6) % 1 < 0.06 ? 0.7 : 0.45),
  leather: () => 0,
  suede: (_x, _y, r) => 0.7 * r(),
  canvas: (x, y) => ((Math.floor(x * 24) + Math.floor(y * 24)) % 2 ? Math.sin(((x * 24) % 1) * 3.14) : Math.sin(((y * 24) % 1) * 3.14)),
  cord: (x) => Math.abs(Math.sin(x * 3.1416 * 12)) ** 0.6,
  mesh: (x, y) => { const a = ((x * 14) % 1) - 0.5, b = ((y * 14 + (Math.floor(x * 14) % 2) * 0.5) % 1) - 0.5; return Math.hypot(a, b) < 0.27 ? 0 : 1; },
  satin: () => 0.5,
  wool: (_x, _y, r) => r(),
};
/** bump strength, roughness, tile size in metres */
export const FEEL: Record<Fabric, [number, number, number]> = {
  jersey: [0.18, 0.92, 0.05], fleece: [0.3, 0.97, 0.09], knit: [0.75, 0.95, 0.075], cable: [1.1, 0.95, 0.16], denim: [0.4, 0.9, 0.05], twill: [0.25, 0.88, 0.04],
  flannel: [0.35, 0.97, 0.06], nylon: [0.16, 0.42, 0.06], leather: [0.35, 0.42, 0.11], suede: [0.3, 0.98, 0.07], canvas: [0.4, 0.92, 0.055], cord: [0.7, 0.93, 0.06], mesh: [0.4, 0.8, 0.05], satin: [0, 0.36, 0.1], wool: [0.45, 1, 0.08],
};

const cache = new Map<Fabric, THREE.CanvasTexture>();
export function fabricNormal(f: Fabric): THREE.CanvasTexture {
  const hit = cache.get(f);
  if (hit) return hit;
  let s = 9;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = H[f](x / N, y / N, r);
  if (f === 'leather') {
    // pebbled grain: distance to the nearest of a wrapped set of points
    const P = Array.from({ length: 220 }, () => [r() * N, r() * N]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 1e9, b = 1e9;
      for (const [px, py] of P) {
        let dx = Math.abs(px - x), dy = Math.abs(py - y);
        if (dx > N / 2) dx = N - dx;
        if (dy > N / 2) dy = N - dy;
        const d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      h[y * N + x] = Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 3);
    }
  }
  if (f === 'fleece' || f === 'wool' || f === 'suede') {
    const c = h.slice();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let t = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) t += c[((y + j + N) % N) * N + ((x + i + N) % N)];
      h[y * N + x] = t / 9 * 1.6;
    }
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  const im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = (i: number, j: number) => h[((y + j + N) % N) * N + ((x + i + N) % N)];
    const nx = (at(-1, 0) - at(1, 0)) * 1.4, ny = (at(0, -1) - at(0, 1)) * 1.4, l = Math.hypot(nx, ny, 1);
    const o = (y * N + x) * 4;
    im.data[o] = (nx / l) * 127 + 128;
    im.data[o + 1] = (-ny / l) * 127 + 128;
    im.data[o + 2] = (1 / l) * 127 + 128;
    im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  cache.set(f, t);
  return t;
}

/** How much a cloth creases, how uneven its yarn is, and how much light its fuzz catches at the edges. */
export const DRAPE: Record<Fabric, [number, number, number]> = {
  jersey: [0.3, 0.05, 0.1], fleece: [0.2, 0.1, 0.28], knit: [0.12, 0.08, 0.22], cable: [0.08, 0.08, 0.24], denim: [0.34, 0.17, 0], twill: [0.34, 0.07, 0], flannel: [0.24, 0.12, 0.26], nylon: [0.5, 0, 0], leather: [0.42, 0.03, 0],
  suede: [0.24, 0.1, 0.2], canvas: [0.36, 0.09, 0], cord: [0.22, 0.08, 0.16], mesh: [0.26, 0.03, 0], satin: [0.46, 0.02, 0], wool: [0.14, 0.18, 0.32],
};
let creases: THREE.CanvasTexture | undefined;
/** Soft folds that wander downwards, as normals. One tile is about 60 cm of cloth. */
export function creaseNormal() {
  if (creases) return creases;
  const S = 256, h = new Float32Array(S * S);
  let s = 77;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 46; k++) {
    // a fold: a wandering line with a soft ridge, drawn wrapped
    let x = r() * S, y = r() * S, a = 1.571 + (r() - 0.5) * 1.5;
    const len = 40 + r() * 110, w = 4 + r() * 9, amp = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.65);
    for (let q = 0; q < len; q++) {
      const e = amp * Math.sin((q / len) * Math.PI) * 0.16, R = Math.ceil(w * 2);
      for (let j = -R; j <= R; j += 1) {
        const px = (Math.round(x - Math.sin(a) * j) % S + S) % S, py = (Math.round(y + Math.cos(a) * j) % S + S) % S;
        h[py * S + px] += e * Math.exp(-(j * j) / (w * w));
      }
      x += Math.cos(a); y += Math.sin(a); a += (r() - 0.5) * 0.16;
    }
  }
  for (let pass = 0; pass < 5; pass++) {
    const c = h.slice();
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let t = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) t += c[((y + j + S) % S) * S + ((x + i + S) % S)];
      h[y * S + x] = t / 9;
    }
  }
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!, im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = (i: number, j: number) => h[((y + j + S) % S) * S + ((x + i + S) % S)];
    const nx = (v(-2, 0) - v(2, 0)) * 1.5, ny = (v(0, -2) - v(0, 2)) * 1.5, l = Math.hypot(nx, ny, 1), o = (y * S + x) * 4;
    im.data[o] = (nx / l) * 127 + 128; im.data[o + 1] = (-ny / l) * 127 + 128; im.data[o + 2] = (1 / l) * 127 + 128; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  creases = new THREE.CanvasTexture(cv);
  creases.wrapS = creases.wrapT = THREE.RepeatWrapping;
  creases.anisotropy = 4;
  return creases;
}
