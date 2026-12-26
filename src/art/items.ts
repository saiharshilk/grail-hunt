import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import type { Colorway, Design, Model, Slots } from '../data/types';
import { Rng } from '../sim/rng';
import { shade } from './color';
import { FEEL, fabricNormal } from './fabric';
import { Painter } from './painter';

/** The bottom slice of every texture is a row of flat swatches for soles, cords, buttons... */
const MAIN = 0.94;
const SLOTS = ['cord', 'button', 'metal', 'sole', 'outsole', 'lace', 'inner', 'trim'] as const;
const MODELS: Model[] = ['tee', 'babytee', 'longsleeve', 'tank', 'crewneck', 'hoodie', 'ziphoodie', 'buttonup', 'bowling', 'polo', 'trucker', 'bomber', 'puffer', 'coat', 'dress', 'jeans', 'baggy', 'cargos', 'sweats', 'shorts', 'skirt', 'lowtop', 'hightop', 'runner', 'boot', 'loafer', 'tote', 'duffel', 'flapbag', 'backpack', 'cap', 'beanie', 'bucket'];
const RIBBED = new Set<Model>(['crewneck', 'hoodie', 'ziphoodie', 'bomber', 'sweats']);
interface Shape { low: THREE.BufferGeometry; main: THREE.BufferGeometry; metal?: THREE.BufferGeometry }

export const isGarment = (m: Model) => MODELS.indexOf(m) < 21;
export const isBottom = (m: Model) => ['jeans', 'baggy', 'cargos', 'sweats', 'shorts', 'skirt'].includes(m);

export function paintItem(canvas: HTMLCanvasElement, d: Design, c: Colorway, seed: number, flaw?: Item['flaw']) {
  const full = canvas.height;
  canvas.height = Math.round(full * MAIN);
  const p = new Painter(canvas, d.model, new Rng(seed));
  d.art(p, c);
  const rib = d.ribs !== false && RIBBED.has(d.model);
  if (rib && d.model !== 'sweats') {
    const [col, stripes] = d.ribs ? d.ribs(c) : [p.base];
    p.ribs(col, stripes, d.model === 'bomber' ? 6.5 : 6);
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
  SLOTS.forEach((k, i) => {
    g.fillStyle = s[k];
    g.fillRect((i * canvas.width) / 8, full * MAIN, canvas.width / 8 + 1, full);
  });
  return { base, slots: s, span: p.span };
}

/** Cloth seen from the inside is plain and darker, with no print showing through. */
function insideOut(mat: THREE.MeshStandardMaterial, color: string) {
  const u = { value: new THREE.Color(color) };
  mat.onBeforeCompile = (s) => {
    s.uniforms.insideColor = u;
    s.fragmentShader = 'uniform vec3 insideColor;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n if (!gl_FrontFacing) diffuseColor.rgb = insideColor * ${'0.5'};`);
  };
  mat.customProgramCacheKey = () => 'cloth';
}

export class ItemFactory {
  private shapes = new Map<Model, Shape>();
  hanger!: THREE.BufferGeometry;
  clipHanger!: THREE.BufferGeometry;
  /** hi-res paints are kept for the last few pieces only */
  private hi = new Map<string, THREE.Group>();

  constructor(private lowSize = 512, private hiSize = 2048, private aniso = 8, private keep = 6) {}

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
        const geo = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
        // one layout for everything so the pieces can be merged
        const col = geo.getAttribute('color'), n = geo.getAttribute('position').count;
        const cc = new Float32Array(n * 3).fill(1);
        if (col) for (let i = 0; i < n; i++) cc.set([col.getX(i), col.getX(i), col.getX(i)], i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
        const uv = geo.getAttribute('uv');
        const flat = new Float32Array(n * 2);
        const i = SLOTS.indexOf(slot as (typeof SLOTS)[number]);
        for (let k = 0; k < n; k++) i < 0 ? flat.set([uv.getX(k), uv.getY(k) * MAIN], k * 2) : flat.set([(i + 0.5) / 8, (1 + MAIN) / 2], k * 2);
        geo.setAttribute('uv', new THREE.BufferAttribute(flat, 2));
        parts[low ? 'low' : slot === 'metal' ? 'metal' : 'main'].push(geo);
      });
      const join = (a: THREE.BufferGeometry[]) => (a.length ? mergeGeometries(a) : undefined);
      this.shapes.set(m, { low: join(parts.low)!, main: join(parts.main)!, metal: join(parts.metal) });
      tick();
    }), (async () => {
      const g = await L.loadAsync(`${base}models/hangers.glb`);
      const grab = (name: string) => {
        const out: THREE.BufferGeometry[] = [];
        g.scene.traverse((o) => {
          if (!(o instanceof THREE.Mesh) || (o.parent?.name !== name && o.name !== name)) return;
          const geo = (o.geometry as THREE.BufferGeometry).clone();
          const c = new THREE.Color({ wood: '#c08a52', metal: '#b9bcc2', inner: '#26262a' }[(o.material as THREE.Material).name] ?? '#fff');
          const n = geo.getAttribute('position').count, cc = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) cc.set([c.r, c.g, c.b], i * 3);
          for (const k of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(k)) geo.deleteAttribute(k);
          geo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
          out.push(geo);
        });
        return mergeGeometries(out)!;
      };
      this.hanger = grab('hanger');
      this.clipHanger = grab('cliphanger');
      tick();
    })()]);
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
    insideOut(mat, base);
    return { mat, slots };
  }

  /** Cheap version for the racks: one mesh, one draw call. */
  low(it: Item) {
    const m = new THREE.Mesh(this.shape(DESIGN[it.design].model).low, this.material(it, this.lowSize).mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  dispose(m: THREE.Mesh) {
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.map?.dispose();
    mat.normalMap?.dispose();
    mat.dispose();
  }

  /** Full detail, for looking at a piece up close. */
  high(it: Item) {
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
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    this.hi.set(it.uid, g);
    if (this.hi.size > this.keep) {
      const [k, old] = this.hi.entries().next().value!;
      old.traverse((o) => { if (o instanceof THREE.Mesh) this.dispose(o); });
      old.removeFromParent();
      this.hi.delete(k);
    }
    return g;
  }
}
