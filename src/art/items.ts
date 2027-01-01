import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import { isBottom, isGarment, isRibbed, MODELS } from '../data/shapes';
import type { Colorway, Design, Model, Slots } from '../data/types';
import { Rng } from '../sim/rng';
import { shade } from './color';
import { creaseNormal, DRAPE, FEEL, fabricNormal } from './fabric';
import { Painter } from './painter';
import { drawLabel, drawPriceTag } from './tags';

/** The bottom slice of every texture is a row of flat swatches for soles, cords, buttons... */
const MAIN = 0.94;
const SLOTS = ['cord', 'button', 'metal', 'sole', 'outsole', 'lace', 'inner', 'trim', 'white'] as const;
/** Models ship quantized; merging and moving them needs plain floats. */
function floats(g: THREE.BufferGeometry) {
  const out = new THREE.BufferGeometry();
  out.setIndex(g.index!.clone());
  for (const [k, a] of Object.entries(g.attributes)) {
    if (!['position', 'normal', 'uv', 'color'].includes(k)) continue;
    const n = k === 'uv' ? 2 : 3, f = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) {
      f[i * n] = a.getX(i);
      f[i * n + 1] = a.getY(i);
      if (n > 2) f[i * n + 2] = a.getZ(i);
    }
    out.setAttribute(k, new THREE.BufferAttribute(f, n));
  }
  return out;
}
/** Baked shading sits on the corners of fairly large triangles and shows as teeth along the
 * side seams. Averaging it with its neighbours a few times leaves the soft folds only. */
function softShade(g: THREE.BufferGeometry) {
  const P = g.getAttribute('position'), C = g.getAttribute('color'), I = g.index!.array, n = P.count, at = new Map<string, number>(), same = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`;
    if (!at.has(k)) at.set(k, m++);
    same[i] = at.get(k)!;
  }
  let v = new Float32Array(m);
  for (let i = 0; i < n; i++) v[same[i]] = Math.max(v[same[i]], C.getX(i));
  for (let pass = 0; pass < 4; pass++) {
    const sum = new Float32Array(m), w = new Float32Array(m);
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = same[I[t + k]], b = same[I[t + ((k + 1) % 3)]];
      sum[a] += v[b]; sum[b] += v[a]; w[a]++; w[b]++;
    }
    v = v.map((x, i) => (w[i] ? 0.4 * x + (0.6 * sum[i]) / w[i] : x));
  }
  for (let i = 0; i < n; i++) C.setXYZ(i, v[same[i]], v[same[i]], v[same[i]]);
}
const swatchUV = (i: number) => [(i + 0.5) / SLOTS.length, (1 + MAIN) / 2];
interface Shape {
  low: THREE.BufferGeometry;
  /** low plus its hanger, still one draw call */
  hung: THREE.BufferGeometry;
  main: THREE.BufferGeometry;
  metal?: THREE.BufferGeometry;
  box: THREE.Box3;
  /** where the neck label and the price tag attach */
  label?: THREE.Vector3;
  tag: THREE.Vector3;
}

/** Height of the inside of the hook above the garment's own origin. */
export const hookOf = (m: Model) => (isBottom(m) ? 0.119 : 0.085);

export { isBottom, isGarment };

export function paintItem(canvas: HTMLCanvasElement, d: Design, c: Colorway, seed: number, flaw?: Item['flaw']) {
  const full = canvas.height;
  canvas.height = Math.round(full * MAIN);
  const p = new Painter(canvas, d.model, new Rng(seed));
  d.art(p, c);
  const rib = d.ribs !== false && isRibbed(d.model);
  if (rib && d.model !== 'sweats') {
    const [col, stripes] = d.ribs ? d.ribs(c) : [p.base];
    p.ribs(col, stripes, d.model === 'bomber' || d.model === 'ma1' ? 6.5 : 6);
  }
  p.construct(d.stitch, rib);
  p.mottle(d.fabric === 'leather' || d.fabric === 'suede' ? 0.09 : 0.045);
  if (flaw) p.wear(flaw);
  const art = document.createElement('canvas');
  art.width = canvas.width;
  art.height = canvas.height;
  art.getContext('2d')!.drawImage(canvas, 0, 0);
  canvas.height = full;
  const g = canvas.getContext('2d')!;
  g.drawImage(art, 0, 0);
  const base = p.base;
  const s: Required<Slots> = { cord: shade(base, 0.25), button: '#e6dfcc', metal: '#c9b27a', sole: '#eeece4', outsole: '#b98e5c', lace: '#efede6', inner: '#3a3634', trim: shade(base, -0.3), ...d.slots?.(c) };
  const swatch: Record<string, string> = { ...s, white: '#ffffff' };
  SLOTS.forEach((k, i) => {
    g.fillStyle = swatch[k];
    g.fillRect((i * canvas.width) / SLOTS.length, full * MAIN, canvas.width / SLOTS.length + 1, full);
  });
  return { base, slots: s, span: p.span };
}

/** Cloth seen from the inside is plain and darker, with no print showing through. */
function insideOut(mat: THREE.MeshStandardMaterial, color: string, cloth: { fold: number; yarn: number; fuzz: number; scale: number; at: [number, number] }, fine: boolean) {
  // yarn, fuzz and creases only for a piece you are looking at: on a full rack nobody sees them and every frame pays
  if (fine) mat.defines = { ...mat.defines, CLOTH_FINE: '' };
  const drape = { value: new THREE.Vector4(cloth.fold, cloth.yarn, cloth.fuzz, cloth.scale) }, foldAt = { value: new THREE.Vector2(...cloth.at) }, folds = { value: creaseNormal() };
  const u = { value: new THREE.Color(color) }, scan = { value: -99 };
  mat.userData.scan = scan;
  mat.onBeforeCompile = (s) => {
    s.uniforms.insideColor = u;
    s.uniforms.scan = scan;
    Object.assign(s.uniforms, { drape, foldAt, folds });
    s.vertexShader = 'varying float vRise;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRise = position.y;');
    // below the scan line a piece is grey and dim, with a bright band where the light is
    s.fragmentShader = 'uniform vec3 insideColor;\nuniform float scan;\nuniform vec4 drape;\nuniform vec2 foldAt;\nuniform sampler2D folds;\nvarying float vRise;\nfloat speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' + s.fragmentShader
      // flat swatches (soles, lenses, fur) have no cloth to bump
      .replace('#include <normal_fragment_maps>', `if (vMapUv.y < ${MAIN}) {\n#include <normal_fragment_maps>\n#ifdef CLOTH_FINE\n vec2 crease = texture2D(folds, vNormalMapUv * drape.w + foldAt).xy * 2. - 1.;\n normal = normalize(normal + (tbn[0] * crease.x + tbn[1] * crease.y) * drape.x);\n#endif\n}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef CLOTH_FINE
      if (vMapUv.y < ${MAIN} && drape.y > 0.) { // yarns are never quite the same shade; fades out before it can shimmer
        vec2 yq = vNormalMapUv * 34.; float ynear = 1. - smoothstep(.35, 1.1, max(fwidth(yq.x), fwidth(yq.y)));
        diffuseColor.rgb *= 1. + (speck(floor(yq * vec2(1., .3))) + speck(floor(yq.yx * vec2(1., .3)) + 7.) - 1.) * drape.y * ynear;
      }
      #endif
      if (!gl_FrontFacing) diffuseColor.rgb = insideColor * 0.5;
      if (vRise < scan) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, .12) * vec3(.3, .32, .38);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef CLOTH_FINE
      totalEmissiveRadiance += diffuseColor.rgb * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.) * drape.z;
      #endif
      if (scan > -50.) totalEmissiveRadiance += vec3(1., .93, .78) * (exp(-pow((vRise - scan) / .012, 2.)) * 1.6 + smoothstep(.16, 0., vRise - scan) * step(scan, vRise) * .22);`);
  };
  mat.customProgramCacheKey = () => (fine ? 'cloth-fine' : 'cloth');
}

export class ItemFactory {
  private shapes = new Map<Model, Shape>();
  hanger!: THREE.BufferGeometry;
  clipHanger!: THREE.BufferGeometry;
  /** hi-res paints are kept for the last few pieces only */
  private hi = new Map<string, THREE.Group>();
  private hangerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  private labelGeo = new THREE.PlaneGeometry(0.056, 0.028);
  private tagGeo = new THREE.PlaneGeometry(0.052, 0.104).translate(0, -0.045, 0);

  constructor(private lowSize = 512, private hiSize = 2048, private aniso = 8, private keep = 8) {}

  async load(base: string, tick: () => void) {
    const L = new GLTFLoader();
    await Promise.all([...MODELS.map(async (m) => {
      const g = await L.loadAsync(`${base}models/${m}.glb`);
      const parts: Record<'low' | 'main' | 'metal', THREE.BufferGeometry[]> = { low: [], main: [], metal: [] };
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const low = /_low/.test(o.name + (o.parent?.name ?? ''));
        const slot = (o.material as THREE.Material).name;
        const geo = floats(o.geometry as THREE.BufferGeometry).applyMatrix4(o.matrixWorld);
        // one layout for everything so the pieces can be merged
        const col = geo.getAttribute('color'), n = geo.getAttribute('position').count;
        const cc = new Float32Array(n * 3).fill(1);
        if (col) for (let i = 0; i < n; i++) cc.set([col.getX(i), col.getX(i), col.getX(i)], i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
        const uv = geo.getAttribute('uv');
        const flat = new Float32Array(n * 2);
        const i = SLOTS.indexOf(slot as (typeof SLOTS)[number]);
        for (let k = 0; k < n; k++) i < 0 ? flat.set([uv.getX(k), uv.getY(k) * MAIN], k * 2) : flat.set(swatchUV(i), k * 2);
        geo.setAttribute('uv', new THREE.BufferAttribute(flat, 2));
        if (isGarment(m) && !low && i < 0) softShade(geo);
        parts[low ? 'low' : slot === 'metal' ? 'metal' : 'main'].push(geo);
      });
      const join = (a: THREE.BufferGeometry[]) => (a.length ? mergeGeometries(a) : undefined);
      this.shapes.set(m, this.anchors(m, { low: join(parts.low)!, main: join(parts.main)!, metal: join(parts.metal) }));
      tick();
    }), (async () => {
      const g = await L.loadAsync(`${base}models/hangers.glb`);
      g.scene.updateMatrixWorld(true);
      const grab = (name: string) => {
        const out: THREE.BufferGeometry[] = [];
        g.scene.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || (o.parent?.name !== name && o.name !== name)) return;
          const geo = floats(o.geometry as THREE.BufferGeometry).applyMatrix4(o.matrixWorld);
          const c = new THREE.Color({ wood: '#c08a52', metal: '#b9bcc2', inner: '#26262a' }[(o.material as THREE.Material).name] ?? '#fff');
          const n = geo.getAttribute('position').count, cc = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) cc.set([c.r, c.g, c.b], i * 3);
          for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k);
          geo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
          const w = swatchUV(SLOTS.indexOf('white')), uv = new Float32Array(n * 2);
          for (let i = 0; i < n; i++) uv.set(w, i * 2);
          geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          out.push(geo);
        });
        return mergeGeometries(out)!;
      };
      this.hanger = grab('hanger');
      this.clipHanger = grab('cliphanger');
      tick();
    })()]);
    for (const [m, s] of this.shapes) if (isGarment(m)) s.hung = mergeGeometries([s.low, isBottom(m) ? this.clipHanger : this.hanger])!;
  }
  private anchors(m: Model, s: Pick<Shape, 'low' | 'main' | 'metal'>): Shape {
    s.main.computeBoundingBox();
    const box = s.main.boundingBox!, size = box.getSize(new THREE.Vector3());
    const probe = new THREE.Mesh(s.main, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const ray = new THREE.Raycaster();
    const hit = (x: number, y: number, z: number, dz: number) => {
      ray.set(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 0, dz));
      return ray.intersectObject(probe)[0]?.point;
    };
    const top = isGarment(m) && !isBottom(m);
    const label = top ? hit(0, m === 'tank' || m === 'dress' ? -0.085 : -0.05, 0, -1) : undefined;
    const tx = isGarment(m) ? (top ? -0.13 : -0.1) : box.min.x + size.x * 0.3, ty = isGarment(m) ? (top ? -0.09 : -0.045) : box.min.y + size.y * 0.62;
    // the tag hangs in front of the lowest fold behind it, not through it
    const tag = hit(tx, ty, 2, -1) ?? new THREE.Vector3(tx, ty, box.max.z);
    for (const dx of [-0.026, 0, 0.026]) for (let d = 0; d <= 0.1; d += 0.02) tag.z = Math.max(tag.z, hit(tx + dx, ty - d, 2, -1)?.z ?? -9);
    return { ...s, hung: s.low, box, label, tag };
  }
  static readonly steps = MODELS.length + 1;

  shape(m: Model) { return this.shapes.get(m)!; }

  private material(it: Item, size: number) {
    const d = DESIGN[it.design];
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size / 2;
    const { base, slots, span } = paintItem(cv, d, d.colors[it.color], it.seed, it.flaw);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = this.aniso;
    const [bump, rough, tile] = FEEL[d.fabric];
    const nm = fabricNormal(d.fabric).clone();
    nm.repeat.set(span[0] / tile, span[1] / tile);
    const mat = new THREE.MeshStandardMaterial({ map, normalMap: nm, normalScale: new THREE.Vector2(bump, bump), roughness: rough, vertexColors: true, side: THREE.DoubleSide });
    const [fold, yarn, fuzz] = DRAPE[d.fabric], soft = isGarment(d.model);
    insideOut(mat, base, { fold: soft ? fold : 0, yarn, fuzz, scale: tile / 0.6, at: [(it.seed % 97) / 97, (it.seed % 89) / 89] }, size === this.hiSize);
    return { mat, slots };
  }

  /** Cheap version for the racks: one mesh, one draw call. */
  low(it: Item, hung = false, size = this.lowSize) {
    const sh = this.shape(DESIGN[it.design].model);
    const m = new THREE.Mesh(hung ? sh.hung : sh.low, this.material(it, size).mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  dispose(m: THREE.Mesh) {
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.map?.dispose();
    mat.normalMap?.dispose();
    mat.dispose();
  }

  has(it: Item) { return this.hi.has(it.uid); }

  /** Prices change overnight, so the printed tags have to go. */
  forgetHigh() {
    for (const g of this.hi.values()) {
      g.traverse((o) => { if (o instanceof THREE.Mesh && o.name !== 'hanger') this.dispose(o); });
      g.removeFromParent();
    }
    this.hi.clear();
  }

  /** Full detail, for looking at a piece up close. `price` prints the hang tag. */
  high(it: Item, price?: { now: number; was: number }) {
    const hit = this.hi.get(it.uid);
    if (hit) {
      this.hi.delete(it.uid);
      this.hi.set(it.uid, hit);
      return hit;
    }
    const s = this.shape(DESIGN[it.design].model);
    const { mat, slots } = this.material(it, this.hiSize);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(s.main, mat));
    if (s.metal) g.add(new THREE.Mesh(s.metal, new THREE.MeshStandardMaterial({ color: slots.metal, metalness: 1, roughness: 0.28, vertexColors: true })));
    const model = DESIGN[it.design].model;
    if (isGarment(model)) {
      const h = new THREE.Mesh(isBottom(model) ? this.clipHanger : this.hanger, this.hangerMat);
      h.name = 'hanger';
      g.add(h);
    }
    if (s.label) {
      const t = new THREE.CanvasTexture(drawLabel(it));
      t.colorSpace = THREE.SRGBColorSpace;
      const l = new THREE.Mesh(this.labelGeo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
      l.position.copy(s.label).add(new THREE.Vector3(0, 0, 0.004));
      g.add(l);
    }
    if (price) {
      const l = new THREE.Group();
      for (const back of [false, true]) {
        const t = new THREE.CanvasTexture(drawPriceTag(it, price, back));
        t.colorSpace = THREE.SRGBColorSpace;
        const f = new THREE.Mesh(this.tagGeo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, transparent: true, alphaTest: 0.5 }));
        f.name = 'price';
        if (back) f.rotation.y = Math.PI;
        l.add(f);
      }
      l.position.copy(s.tag).add(new THREE.Vector3(0, 0, 0.012));
      l.rotation.set(-0.06, 0, 0.12);
      g.add(l);
    }
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    this.hi.set(it.uid, g);
    if (this.hi.size > this.keep) {
      const [k, old] = this.hi.entries().next().value!;
      old.traverse((o) => { if (o instanceof THREE.Mesh && o.name !== 'hanger') this.dispose(o); });
      old.removeFromParent();
      this.hi.delete(k);
    }
    return g;
  }
}
