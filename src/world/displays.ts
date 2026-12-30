import * as THREE from 'three';
import { hookOf, isGarment, type ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import { CLOSET, CONTAINERS, type Container, type Layout } from '../data/shops';
import type { Model } from '../data/types';
import { Rng } from '../sim/rng';
import type { Game } from '../sim/state';
import { Pile, PileKit } from './pile';

const RY = 1.62;
/** top of a rail the hooks hang on */
const RAIL = 0.015;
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

export class Displays {
  readonly group = new THREE.Group();
  readonly holders = new Map<string, Holder>();
  readonly targets: Target[] = [];
  readonly piles = new Map<string, Pile>();
  /** the junk is the same in every store, so it is only made once */
  private static kit?: PileKit;
  private riser = new THREE.BoxGeometry(0.34, 0.35, 0.26);
  private riserMat = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.8 });
  browse: { h: Holder; side: number; focus: number; t: number } | null = null;
  private focusHi: { slot: Slot; hi: THREE.Group } | null = null;
  /** something moved: the shadow map needs a redraw */
  dirty = true;

  private own: boolean;
  constructor(private f: ItemFactory, private game: Game, LAYOUT: Layout, private detailed = true) {
    this.own = !!LAYOUT.home;
    const r = new Rng(3);
    const slot = (pos: THREE.Vector3, rot: THREE.Euler): Slot => ({ item: null, obj: null, pos, rot, x: pos.x, out: 0, yaw: rot.y, sway: 0, swayV: 0 });
    const by = (id: string) => (LAYOUT.home ? CLOSET : CONTAINERS).find((c) => c.id === id)!;
    const box = (x: number, y0: number, y1: number, z: number, w: number, d: number) => new THREE.Box3(new THREE.Vector3(x - w / 2, y0, z - d / 2), new THREE.Vector3(x + w / 2, y1, z + d / 2));
    for (const k of LAYOUT.racks) {
      const step = (k.len - 0.3) / (k.slots - 1);
      const slots = Array.from({ length: k.slots }, (_, i) => slot(new THREE.Vector3(k.x - (k.len - 0.3) / 2 + i * step + r.gauss() * 0.012, RY + RAIL, k.z), new THREE.Euler(0, Math.PI / 2 + r.gauss() * 0.09, 0)));
      this.holders.set(k.id, { c: by(k.id), slots, x: k.x, z: k.z, w: k.len, d: 0.5 });
      this.targets.push({ kind: 'rack', id: k.id, box: box(k.x, 0.3, 2.1, k.z, k.len, 0.6) });
    }
    for (const b of LAYOUT.bins) {
      const slots = Array.from({ length: b.slots }, () => slot(new THREE.Vector3(b.x, 0.7, b.z), new THREE.Euler()));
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
    if (c) this.holders.set(c.id, {
      c: by(c.id), x: c.x, z: c.z, w: c.w, d: c.d,
      slots: Array.from({ length: c.slots }, (_, i) => slot(place(c, ((i + 0.5) / c.slots - 0.5) * (c.w - 0.1), 1.81, -0.02), new THREE.Euler(0, (c.rot * Math.PI) / 180 + 0.75, 0))),
    });
    const k = LAYOUT.counter;
    this.targets.push({ kind: 'counter', id: 'counter', box: box(k.x, 0, 1.75, k.z, k.w + 0.2, k.d + 0.5) });
    this.targets.push({ kind: 'door', id: 'door', box: box(LAYOUT.door.x, 0, 2.7, LAYOUT.room.d / 2, LAYOUT.door.w, 0.4) });
  }

  /** Leaving: hand every painted piece back. */
  dispose() {
    this.dropHi();
    this.browse = null;
    for (const h of this.holders.values()) for (const s of h.slots) if (s.obj) this.f.dispose(s.obj as THREE.Mesh);
    for (const p of this.piles.values()) p.clear();
    this.group.removeFromParent();
  }
  rebind(g: Game) { this.game = g; }

  /** Fill everything from the save, yielding so the loading bar can move. */
  async build(tick: (done: number, total: number) => void) {
    let n = 0;
    const total = [...this.holders.values()].reduce((t, h) => t + h.slots.length, 0);
    let last = performance.now();
    const kit = (Displays.kit ??= new PileKit(this.f, this.detailed)), lite = [...this.holders.values()].filter((h) => h.c.kind === 'bin').length > 3;
    for (const h of this.holders.values()) if (h.c.kind === 'bin') {
      const p = new Pile(this.f, kit, h, h.slots.length, lite);
      this.piles.set(h.c.id, p);
      this.group.add(p.group);
      this.refill(h.c.id);
      n += h.slots.length;
      tick(n, total);
      await new Promise((r) => setTimeout(r));
    }
    for (const h of this.holders.values()) if (h.c.kind !== 'bin') for (let i = 0; i < h.slots.length; i++) {
      this.set(h.c.id, i, this.game.shelf(h.c.id)[i] ?? null);
      n++;
      if (performance.now() - last > 30) {
        tick(n, total);
        await new Promise((r) => setTimeout(r));
        last = performance.now();
      }
    }
    this.dirty = true;
  }

  /** Tip a whole new heap into a bin. */
  refill(id: string) {
    const h = this.holders.get(id)!, stock = this.game.s.stock[id];
    h.slots.forEach((s, i) => { s.item = stock[i] ?? null; });
    this.piles.get(id)!.rebuild(stock, new Set(this.game.s.read), new Set(this.game.s.loose), this.game.s.day * 97 + this.game.s.seed + [...id].reduce((t, x) => t * 31 + x.charCodeAt(0), 7) % 9973);
    this.dirty = true;
  }

  set(id: string, i: number, item: Item | null) {
    const h = this.holders.get(id)!, s = h.slots[i];
    if (h.c.kind === 'bin') {
      s.item = item;
      item ? this.piles.get(id)!.put(i, item, this.browse?.side) : this.piles.get(id)!.take(i);
      this.dirty = true;
      return;
    }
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
    if (h.c.kind === 'rack' || (h.c.kind === 'case' && isGarment(model))) m.position.y -= hookOf(model);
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
    const pile = this.piles.get(id);
    if (pile && pile.spots[pile.focus]?.state === 'gone') pile.focus = Math.max(0, pile.spots.findIndex((s) => s.state !== 'gone'));
    this.browse = { h, side, focus: pile ? pile.focus : focus, t: 0 };
    return true;
  }
  close() {
    if (!this.browse) return;
    this.dropHi();
    if (this.browse.h.c.kind !== 'bin') this.settling = { h: this.browse.h, t: 0.7 };
    this.browse = null;
    this.dirty = true;
  }
  private settling: { h: Holder; t: number } | null = null;
  /** the bin being dug through, if any */
  get pile() { return this.browse ? this.piles.get(this.browse.h.c.id) : undefined; }
  get focused() {
    if (!this.browse) return null;
    const p = this.pile;
    if (p && !['up', 'aside'].includes(p.spots[this.browse.focus].state)) return null;
    return this.browse.h.slots[this.browse.focus].item;
  }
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
    const d = dir * b.side;
    for (let i = b.focus + d; i >= 0 && i < b.h.slots.length; i += d) {
      if (!b.h.slots[i].item) continue;
      this.dropHi();
      b.focus = i;
      b.t = 0;
      this.heading = d;
      if (this.pile) { this.pile.focus = i; return true; }
      b.h.slots[i].swayV += dir * 2.6;
      for (const q of [i - d, i - 2 * d]) if (b.h.slots[q]) b.h.slots[q].swayV -= dir * 1.4;
      return true;
    }
    return false;
  }
  /** Bins are two rows of four: move to the row nearer the top or bottom of the screen. */
  row(dir: number) {
    const b = this.browse, p = this.pile;
    if (!b || !p) return false;
    const want = dir * b.side > 0 ? 1 : 0, col = b.focus % 4;
    if (Math.floor(b.focus / 4) === want) return false;
    const best = [0, 1, 2, 3].filter((c) => p.spots[want * 4 + c]?.state !== 'gone').sort((x, y) => Math.abs(x - col) - Math.abs(y - col))[0];
    if (best === undefined) return false;
    b.focus = p.focus = want * 4 + best;
    return true;
  }
  /** After a piece leaves, move to its nearest neighbour. False when the rack is empty. */
  refocus() {
    const b = this.browse;
    if (!b) return false;
    if (b.h.slots[b.focus].item) return true;
    for (let k = 1; k < b.h.slots.length; k++) for (const i of [b.focus + k, b.focus - k]) if (b.h.slots[i]?.item) {
      b.focus = i;
      b.t = 0;
      if (this.pile) this.pile.focus = i;
      return true;
    }
    return false;
  }
  /** On to the next piece nobody has looked at. */
  advance() {
    const b = this.browse, p = this.pile;
    if (!b || !p) return;
    const rank = (i: number) => ({ up: 0, hidden: 10, aside: 99, gone: 999 })[p.spots[i].state] + Math.abs((i % 4) - (b.focus % 4)) + (Math.floor(i / 4) === Math.floor(b.focus / 4) ? 0 : 0.5);
    const best = p.spots.map((_, i) => i).sort((x, y) => rank(x) - rank(y))[0];
    if (rank(best) < 99) b.focus = p.focus = best;
  }
  dropHi() {
    if (!this.focusHi) return;
    this.focusHi.hi.removeFromParent();
    if (this.focusHi.slot.obj) this.focusHi.slot.obj.visible = true;
    this.focusHi = null;
  }

  /** Camera pose for the current rack, or looking straight down into a bin. */
  cameraPose(aspect: number, fov: number) {
    const { h, side } = this.browse!;
    if (h.c.kind === 'bin') {
      const t = Math.tan((fov * Math.PI) / 360);
      const far = Math.max(1.5 / (2 * t), (h.w + 0.16) / (2 * t * aspect));
      return { pos: new THREE.Vector3(h.x, 0.66 + far * 0.94, h.z + side * far * 0.34), look: new THREE.Vector3(h.x, 0.66, h.z + side * 0.07) };
    }
    // the next row of clothes is only 1.8 m away, so narrow screens cannot just step back
    const back = aspect < 1.2 ? 1.36 : 1.3, x = this.focusX(h, this.browse!.focus);
    return { pos: new THREE.Vector3(x + 0.16 * side, 1.42, h.z + side * (0.32 + back)), look: new THREE.Vector3(x, 1.17, h.z + side * 0.2) };
  }
  private focusX(h: Holder, i: number) {
    const e = h.w / 2 - 0.55;
    return Math.min(h.x + e, Math.max(h.x - e, h.slots[i].pos.x));
  }

  update(dt: number) {
    for (const p of this.piles.values()) if (p.update(dt)) this.dirty = true;
    const b = this.browse;
    const h = b?.h ?? this.settling?.h;
    if (!h || h.c.kind === 'bin') return;
    if (b) b.t += dt;
    else if (this.settling && (this.settling.t -= dt) <= 0) {
      for (const s of h.slots) if (s.obj && s.item) this.home(h, s, s.obj, DESIGN[s.item.design].model);
      this.settling = null;
      return;
    }
    const n = h.slots.length;
    const fx = b ? this.focusX(h, b.focus) : 0;
    let stir = 0;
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
      const x0 = s.x, o0 = s.out, y0 = s.yaw;
      s.x = damp(s.x, tx, 11, dt);
      s.out = damp(s.out, out, 9, dt);
      const dy = Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw));
      s.yaw += dy * (1 - Math.exp(-9 * dt));
      s.swayV += (-s.sway * 70 - s.swayV * 5) * dt;
      s.sway += s.swayV * dt;
      stir = Math.max(stir, Math.abs(s.x - x0), Math.abs(s.out - o0), Math.abs(s.yaw - y0), Math.abs(s.swayV) * 0.004);
      const o = this.focusHi?.slot === s ? this.focusHi.hi : s.obj;
      o.position.set(s.x, s.pos.y - hookOf(DESIGN[s.item!.design].model), s.pos.z + s.out);
      o.rotation.set(0, s.yaw, s.sway * 0.16);
    });
    this.still = stir < 0.0008;
    if (!this.still) this.dirty = true;
    if (b) this.sharpen(b, h.slots[b.focus]);
  }
  /** nothing on the open rack is swinging */
  still = true;
  /** what the player is likely to look at next, nearest first */
  private upcoming(): Item[] {
    const b = this.browse;
    if (!b) return [];
    const p = this.pile, at = (i: number) => b.h.slots[i]?.item;
    if (p) return p.spots.map((s, i) => (s.state === 'up' ? i : -1)).filter((i) => i >= 0).sort((x, y) => Math.abs(x - b.focus) - Math.abs(y - b.focus)).slice(0, 2).map((i) => at(i)!).filter(Boolean);
    const out: Item[] = [];
    for (const d of [this.heading, -this.heading]) for (let i = b.focus + d; i >= 0 && i < b.h.slots.length; i += d) if (at(i)) { out.push(at(i)!); break; }
    return out;
  }
  private heading = 1;
  /** no price tags on your own clothes */
  private tagOf(it: Item) { return this.own ? undefined : { now: this.game.price(it), was: it.price }; }
  /** Paint the next piece while nothing is moving, so opening it later never stutters. */
  prepare(paint: (it: Item, price?: { now: number; was: number }) => void) {
    const b = this.browse;
    if (!b || b.t < 0.35 || (this.pile ? this.pile.busy : !this.still)) return;
    const it = this.upcoming().find((i) => !this.f.has(i));
    if (it) paint(it, this.tagOf(it));
  }
  /** Take the piece itself out of the shop while it is in your hands. */
  hold(id: string, i: number, held: boolean) {
    const p = this.piles.get(id), o = this.holders.get(id)?.slots[i]?.obj;
    if (p) p.hold(i, held);
    else if (o) o.visible = !held;
    this.dirty = true;
  }
  /** Middle and height of a piece in the shop, to start the close-up from the same place. */
  outline(id: string, i: number, mid: THREE.Vector3) {
    const p = this.piles.get(id);
    if (p) { p.marker(i, mid, 0); return 0.36; }
    const s = this.holders.get(id)!.slots[i], model = DESIGN[s.item!.design].model, b = this.f.shape(model).box, o = s.obj!;
    b.getCenter(mid).applyQuaternion(o.quaternion).add(o.position);
    return b.max.y - b.min.y;
  }
  /** Swap the piece in front of you for the detailed version once you stop on it. */
  private sharpen(b: NonNullable<Displays['browse']>, s: Slot) {
    if (this.focusHi?.slot === s) return true;
    // painting it takes a moment, so wait until the rack has stopped unless it is ready
    if (!s.item || !s.obj || (!this.f.has(s.item) && (b.t < 0.3 || !this.still))) return false;
    this.dropHi();
    const it = s.item;
    const hi = this.f.high(it, this.tagOf(it));
    hi.scale.setScalar(1);
    s.obj.visible = false;
    hi.position.copy(s.obj.position);
    hi.rotation.copy(s.obj.rotation);
    this.group.add(hi);
    this.focusHi = { slot: s, hi };
    return true;
  }
}
