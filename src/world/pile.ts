import * as THREE from 'three';
import type { ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import type { Model } from '../data/types';
import { Rng } from '../sim/rng';

/** Smooth value noise, 0-1. */
const hash = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x: number, y: number, s: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
};

/**
 * Turns a garment that hangs into one that was thrown: bottom folded under, sleeves
 * flopped wherever, creases all over, lying face up.
 */
export function toss(src: THREE.BufferGeometry, seed: number): THREE.BufferGeometry {
  const g = src.clone(), r = new Rng(seed * 7 + 3);
  g.computeBoundingBox();
  const b = g.boundingBox!, H = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2;
  const top = b.max.y, keep = Math.min(H * 0.6, 0.46), fold = top - keep, cy = top - keep / 2;
  const arms = [r.next(), r.next()], tilt = r.range(-0.25, 0.25), s = seed % 97;
  const wide = 0.235, p = g.getAttribute('position') as THREE.BufferAttribute, c = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) - cx, y = p.getY(i), z = p.getZ(i) * 0.55;
    if (y < fold) {
      const d = fold - y;
      y = fold + Math.min(d * 0.82, keep * 0.92);
      z = -0.03 - z * 0.7 - 0.022 * Math.min(1, d / 0.05);
    }
    const a = Math.abs(x) - wide, sg = Math.sign(x);
    if (a > 0) {
      const way = arms[sg > 0 ? 0 : 1];
      if (way < 0.45) { x = sg * (wide - a * 0.8); z -= 0.03 * Math.min(1, a / 0.04) + 0.01; }
      else if (way < 0.65) { x = sg * (wide - a * 0.9); z += 0.036 * Math.min(1, a / 0.04); y -= a * 0.5; }
      else { x = sg * (wide + a * 0.5); y += a * (way - 0.6) * 1.6; }
    }
    y -= cy;
    const u = x * 7 + 9, v = y * 7 + 5;
    const ridge = 1 - Math.abs(noise(u + v * 0.6, v - u * 0.4, s) * 2 - 1), fine = 1 - Math.abs(noise(u * 2.3, v * 2.1, s + 3) * 2 - 1);
    x += (noise(u * 0.8, v * 0.8, s + 5) - 0.5) * 0.09;
    y += (noise(u * 0.8, v * 0.8, s + 9) - 0.5) * 0.09 + x * tilt;
    z += ridge * ridge * 0.042 + fine * 0.01 - (x * x + y * y) * 0.42;
    p.setXYZ(i, x * 0.74, z * 0.9, -y * 0.74);
    const k = c.getX(i) * (0.62 + 0.38 * Math.min(1, ridge * 0.9 + fine * 0.3));
    c.setXYZ(i, k, k, k);
  }
  g.computeVertexNormals();
  g.computeBoundingBox();
  return g;
}

interface Tween { o: THREE.Object3D; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Quaternion; q1: THREE.Quaternion; t: number; len: number; arc: number }
export interface Spot { item: Item | null; mesh: THREE.Mesh | null; pos: THREE.Vector3; covers: THREE.Mesh[]; pulls: number; done: number; state: 'hidden' | 'up' | 'aside' | 'gone' }
export interface BinBox { x: number; z: number; w: number; d: number }

/** Clothes nobody wants, reused across every bin as the stuff you dig through. */
export class PileKit {
  private geo = new Map<string, THREE.BufferGeometry>();
  readonly junk: { model: Model; mat: THREE.Material }[] = [];
  constructor(private f: ItemFactory, private detailed: boolean) {
    const pick: [string, number][] = [['x-blank-tee', 6], ['x-plain-pullover-hoodie', 4], ['x-regular-fit-jeans', 0], ['x-flannel-shirt', 0], ['x-cable-knit-sweater', 0], ['x-pleated-khakis', 0], ['x-sweatpants', 1], ['x-basic-zip-hoodie', 3], ['x-members-bomber', 1], ['x-long-sleeve-tee', 5], ['x-denim-jacket', 2], ['x-striped-tee', 0], ['x-cargo-pants', 1], ['x-striped-knit-sweater', 2]];
    pick.forEach(([id, color], i) => {
      const d = DESIGN[id];
      if (!d) return;
      const it: Item = { uid: `junk${i}`, design: id, brand: d.brands[0], color: color % d.colors.length, size: 'M', cond: 'Worn', made: '', seed: i * 31 + 7, price: 1, tag: 'white' };
      this.junk.push({ model: d.model, mat: this.f.low(it).material as THREE.Material });
    });
  }
  shape(m: Model, seed: number) {
    const v = seed % 3, k = `${m}${v}`;
    let g = this.geo.get(k);
    if (!g) {
      const s = this.f.shape(m);
      this.geo.set(k, (g = toss(this.detailed ? s.main : s.low, v * 13 + m.length)));
    }
    return g;
  }
}

/** One blue bin: a heap of junk with a few real pieces buried in it. */
export class Pile {
  readonly group = new THREE.Group();
  spots: Spot[] = [];
  focus = 0;
  private tweens: Tween[] = [];
  private top = 0.74;

  constructor(private f: ItemFactory, private kit: PileKit, private b: BinBox, private n: number) {}

  private junk(r: Rng, x: number, y: number, z: number) {
    const j = r.pick(this.kit.junk);
    const m = new THREE.Mesh(this.kit.shape(j.model, r.int(0, 99)), j.mat);
    this.lay(m, r, x, y, z);
    return m;
  }
  private lay(m: THREE.Object3D, r: Rng, x: number, y: number, z: number) {
    m.rotation.set(r.gauss() * 0.1, r.next() * 6.283, r.gauss() * 0.1);
    m.position.copy(this.fit(m as THREE.Mesh, new THREE.Vector3(this.b.x + x, y, this.b.z + z), m.quaternion));
    m.castShadow = m.receiveShadow = true;
    this.group.add(m);
  }

  /** Nudge a resting place until no part of the piece goes through the walls. The tub narrows
   * towards the bottom, so what counts as a wall depends on the height of each bit of cloth. */
  private fit(m: THREE.Mesh, at: THREE.Vector3, q: THREE.Quaternion) {
    const P = m.geometry.getAttribute('position'), v = new THREE.Vector3(), step = Math.max(1, Math.floor(P.count / 500)), out = at.clone();
    for (let pass = 0; pass < 2; pass++) {
      let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
      for (let i = 0; i < P.count; i += step) {
        v.fromBufferAttribute(P, i).applyQuaternion(q).add(out);
        const slope = Math.min(1, Math.max(0, (v.y - 0.18) / 0.56)), inset = (this.b.w / 2) * (0.2 - 0.14 * slope) + 0.02;
        const dx = v.x - this.b.x, dz = v.z - this.b.z, hx = this.b.w / 2 - inset, hz = this.b.d / 2 - inset;
        x1 = Math.max(x1, dx - hx); x0 = Math.max(x0, -dx - hx);
        z1 = Math.max(z1, dz - hz); z0 = Math.max(z0, -dz - hz);
      }
      // too wide for the tub at this height: centre it and let it ride up a little
      out.x += x0 && x1 ? (x0 - x1) / 2 : x0 - x1;
      out.z += z0 && z1 ? (z0 - z1) / 2 : z0 - z1;
      if ((x0 && x1) || (z0 && z1)) out.y += 0.05;
    }
    return out;
  }

  /** Fresh heap for the day. Pieces already checked sit on top. */
  rebuild(items: (Item | null)[], read: Set<string>, loose: Set<string>, seed: number) {
    for (const s of this.spots) if (s.mesh) this.f.dispose(s.mesh);
    this.group.clear();
    this.tweens = [];
    const r = new Rng(seed);
    const { w, d } = this.b;
    // the depths, then a layer wedged in between the good spots
    for (let i = 0; i < 12; i++) this.junk(r, (((i % 6) + 0.5) / 6 - 0.5) * w * 0.86 + r.gauss() * 0.04, 0.36 + (i % 3) * 0.035, (i < 6 ? -0.24 : 0.24) * d + r.gauss() * 0.04);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283 + r.gauss() * 0.1; // most of it banked up around the sides
      this.junk(r, Math.cos(a) * w * 0.42, 0.505 + (i % 2) * 0.03, Math.sin(a) * d * 0.4);
    }
    this.spots = Array.from({ length: this.n }, (_, i) => {
      const x = ((i % 4) / 3 - 0.5) * (w - 0.56) + r.gauss() * 0.03, z = (Math.floor(i / 4) - 0.5) * (d - 0.54) + r.gauss() * 0.03;
      const pulls = r.weighted([1, 2, 3], (k) => 4 - k);
      const s: Spot = { item: null, mesh: null, pos: new THREE.Vector3(x, 0, z), covers: [], pulls, done: 0, state: 'gone' };
      const it = items[i] ?? null;
      if (it) this.fill(s, it, r, read.has(it.uid));
      // already pulled out before a reload: leave it lying there with its tag showing
      if (it && s.state === 'hidden' && loose.has(it.uid)) {
        s.state = 'up';
        s.mesh!.position.y = 0.86;
      }
      if (s.state === 'hidden') for (let k = 0; k < pulls; k++) s.covers.push(this.junk(r, x + r.gauss() * 0.05, 0.615 + k * 0.05 + r.next() * 0.012, z + r.gauss() * 0.04));
      return s;
    });
    this.focus = Math.max(0, this.spots.findIndex((s) => s.state !== 'gone'));
  }
  private fill(s: Spot, it: Item, r: Rng, seen: boolean) {
    const m = this.f.low(it);
    m.geometry = this.kit.shape(DESIGN[it.design].model, it.seed);
    s.item = it;
    s.mesh = m;
    s.state = seen ? 'aside' : 'hidden';
    this.lay(m, r, s.pos.x, seen ? this.top - 0.05 : 0.565, s.pos.z);
  }

  put(i: number, it: Item) {
    const s = this.spots[i];
    if (s.mesh) return;
    this.fill(s, it, new Rng(it.seed), true);
    if (this.spots[this.focus]?.state === 'gone') this.focus = i;
  }
  take(i: number) {
    const s = this.spots[i];
    if (!s?.mesh) return;
    this.tweens = this.tweens.filter((t) => t.o !== s.mesh);
    this.f.dispose(s.mesh);
    s.mesh.removeFromParent();
    s.mesh = s.item = null;
    s.state = 'gone';
  }
  aside(i: number) {
    const s = this.spots[i];
    if (s.state !== 'up' || !s.mesh) return;
    s.state = 'aside';
    this.move(s.mesh, new THREE.Vector3(this.b.x + s.pos.x, this.top - 0.05, this.b.z + s.pos.z), new THREE.Euler(0, new Rng(s.item!.seed).next() * 6.28, 0), 0.35, 0.05);
  }
  get left() { return this.spots.filter((s) => s.state !== 'gone').length; }
  get seen() { return this.spots.filter((s) => s.state !== 'hidden').length; }

  private move(o: THREE.Object3D, p1: THREE.Vector3, e: THREE.Euler, len: number, arc: number) {
    this.tweens = this.tweens.filter((t) => t.o !== o);
    this.tweens.push({ o, p0: o.position.clone(), p1, q0: o.quaternion.clone(), q1: new THREE.Quaternion().setFromEuler(e), t: 0, len, arc });
  }
  /** One tug on the heap. True once the piece underneath is out. */
  pull(i: number, side: number): boolean {
    const s = this.spots[i];
    this.focus = i;
    if (s.state !== 'hidden' || !s.mesh) return s.state === 'up' || s.state === 'aside';
    const c = s.covers.pop();
    s.done++;
    if (c) {
      // whatever was on top gets thrown towards the edge, away from anything still buried
      const r = new Rng(Math.floor(Math.random() * 1e9)), far = Math.sign(s.pos.x || 1) * (this.b.w / 2 - 0.34);
      const e = new THREE.Euler(r.gauss() * 0.12, r.next() * 6.28, r.gauss() * 0.12);
      const to = this.fit(c, new THREE.Vector3(this.b.x + far * r.range(0.7, 1), 0.6 + r.next() * 0.05, this.b.z - side * r.range(0.1, this.b.d / 2 - 0.29)), new THREE.Quaternion().setFromEuler(e));
      this.move(c, to, e, 0.42, 0.34);
      // and its neighbours shift a little
      for (const o of this.spots) if (o !== s) for (const q of o.covers) if (q.position.distanceTo(s.mesh.position) < 0.55) this.move(q, q.position.clone().add(new THREE.Vector3(r.gauss() * 0.012, r.next() * 0.01, r.gauss() * 0.012)), new THREE.Euler(q.rotation.x + r.gauss() * 0.05, q.rotation.y + r.gauss() * 0.08, q.rotation.z), 0.3, 0.02);
    }
    if (s.covers.length) return false;
    s.state = 'up';
    this.move(s.mesh, new THREE.Vector3(this.b.x + s.pos.x * 0.9, 0.98, this.b.z + s.pos.z * 0.75 + side * 0.04), new THREE.Euler(side * 0.42, side > 0 ? 0 : Math.PI, 0), 0.45, 0.12);
    return true;
  }
  update(dt: number) {
    for (const t of this.tweens) {
      t.t = Math.min(1, t.t + dt / t.len);
      const k = 1 - (1 - t.t) ** 3;
      t.o.position.lerpVectors(t.p0, t.p1, k);
      t.o.position.y += Math.sin(Math.PI * k) * t.arc;
      t.o.quaternion.slerpQuaternions(t.q0, t.q1, k);
    }
    const busy = this.tweens.length > 0;
    this.tweens = this.tweens.filter((t) => t.t < 1);
    return busy;
  }
  /** Where to draw the marker for a spot. */
  marker(i: number, out: THREE.Vector3) {
    const s = this.spots[i];
    if (s.state === 'up' && s.mesh) return out.copy(s.mesh.position).add(new THREE.Vector3(0, 0.06, 0));
    return out.set(this.b.x + s.pos.x, this.top, this.b.z + s.pos.z);
  }
}
