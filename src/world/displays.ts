import * as THREE from 'three';
import { isGarment, type ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import LAYOUT from '../data/layout.json';
import type { Model } from '../data/types';
import { Rng } from '../sim/rng';
import { CONTAINERS, type Container, type Game } from '../sim/state';

const RY = LAYOUT.railY;
const HOOK = 0.072;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

interface Slot {
  item: Item | null;
  obj: THREE.Object3D | null;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  /** current pose while a rack is being flipped through */
  x: number;
  out: number;
  yaw: number;
  sway: number;
  swayV: number;
}
export interface Holder { c: Container; slots: Slot[]; x: number; z: number; w: number; d: number }
export interface Target { kind: 'rack' | 'bin' | 'item' | 'counter' | 'door'; box: THREE.Box3; id: string; slot?: number }

/** A folded piece in a bin: a soft slab showing the chest of the garment. */
function foldedGeometry() {
  const g = new THREE.BoxGeometry(0.32, 0.055, 0.27, 12, 3, 10);
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
  const col = new Float32Array(p.count * 3).fill(1);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ex = Math.abs(x) / 0.16, ez = Math.abs(z) / 0.135;
    y *= (1 - 0.55 * ex ** 5) * (1 - 0.55 * ez ** 5);
    y += Math.sin(x * 31 + z * 9) * 0.004 + Math.sin(z * 27 + 1) * 0.004;
    x *= 1 - 0.05 * ez ** 3;
    z *= 1 - 0.06 * ex ** 3;
    p.setXYZ(i, x, y, z);
    const up = n.getY(i);
    uv.setXY(i, 0.25 + x * 0.62, 0.3 + z * 0.9);
    const k = up > 0.5 ? 1 : 0.62;
    col.set([k, k, k], i * 3);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export class Displays {
  readonly group = new THREE.Group();
  readonly holders = new Map<string, Holder>();
  readonly targets: Target[] = [];
  private folded = foldedGeometry();
  private riser = new THREE.BoxGeometry(0.34, 0.35, 0.26);
  private riserMat = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.8 });
  browse: { h: Holder; side: number; focus: number; t: number } | null = null;
  private focusHi: { slot: Slot; hi: THREE.Group } | null = null;
  /** something moved: the shadow map needs a redraw */
  dirty = true;

  constructor(private f: ItemFactory, private game: Game) {
    const r = new Rng(3);
    const slot = (pos: THREE.Vector3, rot: THREE.Euler): Slot => ({ item: null, obj: null, pos, rot, x: pos.x, out: 0, yaw: rot.y, sway: 0, swayV: 0 });
    const by = (id: string) => CONTAINERS.find((c) => c.id === id)!;
    const box = (x: number, y0: number, y1: number, z: number, w: number, d: number) => new THREE.Box3(new THREE.Vector3(x - w / 2, y0, z - d / 2), new THREE.Vector3(x + w / 2, y1, z + d / 2));
    for (const k of LAYOUT.racks) {
      const step = (k.len - 0.3) / (k.slots - 1);
      const slots = Array.from({ length: k.slots }, (_, i) => slot(new THREE.Vector3(k.x - (k.len - 0.3) / 2 + i * step + r.gauss() * 0.012, RY - HOOK, k.z), new THREE.Euler(0, Math.PI / 2 + r.gauss() * 0.09, 0)));
      this.holders.set(k.id, { c: by(k.id), slots, x: k.x, z: k.z, w: k.len, d: 0.5 });
      this.targets.push({ kind: 'rack', id: k.id, box: box(k.x, 0.3, 2.1, k.z, k.len, 0.6) });
    }
    for (const b of LAYOUT.bins) {
      const slots = Array.from({ length: b.slots }, (_, i) => slot(
        new THREE.Vector3(b.x + (((i % 4) - 1.5) / 4) * (b.w - 0.3) + r.gauss() * 0.018, 0.42 + Math.floor(i / 4) * 0.075 + r.next() * 0.03, b.z + (((i % 3) - 1) / 3) * (b.d - 0.3) + r.gauss() * 0.018),
        new THREE.Euler(r.gauss() * 0.13, r.pick([0, Math.PI]) + r.gauss() * 0.3, r.gauss() * 0.13)));
      this.holders.set(b.id, { c: by(b.id), slots, x: b.x, z: b.z, w: b.w, d: b.d });
      this.targets.push({ kind: 'bin', id: b.id, box: box(b.x, 0, 0.95, b.z, b.w, b.d) });
    }
    const place = (o: { x: number; z: number; rot: number }, lx: number, y: number, lz: number) => {
      const a = (o.rot * Math.PI) / 180;
      return new THREE.Vector3(o.x + lx * Math.cos(a) + lz * Math.sin(a), y, o.z - lx * Math.sin(a) + lz * Math.cos(a));
    };
    for (const s of LAYOUT.shelves) {
      const slots: Slot[] = [];
      s.levels.forEach((y) => {
        for (let i = 0; i < s.per; i++) slots.push(slot(place(s, (((i + 0.5) / s.per) - 0.5) * (s.w - 0.06), y, 0.02), new THREE.Euler(0, (s.rot * Math.PI) / 180 + (s.kind === 'shoes' ? 0.42 : r.gauss() * 0.12), 0)));
      });
      this.holders.set(s.id, { c: by(s.id), slots, x: s.x, z: s.z, w: s.w, d: s.d });
    }
    const c = LAYOUT.case;
    this.holders.set(c.id, {
      c: by(c.id), x: c.x, z: c.z, w: c.w, d: c.d,
      slots: Array.from({ length: c.slots }, (_, i) => slot(place(c, ((i + 0.5) / c.slots - 0.5) * (c.w - 0.1), 1.8 - HOOK, -0.02), new THREE.Euler(0, (c.rot * Math.PI) / 180 + 0.75, 0))),
    });
    const k = LAYOUT.counter;
    this.targets.push({ kind: 'counter', id: 'counter', box: box(k.x, 0, 1.75, k.z, k.w + 0.2, k.d + 0.5) });
    this.targets.push({ kind: 'door', id: 'door', box: box(LAYOUT.door.x, 0, 2.7, 7.5, LAYOUT.door.w, 0.4) });
  }

  rebind(g: Game) { this.game = g; }

  /** Fill everything from the save, yielding so the loading bar can move. */
  async build(tick: (done: number, total: number) => void) {
    let n = 0;
    const total = CONTAINERS.reduce((t, c) => t + c.slots, 0);
    let last = performance.now();
    for (const h of this.holders.values()) for (let i = 0; i < h.slots.length; i++) {
      this.set(h.c.id, i, this.game.s.stock[h.c.id][i]);
      n++;
      if (performance.now() - last > 30) {
        tick(n, total);
        await new Promise((r) => setTimeout(r));
        last = performance.now();
      }
    }
    this.dirty = true;
  }

  set(id: string, i: number, item: Item | null) {
    const h = this.holders.get(id)!, s = h.slots[i];
    if (s.item?.uid === item?.uid && !!s.obj === !!item) return;
    if (this.focusHi?.slot === s) this.dropHi();
    if (s.obj) {
      this.f.dispose(s.obj as THREE.Mesh);
      s.obj.removeFromParent();
      s.obj = null;
    }
    s.item = item;
    const tk = this.targets.findIndex((t) => t.kind === 'item' && t.id === id && t.slot === i);
    if (tk >= 0) this.targets.splice(tk, 1);
    this.dirty = true;
    if (!item) return;
    const model = DESIGN[item.design].model;
    const m = this.f.low(item, h.c.kind === 'rack' || (h.c.kind === 'case' && isGarment(model)));
    if (h.c.kind === 'bin') m.geometry = this.folded;
    this.home(h, s, m, model);
    s.obj = m;
    this.group.add(m);
    if (h.c.kind === 'shelf' || h.c.kind === 'case') {
      m.updateMatrixWorld(true);
      m.geometry.computeBoundingBox();
      this.targets.push({ kind: 'item', id, slot: i, box: m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld).expandByScalar(0.03) });
    }
  }
  private home(h: Holder, s: Slot, m: THREE.Object3D, model: Model) {
    m.position.copy(s.pos);
    m.rotation.copy(s.rot);
    m.scale.setScalar(1);
    if (h.c.kind === 'shelf') {
      // bags have their origin on the base; hats lie a little tipped back
      if (h.c.sections[0] === 'hats') m.rotation.x = model === 'cap' ? -0.08 : 0;
    }
    if (h.c.kind === 'case' && !isGarment(model)) {
      const b = this.f.shape(model).box;
      m.position.y = 0.46 - b.min.y + 0.35;
      m.rotation.y -= 0.45;
      if (!m.children.length) {
        const r = new THREE.Mesh(this.riser, this.riserMat);
        r.position.y = b.min.y - 0.175;
        r.receiveShadow = r.castShadow = true;
        m.add(r);
      }
    }
    s.x = s.pos.x;
    s.out = 0;
    s.yaw = s.rot.y;
  }

  // ---- flipping through a rack or bin ----
  open(id: string, from: THREE.Vector3) {
    const h = this.holders.get(id)!;
    if (!h.slots.some((s) => s.item)) return false;
    const side = from.z >= h.z ? 1 : -1;
    let focus = 0, best = 1e9;
    h.slots.forEach((s, i) => {
      const d = Math.abs(s.pos.x - from.x);
      if (s.item && d < best) { best = d; focus = i; }
    });
    this.browse = { h, side, focus, t: 0 };
    return true;
  }
  close() {
    if (!this.browse) return;
    this.dropHi();
    this.settling = { h: this.browse.h, t: 0.7 };
    if (this.browse.h.c.kind === 'bin') for (const s of this.browse.h.slots) if (s.obj && s.item) this.home(this.browse.h, s, s.obj, DESIGN[s.item.design].model);
    this.browse = null;
    this.dirty = true;
  }
  private settling: { h: Holder; t: number } | null = null;
  get focused() { return this.browse ? this.browse.h.slots[this.browse.focus].item : null; }
  /** position among the pieces still there, for "7 of 13" */
  get place() {
    const b = this.browse!;
    const live = b.h.slots.map((s, i) => (s.item ? i : -1)).filter((i) => i >= 0);
    return { n: live.indexOf(b.focus) + 1, of: live.length };
  }
  /** dir is screen-relative: +1 is to the player's right. */
  flip(dir: number) {
    const b = this.browse;
    if (!b) return false;
    const d = dir * (b.h.c.kind === 'rack' ? b.side : 1);
    for (let i = b.focus + d; i >= 0 && i < b.h.slots.length; i += d) {
      if (!b.h.slots[i].item) continue;
      this.dropHi();
      b.focus = i;
      b.t = 0;
      b.h.slots[i].swayV += dir * 2.6;
      for (const q of [i - d, i - 2 * d]) if (b.h.slots[q]) b.h.slots[q].swayV -= dir * 1.4;
      return true;
    }
    return false;
  }
  /** After a piece leaves, move to its nearest neighbour. False when the rack is empty. */
  refocus() {
    const b = this.browse;
    if (!b) return false;
    if (b.h.slots[b.focus].item) return true;
    for (let k = 1; k < b.h.slots.length; k++) for (const i of [b.focus + k, b.focus - k]) if (b.h.slots[i]?.item) {
      b.focus = i;
      b.t = 0;
      return true;
    }
    return false;
  }
  dropHi() {
    if (!this.focusHi) return;
    this.focusHi.hi.removeFromParent();
    if (this.focusHi.slot.obj) this.focusHi.slot.obj.visible = true;
    this.focusHi = null;
  }

  /** Camera pose for the current rack or bin. */
  cameraPose(aspect: number) {
    const { h, side } = this.browse!;
    // the next row of clothes is only 1.8 m away, so narrow screens cannot just step back
    const back = aspect < 1.2 ? 1.36 : 1.3;
    const rack = h.c.kind === 'rack';
    const x = rack ? this.focusX(h, this.browse!.focus) : h.x;
    return { pos: new THREE.Vector3(x + (rack ? 0.16 * side : 0), rack ? 1.42 : 1.62, h.z + side * (rack ? 0.32 + back : 0.55 + back * 0.82)), look: new THREE.Vector3(x, rack ? 1.17 : 1.06, h.z + side * 0.2) };
  }
  private focusX(h: Holder, i: number) {
    const e = h.w / 2 - 0.55;
    return Math.min(h.x + e, Math.max(h.x - e, h.slots[i].pos.x));
  }

  update(dt: number) {
    const b = this.browse;
    const h = b?.h ?? this.settling?.h;
    if (!h) return;
    this.dirty = true;
    if (b) b.t += dt;
    else if (this.settling && (this.settling.t -= dt) <= 0) {
      for (const s of h.slots) if (s.obj && s.item) this.home(h, s, s.obj, DESIGN[s.item.design].model);
      this.settling = null;
      return;
    }
    if (h.c.kind === 'bin') {
      if (b) this.updateBin(b, dt);
      return;
    }
    const n = h.slots.length;
    const fx = b ? this.focusX(h, b.focus) : 0;
    const L = h.x - h.w / 2 + 0.07, Rr = h.x + h.w / 2 - 0.07, gap = 0.34;
    h.slots.forEach((s, i) => {
      if (!s.obj) return;
      let tx = s.pos.x, out = 0, yaw = s.rot.y;
      if (b) {
        if (i === b.focus) {
          tx = fx;
          out = 0.24 * b.side;
          yaw = b.side > 0 ? 0 : Math.PI;
        } else if (i < b.focus) tx = Math.min(s.pos.x, L + (i / Math.max(1, b.focus - 1 || 1)) * (fx - gap - L));
        else tx = Math.max(s.pos.x, fx + gap + ((i - b.focus - 1) / Math.max(1, n - 2 - b.focus)) * (Rr - fx - gap));
      }
      s.x = damp(s.x, tx, 11, dt);
      s.out = damp(s.out, out, 9, dt);
      const dy = Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw));
      s.yaw += dy * (1 - Math.exp(-9 * dt));
      s.swayV += (-s.sway * 70 - s.swayV * 5) * dt;
      s.sway += s.swayV * dt;
      const o = this.focusHi?.slot === s ? this.focusHi.hi : s.obj;
      o.position.set(s.x, s.pos.y, s.pos.z + s.out);
      o.rotation.set(0, s.yaw, s.sway * 0.16);
    });
    if (b) this.sharpen(b, h.slots[b.focus]);
  }
  private updateBin(b: NonNullable<Displays['browse']>, dt: number) {
    b.h.slots.forEach((s, i) => { if (s.obj) s.obj.visible = i !== b.focus; });
    const s = b.h.slots[b.focus];
    if (!s.item) return;
    s.swayV += (-s.sway * 70 - s.swayV * 5) * dt;
    s.sway += s.swayV * dt;
    if (!this.sharpen(b, s, 0)) return;
    const g = this.focusHi!.hi;
    const k = 1 - Math.exp(-b.t * 7);
    const model = DESIGN[s.item.design].model, box = this.f.shape(model).box;
    const half = (box.max.y - box.min.y) / 2;
    g.position.set(b.h.x, 0.62 + 0.56 * k + half * 0.94 + Math.min(0, 0.36 - half * 0.5), b.h.z + b.side * 0.1);
    g.rotation.set(0.25 * (1 - k) - 0.05, b.side > 0 ? 0 : Math.PI, s.sway * 0.16);
    g.scale.setScalar(0.5 + 0.5 * k);
  }
  /** Swap the piece in front of you for the detailed version once you stop on it. */
  private sharpen(b: NonNullable<Displays['browse']>, s: Slot, after = 0.13) {
    if (this.focusHi?.slot === s) return true;
    if (b.t < after || !s.item || !s.obj) return false;
    this.dropHi();
    const it = s.item;
    const hi = this.f.high(it, { now: this.game.price(it), was: it.price });
    hi.scale.setScalar(1);
    const hg = hi.getObjectByName('hanger');
    if (hg) hg.visible = b.h.c.kind === 'rack';
    s.obj.visible = false;
    hi.position.copy(s.obj.position);
    hi.rotation.copy(s.obj.rotation);
    this.group.add(hi);
    this.focusHi = { slot: s, hi };
    return true;
  }
}
