import { NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG, SECTION } from '../src/data/catalog';
import META from '../src/data/garment-meta.json';
import { HOME, SHOPS } from '../src/data/shops';
import { ACCESSORIES, BAGS, HATS, MODELS, SHOES } from '../src/data/shapes';

const DIR = new URL('../public/models/', import.meta.url).pathname;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const hard: string[] = [...SHOES, ...BAGS, ...HATS, ...ACCESSORIES];
const within = (l: readonly string[], m: string) => l.includes(m);
const KNOWN = new Set(['fabric', 'main', 'metal', 'cord', 'button', 'sole', 'outsole', 'lace', 'inner', 'trim', 'wood']);
/** metres: [min, max] for width, height */
const SIZE = (m: string): [[number, number], [number, number]] =>
  within(SHOES, m) ? [[0.25, 0.36], [0.04, 0.42]] : within(BAGS, m) ? [[0.2, 0.5], [0.13, 0.62]] : within(HATS, m) ? [[0.17, 0.42], [0.06, 0.32]] : within(ACCESSORIES, m) ? [[0.08, 0.36], [0.025, 0.36]] : [[0.3, 1.05], [0.4, 1.4]];

async function read(m: string) {
  const doc = await io.read(`${DIR}${m}.glb`);
  const prims: { low: boolean; mat: string; p: Primitive; w: number[] }[] = [];
  for (const n of doc.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() ?? []) prims.push({ low: /_low/.test(n.getName()), mat: p.getMaterial()?.getName() ?? '', p, w: n.getWorldMatrix() });
  return prims;
}
function inspect(p: Primitive, w: number[]) {
  const P = p.getAttribute('POSITION')!, N = p.getAttribute('NORMAL')!, U = p.getAttribute('TEXCOORD_0'), C = p.getAttribute('COLOR_0'), I = p.getIndices()!;
  const lo = [9, 9, 9], hi = [-9, -9, -9], v = [0, 0, 0], at = (i: number) => { P.getElement(i, v); return [0, 1, 2].map((k) => w[k] * v[0] + w[4 + k] * v[1] + w[8 + k] * v[2] + w[12 + k]); };
  const pos: number[][] = [];
  let bad = 0, uvOut = 0, dark = 0;
  for (let i = 0; i < P.getCount(); i++) {
    const q = at(i);
    pos.push(q);
    if (!q.every(Number.isFinite)) bad++;
    q.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); });
    const n = N.getElement(i, [0, 0, 0]);
    if (Math.abs(Math.hypot(n[0], n[1], n[2]) - 1) > 0.1) bad++;
    if (U) { const u = U.getElement(i, [0, 0]); if (u.some((x) => !Number.isFinite(x) || x < -0.02 || x > 1.02)) uvOut++; }
    if (C && C.getElement(i, [0, 0, 0, 0])[0] < 0.15) dark++;
  }
  let flipped = 0, thin = 0, tris = 0, range = 0, smear = 0;
  const uv = (i: number) => U!.getElement(i, [0, 0]);
  for (let t = 0; t < I.getCount(); t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => I.getScalar(t + k));
    if (Math.max(a, b, c) >= pos.length) { range++; continue; }
    tris++;
    if (U) { const x = [a, b, c].map((i) => uv(i)[0]); if (Math.min(...x) < 0.49 && Math.max(...x) > 0.51) smear++; }
    const e = [0, 1, 2].map((k) => pos[b][k] - pos[a][k]), f = [0, 1, 2].map((k) => pos[c][k] - pos[a][k]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-10) { thin++; continue; }
    const s = [0, 0, 0];
    for (const i of [a, b, c]) N.getElement(i, v).forEach((x, k) => { s[k] += x; });
    if (g[0] * s[0] + g[1] * s[1] + g[2] * s[2] < 0) flipped++;
  }
  return { lo, hi, bad, uvOut, dark, flipped, thin, tris, range, smear, n: pos.length };
}

describe('model files', () => {
  it('has one file per shape and nothing left over', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.glb')).map((f) => f.replace('.glb', ''));
    expect(files.sort()).toEqual([...MODELS, 'hangers', ...[...SHOPS, HOME].map((s) => `store${s.files}`)].sort());
    expect(MODELS.filter((m) => !SECTION[m])).toEqual([]);
    expect(MODELS.filter((m) => !CATALOG.some((d) => d.model === m)), 'shapes nothing uses').toEqual([]);
  });
  it.each(MODELS)('%s is sound', async (m) => {
    const prims = await read(m);
    for (const low of [false, true]) {
      const set = prims.filter((x) => x.low === low);
      expect(set.length, `${m} ${low ? 'low' : 'high'} is missing`).toBeGreaterThan(0);
      expect(set.some((x) => x.mat === (hard.includes(m) ? 'main' : 'fabric')), 'no painted surface').toBe(true);
      const lo = [9, 9, 9], hi = [-9, -9, -9];
      let flipped = 0, tris = 0;
      for (const { p, mat, w } of set) {
        expect(KNOWN.has(mat), `unknown material ${mat}`).toBe(true);
        for (const a of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) expect(p.getAttribute(a), `${mat} lacks ${a}`).toBeTruthy();
        const r = inspect(p, w);
        expect(r.bad, `${mat}: broken positions or normals`).toBe(0);
        expect(r.range, `${mat}: indices out of range`).toBe(0);
        if (mat === 'main' || mat === 'fabric') expect(r.uvOut, `${mat}: UVs off the texture`).toBe(0);
        // the texture is front | back, so no triangle may straddle the middle (shoes use one picture)
        if ((mat === 'main' || mat === 'fabric') && !within(SHOES, m)) expect(r.smear, `${mat}: triangles smeared across front and back`).toBe(0);
        expect(r.dark / r.n, `${mat}: mostly black shading`).toBeLessThan(0.05);
        flipped += r.flipped;
        tris += r.tris;
        r.lo.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], r.hi[k]); });
      }
      expect(flipped / tris, `${low ? 'low' : 'high'}: faces inside out`).toBeLessThan(0.03);
      const [W, H] = SIZE(m);
      expect(hi[0] - lo[0], 'width').toBeGreaterThan(W[0]);
      expect(hi[0] - lo[0], 'width').toBeLessThan(W[1]);
      expect(hi[1] - lo[1], 'height').toBeGreaterThan(H[0]);
      expect(hi[1] - lo[1], 'height').toBeLessThan(H[1]);
      // symmetric left to right, so nothing slid off its hanger
      if (!within(SHOES, m)) expect(Math.abs(hi[0] + lo[0]), 'off centre').toBeLessThan(0.06);
    }
  });
  it('has sewing data for every garment', () => {
    for (const m of MODELS.filter((x) => !hard.includes(x))) expect((META as Record<string, { box: number[] }>)[m]?.box, m).toHaveLength(4);
  });
  it.each([...SHOPS, HOME])('has a complete $name with its baked light', async ({ files, signs, layout }) => {
    const prims = await read(`store${files}`);
    expect([...new Set(prims.map((x) => x.mat))].sort()).toEqual(['ceiling', 'chrome', 'floor', 'glass', 'light', 'sign', 'sky', 'vc', 'wall', 'wood']);
    // the signs in the model were cut from the list the game paints
    for (const x of [...layout.racks, ...layout.bins, ...layout.shelves, ...(layout.case ? [layout.case] : [])]) expect(signs, x.sign).toContain(x.sign);
    expect(signs.length).toBeLessThanOrEqual(32);
    for (const { mat, p, w } of prims) {
      const r = inspect(p, w);
      expect(r.bad + r.range, mat).toBe(0);
      if (!['glass', 'sky', 'light', 'chrome'].includes(mat)) expect(p.getAttribute('TEXCOORD_1'), `${mat} has no lightmap UVs`).toBeTruthy();
    }
    expect(existsSync(`${DIR}lightmap${files}.jpg`) && statSync(`${DIR}lightmap${files}.jpg`).size).toBeGreaterThan(300_000);
  });
  it('has both hangers', async () => {
    const doc = await io.read(`${DIR}hangers.glb`);
    expect(doc.getRoot().listNodes().map((n) => n.getName())).toEqual(expect.arrayContaining(['hanger', 'cliphanger']));
  });
});
