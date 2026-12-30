import * as THREE from 'three';
import { SHOP, type Layout } from '../data/shops';

interface Block { x0: number; x1: number; z0: number; z1: number }
const RADIUS = 0.24;
export const EYE = 1.6;

let LAYOUT: Layout = SHOP.second.layout;
let BLOCKS: Block[] = [];
/** Walls and furniture of a store as flat rectangles; the player is a circle. */
export function enter(l: Layout) {
  const b = (x: number, z: number, w: number, d: number): Block => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  const turned = (o: { x: number; z: number; rot: number; w: number; d: number }) => (Math.abs(o.rot) === 90 ? b(o.x, o.z, o.d, o.w) : b(o.x, o.z, o.w, o.d));
  const { w, d } = l.room, c = l.counter, k = l.case;
  LAYOUT = l;
  BLOCKS = [
    ...l.racks.map((r) => b(r.x, r.z, r.len, 0.5)),
    ...l.bins.map((x) => b(x.x, x.z, x.w, x.d)),
    ...l.shelves.map(turned),
    // flush with the wall: the gap behind it is too narrow to stand in
    ...(k ? [k.x > 0 ? { x0: k.x - k.d / 2, x1: w / 2, z0: k.z - k.w / 2, z1: k.z + k.w / 2 } : turned(k)] : []),
    b(c.x, c.z, c.w + 0.1, c.d + 0.1),
    ...(l.home ? (l.blocks ?? []).map(([x, z, bw, bd]) => b(x, z, bw, bd)) : l.theme
      // staff side: everything between the counter, the side wall and the front windows
      ? [{ x0: -w / 2, x1: c.x + c.w / 2, z0: c.z + c.d / 2 + 0.3, z1: d / 2 }, { x0: -w / 2, x1: c.x - c.w / 2, z0: c.z - c.d / 2, z1: d / 2 }, ...(l.blocks ?? []).map(([x, z, bw, bd]) => b(x, z, bw, bd))]
      : [b(-7.85, 6.4, 4.3, 2.2), b(-9.5, 4.9, 1, 0.9), b(-9.75, -1.6, 0.5, 2.7), b(-9.75, 1.4, 0.5, 2.7), b(-9.1, -5.9, 1.75, 2.8),
        b(8.9, 6.7, 0.5, 0.5), b(4.95, 6.9, 0.4, 0.4), b(9.3, -6.8, 0.5, 0.5), b(4.95, 5.9, 0.46, 0.34)]),
  ];
}
enter(LAYOUT);
export function collide(p: { x: number; z: number }, r = RADIUS) {
  for (const b of BLOCKS) {
    const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
    const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-5) {
      p.x = cx + (dx / d) * r;
      p.z = cz + (dz / d) * r;
    } else {
      const s = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], k = s.indexOf(Math.min(...s));
      if (k === 0) p.x = b.x0 - r; else if (k === 1) p.x = b.x1 + r; else if (k === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
    }
  }
  const { w, d } = LAYOUT.room;
  p.x = Math.max(-w / 2 + r + 0.05, Math.min(w / 2 - r - 0.05, p.x));
  p.z = Math.max(-d / 2 + r + 0.05, Math.min(d / 2 - r - 0.05, p.z));
}

export class Player {
  pos = new THREE.Vector3(LAYOUT.spawn.x, 0, LAYOUT.spawn.z);
  yaw = LAYOUT.spawn.yaw;
  pitch = -0.06;
  readonly keys = new Set<string>();
  /** -1..1 from the touch stick */
  stick = { x: 0, y: 0 };
  locked = false;
  private vel = new THREE.Vector3();
  private stride = 0;
  onStep = () => {};

  reset() {
    this.pos.set(LAYOUT.spawn.x, 0, LAYOUT.spawn.z);
    this.yaw = LAYOUT.spawn.yaw;
    this.pitch = -0.06;
  }
  look(dx: number, dy: number, k = 0.0022) {
    this.yaw -= dx * k;
    this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * k));
  }
  /** people to walk around */
  others: { x: number; z: number }[] = [];
  update(dt: number) {
    const k = this.keys;
    let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - this.stick.y;
    let s = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.stick.x;
    const turn = (k.has('ArrowLeft') ? 1 : 0) - (k.has('ArrowRight') ? 1 : 0);
    this.yaw += turn * 2.1 * dt;
    const l = Math.hypot(f, s);
    if (l > 1) { f /= l; s /= l; }
    const sp = k.has('ShiftLeft') || k.has('ShiftRight') ? 4.4 : 2.7;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const tx = (-sin * f + cos * s) * sp, tz = (-cos * f - sin * s) * sp;
    const e = 1 - Math.exp(-12 * dt);
    this.vel.x += (tx - this.vel.x) * e;
    this.vel.z += (tz - this.vel.z) * e;
    // small steps, so a slow frame cannot carry you through a wall
    const n = Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.06) || 1;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n;
      this.pos.z += (this.vel.z * dt) / n;
      for (const o of this.others) {
        const dx = this.pos.x - o.x, dz = this.pos.z - o.z, d = Math.hypot(dx, dz);
        if (d < 0.5 && d > 1e-4) { this.pos.x = o.x + (dx / d) * 0.5; this.pos.z = o.z + (dz / d) * 0.5; }
      }
      collide(this.pos);
    }
    const v = Math.hypot(this.vel.x, this.vel.z), was = this.stride;
    this.stride += v * dt * 1.35;
    if (Math.floor(was) !== Math.floor(this.stride) && v > 0.6) this.onStep();
  }
  pose(cam: THREE.PerspectiveCamera) {
    const v = Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 2.7);
    cam.position.set(this.pos.x, EYE + Math.sin(this.stride * Math.PI * 2) * 0.016 * v, this.pos.z);
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
