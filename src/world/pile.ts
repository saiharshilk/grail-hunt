import * as THREE from 'three';
import type { ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import type { Model } from '../data/types';
import { Rng } from '../sim/rng';
import { crumple, Heights, shadeCloth, type Folded } from './cloth';

/** One piece of cloth lying in the heap. Its vertices are in bin space. */
interface Piece {
  f: Folded;
  mesh: THREE.Mesh;
  rest: Float32Array;
  /** its own height on the bin's grid, so settling the heap does not redraw every triangle */
  stamp: Float32Array | null;
  x: number;
  z: number;
  yaw: number;
  /** how far it reaches from its middle */
  reach: number;
  anim: { from: Float32Array; phase: Float32Array | null; t: number; len: number; arc: number; gone?: boolean } | null;
}
export interface Spot { item: Item | null; mesh: THREE.Mesh | null; piece: Piece | null; pos: THREE.Vector3; covers: Piece[]; pulls: number; done: number; state: 'hidden' | 'up' | 'aside' | 'gone' }
export interface BinBox { x: number; z: number; w: number; d: number }

const PUFFY: Partial<Record<Model, number>> = { puffer: 2, parka: 1.7, vest: 1.8, coat: 1.3, moto: 1.2 };

/** Clothes nobody wants, reused across every bin as the stuff you dig through. */
export class PileKit {
  private geo = new Map<string, Folded>();
  readonly junk: { model: Model; mat: THREE.Material }[] = [];
  constructor(private f: ItemFactory, private detailed: boolean) {
    const pick: [string, number][] = [['x-blank-tee', 6], ['x-plain-pullover-hoodie', 4], ['x-regular-fit-jeans', 0], ['x-flannel-shirt', 0], ['x-cable-knit-sweater', 0], ['x-pleated-khakis', 0], ['x-sweatpants', 1], ['x-basic-zip-hoodie', 3], ['x-members-bomber', 1], ['x-long-sleeve-tee', 5], ['x-denim-jacket', 2], ['x-striped-tee', 0], ['x-cargo-pants', 1], ['x-striped-knit-sweater', 2]];
    pick.forEach(([id, color], i) => {
      const d = DESIGN[id];
      if (!d) return;
      const it: Item = { uid: `junk${i}`, design: id, brand: d.brands[0], color: color % d.colors.length, size: 'M', cond: 'Worn', made: '', seed: i * 31 + 7, price: 1, tag: 'white' };
      this.junk.push({ model: d.model, mat: this.f.low(it, false, detailed ? 1024 : 512).material as THREE.Material });
    });
  }
  shape(m: Model, seed: number, neat: boolean) {
    const v = seed % 3, k = `${m}${v}${neat}`;
    let g = this.geo.get(k);
    if (!g) {
      const s = this.f.shape(m);
      this.geo.set(k, (g = crumple(s.main, v * 13 + m.length, { neat, puff: PUFFY[m] ?? 1 })));
    }
    return g;
  }
  /** Sharp enough to read a print from the edge of the bin. */
  item(it: Item, lite = false) { return this.f.low(it, false, this.detailed && !lite ? 1024 : 512); }
}

/**
 * One blue bin: a heap of junk with a few real pieces buried in it. Every piece is draped
 * over whatever was already there, so nothing in the heap cuts through anything else.
 */
export class Pile {
  readonly group = new THREE.Group();
  spots: Spot[] = [];
  focus = 0;
  /** bottom to top */
  private stack: Piece[] = [];
  /** covers thrown off one spot and lying about on another */
  private strays: Piece[] = [];
  private hx: number;
  private hz: number;
  private sphere: THREE.Sphere;

  constructor(private f: ItemFactory, private kit: PileKit, b: BinBox, private n: number, private lite = false) {
    this.group.position.set(b.x, 0, b.z);
    // the tub narrows downwards; this is how wide it is where the clothes lie
    this.hx = b.w / 2 - 0.065;
    this.hz = b.d / 2 - 0.055;
    this.sphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.3);
  }

  private make(mesh: THREE.Mesh, f: Folded, x: number, z: number, yaw: number): Piece {
    const g = new THREE.BufferGeometry(), rest = new Float32Array(f.n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(f.n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(f.n * 3), 3));
    g.setAttribute('uv', f.uv);
    g.setAttribute('color', f.color);
    g.setIndex(f.index);
    g.boundingSphere = this.sphere;
    mesh.geometry = g;
    mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(mesh);
    const p: Piece = { f, mesh, rest, stamp: null, x, z, yaw, reach: 0, anim: null };
    this.within(p);
    return p;
  }
  private drop(p: Piece) {
    const g = p.mesh.geometry;
    // uv, colour and index are shared with every piece of the same shape
    g.deleteAttribute('uv');
    g.deleteAttribute('color');
    g.setIndex(null);
    g.dispose();
    p.mesh.removeFromParent();
    p.anim = null;
    this.stack = this.stack.filter((q) => q !== p);
    this.strays = this.strays.filter((q) => q !== p);
    this.flying = this.flying.filter((q) => q !== p);
  }
  private junk(r: Rng, x: number, z: number) {
    const j = r.pick(this.kit.junk);
    const p = this.make(new THREE.Mesh(undefined, j.mat), this.kit.shape(j.model, r.int(0, 99), false), x, z, r.next() * 6.283);
    if (this.lite) p.mesh.castShadow = false;
    return p;
  }
  /** Slide a piece inwards until it is clear of the walls. */
  private within(p: Piece) {
    const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), P = p.f.pos;
    let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] * cs + P[i + 2] * sn, z = -P[i] * sn + P[i + 2] * cs;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const fit = (c: number, lo: number, hi: number, wall: number) => (hi - lo > wall * 2 ? -(lo + hi) / 2 : Math.max(-wall - lo, Math.min(wall - hi, c)));
    p.x = fit(p.x, x0, x1, this.hx);
    p.z = fit(p.z, z0, z1, this.hz);
    p.reach = Math.max(x1, -x0, z1, -z0);
  }

  /** Let every piece find its place again, from the bottom up. Returns the ones that moved. */
  private settle(changed: Set<Piece> | null) {
    const H = new Heights(this.hx + 0.06, this.hz + 0.06), moved: Piece[] = [];
    // a shallow bowl, so the heap banks up at the sides
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nx; i++) {
      const e = Math.max(Math.abs((i / (H.nx - 1)) * 2 - 1), Math.abs((j / (H.nz - 1)) * 2 - 1));
      H.h[j * H.nx + i] = 0.4 + 0.1 * e ** 4;
    }
    const near: { x: number; z: number; r: number }[] = changed ? [...changed].map((p) => ({ x: p.x, z: p.z, r: p.reach })) : [];
    for (const p of this.stack) {
      if (!changed || changed.has(p) || near.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + p.reach)) {
        const D = H.over(p.x, p.z, p.reach), cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), P = p.f.pos, R = p.rest;
        let far = 0;
        for (let i = 0; i < P.length; i += 3) {
          const x = P[i] * cs + P[i + 2] * sn + p.x, z = -P[i] * sn + P[i + 2] * cs + p.z, y = H.at(x, z, D) + 0.002 + P[i + 1];
          far = Math.max(far, Math.abs(y - R[i + 1]), Math.abs(x - R[i]));
          R[i] = x; R[i + 1] = y; R[i + 2] = z;
        }
        p.stamp = null;
        if (far > 0.002) moved.push(p);
      }
      if (!p.stamp) {
        const own = new Heights(H.hx, H.hz);
        own.raise(p.rest, p.f.index.array);
        p.stamp = own.h;
      }
      const h = H.h, k = p.stamp;
      for (let i = 0; i < h.length; i++) if (k[i] > h[i]) h[i] = k[i];
    }
    return moved;
  }
  private show(p: Piece, at: Float32Array) {
    const g = p.mesh.geometry, P = g.getAttribute('position') as THREE.BufferAttribute, N = g.getAttribute('normal') as THREE.BufferAttribute;
    if (at !== P.array) (P.array as Float32Array).set(at);
    shadeCloth(p.f, P.array as Float32Array, N.array as Float32Array, p.yaw);
    P.needsUpdate = N.needsUpdate = true;
  }
  private now(p: Piece) { return (p.mesh.geometry.getAttribute('position').array as Float32Array).slice(); }
  /** Move from where it is to where it now rests. The edge nearest `lead` goes first and the rest follows. */
  private go(p: Piece, len: number, arc: number, lead?: { x: number; z: number }, from = this.now(p)) {
    let phase: Float32Array | null = null;
    if (lead) {
      phase = new Float32Array(p.f.n);
      const m = Math.hypot(lead.x, lead.z) || 1;
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < p.f.n; i++) {
        const d = (from[i * 3] * lead.x + from[i * 3 + 2] * lead.z) / m;
        phase[i] = d; lo = Math.min(lo, d); hi = Math.max(hi, d);
      }
      for (let i = 0; i < p.f.n; i++) phase[i] = 1 - (phase[i] - lo) / (hi - lo || 1);
    }
    p.anim = { from, phase, t: 0, len, arc };
  }

  clear() {
    for (const s of this.spots) if (s.mesh) this.f.dispose(s.mesh);
    for (const p of [...this.stack, ...this.flying]) this.drop(p);
    this.spots = [];
  }

  /** Fresh heap for the day. Pieces already checked sit on top. */
  rebuild(items: (Item | null)[], read: Set<string>, loose: Set<string>, seed: number) {
    this.clear();
    this.group.clear();
    this.stack = [];
    this.strays = [];
    const r = new Rng(seed), { hx, hz } = this;
    // the depths, then a ring banked up around the sides
    const deep = this.lite ? 3 : 5, ring = this.lite ? 6 : 9;
    for (let i = 0; i < deep * 2; i++) this.stack.push(this.junk(r, (((i % deep) + 0.5) / deep - 0.5) * hx * 1.7 + r.gauss() * 0.04, (i < deep ? -0.5 : 0.5) * hz + r.gauss() * 0.04));
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * 6.283 + r.gauss() * 0.1;
      this.stack.push(this.junk(r, Math.cos(a) * hx, Math.sin(a) * hz));
    }
    const top: Piece[] = [];
    this.spots = Array.from({ length: this.n }, (_, i) => {
      const x = ((i % 4) / 3 - 0.5) * 1.14 + r.gauss() * 0.025, z = (Math.floor(i / 4) - 0.5) * 0.5 + r.gauss() * 0.02;
      const pulls = r.weighted([1, 2, 3], (k) => 4 - k);
      const s: Spot = { item: null, mesh: null, piece: null, pos: new THREE.Vector3(x, 0, z), covers: [], pulls, done: 0, state: 'gone' };
      const it = items[i] ?? null;
      if (!it) return s;
      this.fill(s, it, r.next() * 6.283);
      s.state = read.has(it.uid) ? 'aside' : loose.has(it.uid) ? 'up' : 'hidden';
      if (s.state === 'hidden') this.stack.push(s.piece!);
      else {
        this.straighten(s.piece!, 1, r);
        top.push(s.piece!);
      }
      return s;
    });
    for (let k = 0; k < 3; k++) for (const s of this.spots) if (s.state === 'hidden' && k < s.pulls) {
      const p = this.junk(r, s.pos.x + r.gauss() * 0.03, s.pos.z + r.gauss() * 0.03);
      s.covers.push(p);
      this.stack.push(p);
    }
    this.stack.push(...top);
    this.settle(null);
    for (const p of this.stack) this.show(p, p.rest);
    this.focus = Math.max(0, this.spots.findIndex((s) => s.state !== 'gone'));
  }
  private fill(s: Spot, it: Item, yaw: number) {
    s.item = it;
    s.mesh = this.kit.item(it, this.lite);
    s.piece = this.make(s.mesh, this.kit.shape(DESIGN[it.design].model, it.seed, true), s.pos.x, s.pos.z, yaw);
  }
  /** Turn it so whoever is digging can read the front. */
  private straighten(p: Piece, side: number, r: Rng) {
    p.yaw = (side > 0 ? 0 : Math.PI) + r.range(-0.26, 0.26);
    this.within(p);
  }

  put(i: number, it: Item, side = 1) {
    const s = this.spots[i];
    if (s.mesh) return;
    this.fill(s, it, 0);
    s.state = 'aside';
    this.straighten(s.piece!, side, new Rng(it.seed));
    this.stack.push(s.piece!);
    this.settle(new Set([s.piece!]));
    this.show(s.piece!, s.piece!.rest);
    if (this.spots[this.focus]?.state === 'gone') this.focus = i;
  }
  take(i: number) {
    const s = this.spots[i], p = s?.piece;
    if (!p || !s.mesh) return;
    this.f.dispose(s.mesh);
    this.stack = this.stack.filter((q) => q !== p);
    for (const q of this.settle(new Set([p]))) this.go(q, 0.3, 0);
    this.drop(p);
    s.mesh = s.item = s.piece = null;
    s.state = 'gone';
  }
  get busy() { return this.flying.length > 0 || this.stack.some((p) => p.anim); }
  /** While you hold a piece it is not in the heap. */
  hold(i: number, held: boolean) {
    const p = this.spots[i]?.piece;
    if (p) p.mesh.visible = !held;
  }
  /** Drop the piece you were holding back where it was. */
  aside(i: number) {
    const s = this.spots[i], p = s?.piece;
    if (!p) return;
    s.state = 'aside';
    p.mesh.visible = true;
    const from = p.rest.slice();
    for (let k = 1; k < from.length; k += 3) from[k] += 0.32;
    this.go(p, 0.32, 0, undefined, from);
    this.show(p, from);
  }
  get left() { return this.spots.filter((s) => s.state !== 'gone').length; }
  get seen() { return this.spots.filter((s) => s.state !== 'hidden').length; }
  /** Still on its way up: a third quick click should not open it by accident. */
  rising(i: number) { return i === this.lastUp.i && performance.now() - this.lastUp.at < 220; }
  private lastUp = { i: -1, at: 0 };

  /** Throw a cover somewhere it hides nothing you have already found. */
  private toss(p: Piece, i: number, side: number, r: Rng, moved: Set<Piece>) {
    this.stack = this.stack.filter((q) => q !== p);
    this.strays = this.strays.filter((q) => q !== p);
    const s = this.spots[i];
    let best: Spot | null = null, bs = 5;
    this.spots.forEach((o, k) => {
      if (k === i || o.state === 'up' || o.state === 'aside') return;
      const d = Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z);
      const v = (o.state === 'gone' ? 0 : 1.2) + Math.abs(d - 0.5) + 1.5 * this.strays.filter((q) => Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < 0.25).length + r.next() * 0.5;
      if (v < bs) { bs = v; best = o; }
    });
    const from = this.now(p);
    if (!best) {
      // nowhere left in here: over the rim it goes, past the camera
      for (let k = 0; k < p.f.n; k++) {
        p.rest[k * 3] = from[k * 3] * 1.1;
        p.rest[k * 3 + 1] = from[k * 3 + 1] + 0.55;
        p.rest[k * 3 + 2] = from[k * 3 + 2] + side * 1.7;
      }
      this.go(p, 0.5, 0.15, { x: 0, z: side });
      p.anim!.gone = true;
      this.flying.push(p);
      return;
    }
    const o = best as Spot;
    p.x = o.pos.x * 1.08 + r.gauss() * 0.03;
    p.z = o.pos.z * 1.25 + r.gauss() * 0.03;
    p.yaw += r.range(-0.7, 0.7);
    this.within(p);
    this.stack.push(p);
    this.strays.push(p);
    moved.add(p);
    this.go(p, 0.5, 0.3, { x: o.pos.x - s.pos.x, z: o.pos.z - s.pos.z }, from);
  }
  /** One tug on the heap. True once the piece underneath is out. */
  pull(i: number, side: number): boolean {
    const s = this.spots[i];
    this.focus = i;
    if (s.state !== 'hidden' || !s.piece) return s.state === 'up' || s.state === 'aside';
    const r = new Rng(Math.floor(Math.random() * 1e9)), moved = new Set<Piece>(), lifted: { x: number; z: number; p: Piece }[] = [];
    const c = s.covers.pop();
    s.done++;
    // anything thrown on top of this spot earlier comes off in the same handful
    for (const p of [c, ...this.strays.filter((q) => Math.hypot(q.x - s.pos.x, q.z - s.pos.z) < 0.27)]) if (p) {
      lifted.push({ x: p.x, z: p.z, p });
      this.toss(p, i, side, r, moved);
    }
    const out = !s.covers.length, p = s.piece;
    if (out) {
      s.state = 'up';
      this.lastUp = { i, at: performance.now() };
      this.stack = this.stack.filter((q) => q !== p);
      p.x = s.pos.x * 0.98;
      p.z = s.pos.z * 0.95;
      this.straighten(p, side, r);
      this.stack.push(p);
      moved.add(p);
      this.go(p, 0.42, 0.13, { x: 0, z: side });
    }
    // whatever lay against the pieces that left sinks into the gap
    for (const l of lifted) moved.add({ ...l.p, x: l.x, z: l.z });
    for (const q of this.settle(moved)) if (!q.anim || q.anim.t > 0) this.go(q, 0.3, 0.012);
    return out;
  }
  update(dt: number) {
    let busy = false;
    for (const p of [...this.stack, ...this.flying]) {
      const a = p.anim;
      if (!a) continue;
      busy = true;
      a.t = Math.min(1, a.t + dt / a.len);
      const P = p.mesh.geometry.getAttribute('position').array as Float32Array, R = p.rest;
      for (let i = 0; i < p.f.n; i++) {
        const t = a.phase ? Math.min(1, Math.max(0, a.t * 1.45 - a.phase[i] * 0.45)) : a.t;
        const k = t * t * (3 - 2 * t), q = i * 3;
        P[q] = a.from[q] + (R[q] - a.from[q]) * k;
        P[q + 1] = a.from[q + 1] + (R[q + 1] - a.from[q + 1]) * k + 4 * k * (1 - k) * a.arc;
        P[q + 2] = a.from[q + 2] + (R[q + 2] - a.from[q + 2]) * k;
      }
      this.show(p, P);
      if (a.t >= 1) {
        p.anim = null;
        if (a.gone) this.drop(p);
      }
    }
    return busy;
  }
  /** thrown out of the bin and not yet out of sight */
  private flying: Piece[] = [];
  /** Where to draw the marker for a spot. */
  marker(i: number, out: THREE.Vector3, side = 1) {
    const s = this.spots[i], g = this.group.position, p = s.state === 'hidden' ? null : s.piece;
    // below the print, on the edge nearest you
    if (p) return out.set(g.x + p.x, 0.74, g.z + p.z + side * 0.14);
    return out.set(g.x + s.pos.x, 0.7, g.z + s.pos.z);
  }
}
