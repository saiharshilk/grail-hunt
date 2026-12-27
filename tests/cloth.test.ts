import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crumple, Heights } from '../src/world/cloth';

/** A hollow box about the size of a shirt with sleeves. */
function shirt() {
  const g = new THREE.BoxGeometry(1.3, 0.75, 0.16, 24, 14, 2).translate(0, -0.375, 0), n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return g;
}
describe('clothes in the bins', () => {
  it.each([[true, 1], [false, 1], [false, 2]])('fold small, stay finite and keep only visible faces (neat %s, puff %s)', (neat, puff) => {
    for (let seed = 0; seed < 6; seed++) {
      const f = crumple(shirt(), seed, { neat, puff }), x: number[] = [], h: number[] = [];
      for (const v of f.pos) expect(Number.isFinite(v)).toBe(true);
      for (let i = 0; i < f.n; i++) { x.push(f.pos[i * 3]); h.push(f.pos[i * 3 + 1]); }
      expect(Math.min(...h)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...h)).toBeLessThan(0.06);
      expect(Math.max(...x) - Math.min(...x)).toBeLessThan(0.62);
      expect(f.index.count).toBeGreaterThan(300);
      expect(Math.max(...f.index.array)).toBeLessThan(f.n);
    }
  });
  it('are never laid lower than what is under them', () => {
    const H = new Heights(0.8, 0.5);
    for (let i = 0; i < H.h.length; i++) H.h[i] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 0.3;
    const D = H.over(0.1, -0.05, 0.25);
    for (let z = -0.28; z < 0.18; z += 0.02) for (let x = -0.13; x < 0.33; x += 0.02) expect(H.at(x, z, D)).toBeGreaterThanOrEqual(H.at(x, z) - 1e-5);
  });
});
