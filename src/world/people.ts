import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Layout } from '../data/shops';
import { Rng } from '../sim/rng';

interface Look { skin: string; hair: string; top: string; pants: string; shoes: string; apron?: string; long?: boolean; beanie?: string }
const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

function face(skin: string, r: Rng) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = skin;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#231a17';
  for (const x of [88, 168]) { g.beginPath(); g.ellipse(x, 122, 11, 16, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff';
  for (const x of [92, 172]) { g.beginPath(); g.arc(x, 116, 4, 0, 7); g.fill(); }
  g.strokeStyle = '#231a17';
  g.lineWidth = 7;
  g.lineCap = 'round';
  for (const [x, k] of [[88, -1], [168, 1]]) { g.beginPath(); g.moveTo(x - 14, 92 - k * 2); g.lineTo(x + 14, 92 + k * 2); g.stroke(); }
  g.beginPath();
  g.arc(128, 150, 28, 0.45, Math.PI - 0.45);
  g.stroke();
  g.fillStyle = 'rgba(220,90,70,.22)';
  for (const x of [62, 194]) { g.beginPath(); g.arc(x, 152, 16, 0, 7); g.fill(); }
  void r;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let route = { aisles: [-5.75, -3.15, -0.85, 1.45, 3.8], links: [4.9, -7.4], walk: [-6.2, 3.6] };
/** A chunky toy-proportioned person: rounder than a block figure, same charm. */
export class Person {
  readonly group = new THREE.Group();
  private legs: THREE.Object3D[] = [];
  private arms: THREE.Object3D[] = [];
  private head = new THREE.Group();
  private t = Math.random() * 9;
  private path: THREE.Vector3[] = [];
  private wait = 0;
  browsing = false;

  constructor(l: Look, seed: number) {
    const r = new Rng(seed);
    const mat = (c: string, rough = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
    const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: [number, number, number], to: THREE.Object3D = this.group) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(...p);
      o.receiveShadow = true; // they get a blob shadow, so the real shadow map can stay still
      to.add(o);
      return o;
    };
    const skin = mat(l.skin, 0.7), top = mat(l.top), pants = mat(l.pants), shoes = mat(l.shoes), hair = mat(l.hair);
    add(box(0.46, 0.56, 0.25, 0.08), top, [0, 1.06, 0]);
    add(box(0.42, 0.14, 0.24, 0.05), pants, [0, 0.78, 0]);
    if (l.apron) {
      add(box(0.36, 0.62, 0.02, 0.01), mat(l.apron), [0, 0.95, 0.133]);
      add(box(0.16, 0.12, 0.02, 0.01), mat('#f6edd6'), [0, 1.14, 0.146]);
    }
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(s * 0.108, 0.78, 0);
      add(box(0.19, 0.7, 0.21, 0.06), pants, [0, -0.35, 0], leg);
      add(box(0.19, 0.1, 0.3, 0.045), shoes, [0, -0.73, 0.04], leg);
      this.group.add(leg);
      this.legs.push(leg);
      const arm = new THREE.Group();
      arm.position.set(s * 0.3, 1.28, 0);
      add(box(0.145, l.long ? 0.46 : 0.26, 0.17, 0.06), top, [0, l.long ? -0.2 : -0.1, 0], arm);
      add(box(0.12, l.long ? 0.14 : 0.36, 0.14, 0.055), skin, [0, l.long ? -0.46 : -0.36, 0], arm);
      arm.rotation.z = s * 0.07;
      this.group.add(arm);
      this.arms.push(arm);
    }
    add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), skin, [0, 1.36, 0]);
    const f = new THREE.MeshStandardMaterial({ map: face(l.skin, r), roughness: 0.7 });
    add(box(0.31, 0.31, 0.29, 0.1), [skin, skin, skin, skin, f, skin], [0, 0.15, 0], this.head);
    add(box(0.34, 0.13, 0.32, 0.07), l.beanie ? mat(l.beanie) : hair, [0, 0.285, -0.005], this.head);
    add(box(0.34, l.hair === l.top ? 0.2 : 0.24, 0.1, 0.05), hair, [0, 0.18, -0.13], this.head);
    if (l.beanie) add(box(0.35, 0.07, 0.33, 0.035), mat(l.beanie), [0, 0.235, 0], this.head);
    this.head.position.y = 1.39;
    this.group.add(this.head);
    const blob = document.createElement('canvas');
    blob.width = blob.height = 64;
    const g = blob.getContext('2d')!, gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(20,14,8,.55)');
    gr.addColorStop(1, 'rgba(20,14,8,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blob), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.006;
    this.group.add(sh);
  }

  /** Aisles run along x between the racks; two cross aisles join them. */
  private plan(r: Rng) {
    const p = this.group.position, { aisles, links: [A, B], walk } = route;
    const to = r.pick(aisles), x = r.range(walk[0], walk[1]);
    const link = Math.abs(p.x - A) + Math.abs(x - A) < Math.abs(p.x - B) + Math.abs(x - B) ? A : B;
    this.path = Math.abs(p.z - to) < 0.3 ? [new THREE.Vector3(x, 0, to)] : [new THREE.Vector3(link, 0, p.z), new THREE.Vector3(link, 0, to), new THREE.Vector3(x, 0, to)];
  }
  /** Start somewhere new, looking at the clothes. */
  put(x: number, z: number) {
    this.group.position.set(x, 0, z);
    this.path = [];
    this.wait = this.rng.range(4, 14);
    this.browsing = true;
    this.group.visible = true;
  }
  private rng = new Rng(Math.floor(Math.random() * 1e9));

  /** The player is going through a rack right here: step out of shot and wander off. */
  giveWay(cam: THREE.Vector3, busy: boolean) {
    const p = this.group.position, near = Math.hypot(p.x - cam.x, p.z - cam.z);
    if (busy && near < 1.9) {
      if (this.group.visible) { this.browsing = false; this.wait = 0; this.path = []; }
      this.group.visible = false;
    } else if (!this.group.visible && near > 2.6) this.group.visible = true;
  }
  update(dt: number, player: THREE.Vector3, wander: boolean) {
    this.t += dt;
    const g = this.group;
    let walking = false;
    if (wander) {
      if (this.path.length) {
        const to = this.path[0], dx = to.x - g.position.x, dz = to.z - g.position.z, d = Math.hypot(dx, dz);
        const near = Math.hypot(player.x - g.position.x, player.z - g.position.z);
        const ahead = (player.x - g.position.x) * dx + (player.z - g.position.z) * dz > 0;
        if (d < 0.05) {
          this.path.shift();
          if (!this.path.length) { this.wait = this.rng.range(6, 18); this.browsing = true; this.faceTo = this.rng.chance(0.5) ? 0 : Math.PI; }
        } else if (!(near < 0.9 && ahead)) {
          walking = true;
          const v = Math.min(d, 0.95 * dt);
          g.position.x += (dx / d) * v;
          g.position.z += (dz / d) * v;
          this.faceTo = Math.atan2(dx, dz);
        }
      } else if ((this.wait -= dt) <= 0) {
        this.browsing = false;
        this.plan(this.rng);
      }
      const a = this.faceTo - g.rotation.y;
      g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-7 * dt));
    }
    const sw = walking ? Math.sin(this.t * 6.4) * 0.55 : 0;
    this.legs.forEach((o, i) => { o.rotation.x += ((i ? -sw : sw) - o.rotation.x) * 0.25; });
    this.arms.forEach((o, i) => {
      const reach = this.browsing ? -1.25 + Math.sin(this.t * 2.1 + i * 1.7) * 0.22 : (i ? sw : -sw) * 0.8 + Math.sin(this.t * 1.5) * 0.02;
      o.rotation.x += (reach - o.rotation.x) * 0.12;
    });
    // glance at the player when they are close
    const dx = player.x - g.position.x, dz = player.z - g.position.z;
    let look = Math.atan2(dx, dz) - g.rotation.y;
    look = Math.atan2(Math.sin(look), Math.cos(look));
    const want = Math.hypot(dx, dz) < 3.2 && Math.abs(look) < 1.3 ? look : Math.sin(this.t * 0.4) * 0.25;
    this.head.rotation.y += (Math.max(-0.9, Math.min(0.9, want)) - this.head.rotation.y) * 0.06;
    this.head.rotation.x = this.browsing ? 0.22 : Math.sin(this.t * 1.5) * 0.015;
  }
  private faceTo = 0;
}

export function makePeople() {
  const cashier = new Person({ skin: '#c98d62', hair: '#2b1d18', top: '#e9dfc8', pants: '#33405a', shoes: '#2a2a2c', apron: '#7c2f24', long: true }, 1);
  cashier.group.position.set(-7.3, 0, 5.95);
  cashier.group.rotation.y = Math.PI;
  const a = new Person({ skin: '#8a5a3c', hair: '#1c1512', top: '#d99f3a', pants: '#5b7ba3', shoes: '#efeee8', beanie: '#7c2f24' }, 2);
  a.group.position.set(-3.2, 0, -3.15);
  const b = new Person({ skin: '#edc3a0', hair: '#a34a2a', top: '#5b7f78', pants: '#2a2a2e', shoes: '#b5452f', long: true }, 3);
  b.group.position.set(1.2, 0, 1.45);
  a.browsing = b.browsing = true;
  /** Everyone into another store. */
  const enter = (l: Layout) => {
    route = { aisles: l.aisles ?? [-5.75, -3.15, -0.85, 1.45, 3.8], links: l.links ?? [4.9, -7.4], walk: l.walk ?? [-6.2, 3.6] };
    cashier.group.position.set(l.counter.x + 0.1, 0, l.counter.z + 1.05);
    a.put(route.walk[0] * 0.6, route.aisles[1]);
    b.put(route.walk[1] * 0.6, route.aisles[0]);
  };
  return { cashier, shoppers: [a, b], all: [cashier, a, b], enter };
}
