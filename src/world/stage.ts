import * as THREE from 'three';
import { isGarment, type ItemFactory } from '../art/items';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';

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
      uniforms: { t: { value: this.rt.texture }, k: { value: 0 }, a: { value: 1.7 } },
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,a;
        void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<40;i++){float r=sqrt(float(i)/40.)*.045*k,g=float(i)*2.399;vec2 o=vec2(cos(g),sin(g)*a)*r;s+=min(textureLod(t,u+o,3.6*k).rgb,vec3(1.6));w+=1.;}
        vec2 v=(u-.5)*vec2(1.,.9);gl_FragColor=vec4(s/w*mix(1.,.62,k)*(1.-dot(v,v)*.9*k),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    }));
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -1;
    this.scene.add(this.bg);
  }

  open(it: Item, price: { now: number; was: number } | undefined, renderer: THREE.WebGLRenderer, world: THREE.Scene, cam: THREE.PerspectiveCamera) {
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
    this.yaw = isGarment(model) ? 0.9 : 1.4;
    this.vy = 0;
    this.pitch = isGarment(model) ? 0 : 0.16;
    this.home = isGarment(model) ? 0 : -0.42;
    this.zoom = 0.8;
    this.zoomTo = 1;
    this.t = 0;
    this.held = false;
  }
  private home = 0;
  private held = false;
  close() {
    this.item = null;
    this.hi?.removeFromParent();
    this.hi = null;
  }
  drag(dx: number, dy: number) {
    this.held = true;
    this.yaw += dx * 0.009;
    this.vy = dx * 0.5;
    this.pitch = Math.max(-0.7, Math.min(0.9, this.pitch + dy * 0.005));
  }
  turn() {
    this.held = false;
    this.home += Math.PI;
  }
  wheel(d: number) { this.zoomTo = Math.max(0.75, Math.min(3.2, this.zoomTo * Math.exp(-d * 0.0012))); }

  render(dt: number, r: THREE.WebGLRenderer, w: number, h: number, panel: number) {
    this.t += dt;
    if (this.held) {
      this.vy *= Math.exp(-3 * dt);
      this.yaw += this.vy * dt * 0.6;
    } else this.yaw += (this.home - this.yaw) * (1 - Math.exp(-6 * dt));
    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-9 * dt));
    this.pivot.rotation.set(this.pitch, this.yaw + Math.sin(this.t * 0.9) * 0.02, Math.sin(this.t * 1.3) * 0.006);
    // keep the piece centred in whatever the info card leaves free
    const tall = w < h;
    const fw = tall ? w : w - panel, fh = tall ? h - panel : h;
    this.cam.aspect = w / h;
    this.cam.setViewOffset(w, h, tall ? 0 : panel / 2, tall ? panel / 2 : 0, w, h);
    const need = Math.max(this.size / (fh / h), (this.size * 1.12) / ((fw / h))) * 1.12;
    this.cam.position.set(0, 0, need / (2 * Math.tan((this.cam.fov * Math.PI) / 360)) / this.zoom);
    this.cam.updateProjectionMatrix();
    this.bg.material.uniforms.k.value = Math.min(1, this.t * 5);
    this.bg.material.uniforms.a.value = w / h;
    r.render(this.scene, this.cam);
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
