import * as THREE from 'three';
import { isGarment, type ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';

/** Where a piece was on screen when you picked it up: pixels, and whether it was lying down. */
export interface From { x: number; y: number; h: number; flat: boolean; yaw: number }

/** Holding one piece up to the light: the shop goes soft behind it and you can turn it over. */
export class Stage {
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
  private pivot = new THREE.Group();
  private rt = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private bg: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private yaw = 0;
  private pitch = 0;
  private vy = 0;
  private zoom = 1;
  private zoomTo = 1;
  private t = 0;
  item: Item | null = null;
  private hi: THREE.Group | null = null;
  private size = 1;

  constructor(private f: ItemFactory, env: THREE.Texture) {
    this.scene.environment = env;
    this.scene.environmentIntensity = 1.2;
    const key = new THREE.DirectionalLight('#fffaf0', 2.3);
    key.position.set(-1.6, 2.2, 2.6);
    const rim = new THREE.DirectionalLight('#bcd6ff', 1.1);
    rim.position.set(2.4, 1.2, -1.8);
    this.scene.add(key, rim, this.pivot);
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: this.rt.texture }, k: { value: 0 }, a: { value: 1.7 }, dim: { value: 1 } },
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,a,dim;
        void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<40;i++){float r=sqrt(float(i)/40.)*.045*k,g=float(i)*2.399;vec2 o=vec2(cos(g),sin(g)*a)*r;s+=min(textureLod(t,u+o,3.6*k).rgb,vec3(1.6));w+=1.;}
        vec2 v=(u-.5)*vec2(1.,.9);gl_FragColor=vec4(s/w*mix(1.,.62,k)*(1.-dot(v,v)*.9*k)*dim,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -1;
    this.scene.add(this.bg);
  }

  /** Another store, another light. */
  relight(env: THREE.Texture) { this.scene.environment = env; }

  open(it: Item, price: { now: number; was: number } | undefined, renderer: THREE.WebGLRenderer, world: THREE.Scene, cam: THREE.PerspectiveCamera, from?: From) {
    renderer.setRenderTarget(this.rt);
    renderer.render(world, cam);
    renderer.setRenderTarget(null);
    this.item = it;
    const g = (this.hi = this.f.high(it, price));
    g.removeFromParent();
    g.visible = true;
    g.rotation.set(0, 0, 0);
    g.scale.setScalar(1);
    const model = DESIGN[it.design].model;
    const h = g.getObjectByName('hanger');
    if (h) h.visible = true;
    const b = this.f.shape(model).box, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    if (isGarment(model)) c.y += 0.045; // leave room for the hanger hook
    g.position.copy(c).multiplyScalar(-1);
    this.size = Math.max(isGarment(model) ? s.y + 0.15 : s.y * 1.12, s.x * 0.95, isGarment(model) ? 0.7 : 0.16);
    this.pivot.clear();
    this.pivot.add(g);
    this.mask(-99, true);
    this.tall = isGarment(model) ? s.y + 0.1 : s.y;
    this.from = from ?? null;
    this.intro = from ? 0 : 1;
    this.yaw = from ? (from.flat ? 0.25 : isGarment(model) ? from.yaw : 0) : isGarment(model) ? 0.9 : 1.4;
    this.vy = 0;
    this.pitch = isGarment(model) ? 0 : 0.16;
    this.home = isGarment(model) ? 0 : -0.42;
    this.zoom = from ? 1 : 0.8;
    this.zoomTo = 1;
    this.t = 0;
    this.held = false;
    this.after = this.bg.material.uniforms.dim.value = 1;
  }
  private from: From | null = null;
  private intro = 1;
  private tall = 1;
  /** Impatient clicks speed an ordinary scan up. The big ones take their time. */
  hurry() {
    const s = this.scanning;
    if (!s || s.dim < 0.3) return;
    const now = performance.now(), k = (now - s.from) / 1000 / s.len;
    s.len *= 0.35;
    s.from = now - k * s.len * 1000;
    s.dim = 0.29;
  }
  private home = 0;
  private held = false;
  private scanning: { from: number; len: number; dim: number; lo: number; hi: number; done: () => void } | null = null;
  /** Dim the piece, then light it up from the top down. */
  scan(len: number, dim: number, done: () => void) {
    if (!this.hi || !this.item) return done();
    const b = this.f.shape(DESIGN[this.item.design].model).box;
    this.scanning = { from: performance.now(), len, dim, lo: b.min.y - 0.02, hi: b.max.y + 0.02, done };
    this.home = Math.round(this.home / (Math.PI * 2)) * Math.PI * 2;
    this.held = false;
    this.zoomTo = 1;
    this.mask(this.scanning.hi, false);
  }
  private mask(y: number, extras: boolean) {
    this.hi?.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const u = (o.material as THREE.Material).userData.scan as { value: number } | undefined;
      if (u) u.value = y;
      else if (o.name !== 'hanger') o.visible = extras;
    });
  }
  private step(dt: number) {
    const s = this.scanning;
    const d = this.bg.material.uniforms.dim;
    if (!s) { d.value += (this.after - d.value) * (1 - Math.exp(-5 * dt)); return; }
    // real time, so it stays in step with the overlay on slow machines
    const k = Math.min(1, (performance.now() - s.from) / 1000 / s.len);
    d.value = 1 - (1 - s.dim) * Math.min(1, k * 1.6);
    this.after = 0.55 + 0.45 * s.dim;
    // hold on the shape first, sweep, and slow down near the end
    const e = Math.max(0, (k - 0.25) / 0.75), y = s.hi + (s.lo - s.hi) * (e < 0.7 ? e * 1.15 : 0.805 + (e - 0.7) * 0.65);
    this.mask(y, false);
    if (k < 1) return;
    this.endScan();
    s.done();
  }
  private after = 1;
  private endScan() {
    this.scanning = null;
    this.mask(-99, true);
  }
  close() {
    if (this.scanning) this.endScan();
    this.item = null;
    this.hi?.removeFromParent();
    this.hi = null;
  }
  drag(dx: number, dy: number) {
    if (this.scanning) return;
    const now = performance.now(), gap = Math.max(8, now - this.dragAt) / 1000;
    this.dragAt = now;
    this.held = this.dragging = true;
    this.yaw += dx * 0.009;
    this.vy = Math.max(-5, Math.min(5, (dx * 0.009) / gap));
    this.pitch = Math.max(-0.7, Math.min(0.9, this.pitch + dy * 0.005));
  }
  /** Let go: a flick keeps turning a little, a slow drag stops where you left it. */
  release() {
    this.dragging = false;
    if (performance.now() - this.dragAt > 70) this.vy = 0;
  }
  private dragging = false;
  private dragAt = 0;
  turn() {
    this.held = false;
    this.home += Math.PI;
  }
  wheel(d: number) { this.zoomTo = Math.max(0.75, Math.min(3.2, this.zoomTo * Math.exp(-d * 0.0012))); }

  /** `side` and `below` are the pixels the info card covers, `top` those under the HUD. */
  render(dt: number, r: THREE.WebGLRenderer, w: number, h: number, side: number, below: number, top: number) {
    this.t += dt;
    this.step(dt);
    if (this.held) {
      if (!this.dragging) this.yaw += this.vy * dt;
      this.vy *= Math.exp(-6 * dt);
    } else this.yaw += (this.home - this.yaw) * (1 - Math.exp(-6 * dt));
    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-9 * dt));
    this.intro = Math.min(1, this.intro + dt / 0.42);
    const far = (1 - this.intro) ** 3, f = this.from;
    this.pivot.rotation.set(this.pitch - (f?.flat ? far * 0.95 : 0), this.yaw + Math.sin(this.t * 0.9) * 0.02, Math.sin(this.t * 1.3) * 0.006);
    // keep the piece centred in whatever the info card leaves free
    const fw = w - side, fh = h - below - top;
    this.cam.aspect = w / h;
    const need = Math.max(this.size / (fh / h), (this.size * 1.12) / ((fw / h))) * 1.12;
    // it comes to you from wherever it was lying or hanging
    const near = (a: number, b: number) => a + (b - a) * far;
    const ox = side / 2, oy = (below - top) / 2, grow = f ? near(1, Math.min(1, ((f.h / h) * need) / this.tall)) : 1;
    this.cam.setViewOffset(w, h, f ? near(ox, w / 2 - f.x) : ox, f ? near(oy, h / 2 - f.y) : oy, w, h);
    this.cam.position.set(0, 0, need / (2 * Math.tan((this.cam.fov * Math.PI) / 360)) / this.zoom / grow);
    this.cam.updateProjectionMatrix();
    this.bg.material.uniforms.k.value = Math.min(1, this.t * 5);
    this.bg.material.uniforms.a.value = w / h;
    r.render(this.scene, this.cam);
  }

  /** Paint and upload a piece ahead of time. */
  paint(it: Item, price: { now: number; was: number } | undefined, r: THREE.WebGLRenderer) {
    this.f.high(it, price).traverse((o) => {
      const m = o instanceof THREE.Mesh ? (o.material as THREE.MeshStandardMaterial) : null;
      for (const t of [m?.map, m?.normalMap]) if (t) r.initTexture(t);
    });
  }
  /** Build every shader the close-up needs while the loading bar is still up. */
  prime(it: Item, r: THREE.WebGLRenderer) {
    const g = this.f.high(it, { now: 1, was: 1 }), rt = new THREE.WebGLRenderTarget(16, 16);
    this.pivot.add(g);
    r.compile(this.scene, this.cam);
    r.setRenderTarget(rt);
    r.render(this.scene, this.cam);
    r.setRenderTarget(null);
    g.removeFromParent();
    this.f.forgetHigh();
    rt.dispose();
  }

  /** Little product shot for the phone. */
  thumb(it: Item, r: THREE.WebGLRenderer, px = 200) {
    const model = DESIGN[it.design].model;
    const m = this.f.low(it);
    const b = this.f.shape(model).box, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    m.position.copy(c).multiplyScalar(-1);
    const p = new THREE.Group();
    p.add(m);
    p.rotation.set(isGarment(model) ? 0 : 0.2, isGarment(model) ? 0.12 : -0.5, 0);
    const cam = new THREE.PerspectiveCamera(20, 1, 0.05, 20);
    cam.position.z = (Math.max(s.x, s.y) * 1.16) / (2 * Math.tan((10 * Math.PI) / 180)) + s.z / 2;
    const sc = new THREE.Scene();
    sc.background = new THREE.Color('#e9dfc8');
    sc.environment = this.scene.environment;
    const l = new THREE.DirectionalLight('#fff', 1.6);
    l.position.set(-1, 2, 3);
    sc.add(l, p);
    const rt = new THREE.WebGLRenderTarget(px, px, { samples: 4, colorSpace: THREE.SRGBColorSpace });
    r.setRenderTarget(rt);
    const tm = r.toneMapping;
    r.render(sc, cam);
    const buf = new Uint8Array(px * px * 4);
    r.readRenderTargetPixels(rt, 0, 0, px, px, buf);
    r.setRenderTarget(null);
    r.toneMapping = tm;
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const g = cv.getContext('2d')!, im = g.createImageData(px, px);
    for (let y = 0; y < px; y++) im.data.set(buf.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4);
    g.putImageData(im, 0, 0);
    rt.dispose();
    this.f.dispose(m);
    return cv.toDataURL('image/jpeg', 0.86);
  }
}
