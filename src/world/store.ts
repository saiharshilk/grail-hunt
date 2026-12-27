import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { F } from '../art/fonts';
import SIGNS from '../data/signs.json';
import { TAG_HEX, type TagColor } from '../data/item';
import { Rng } from '../sim/rng';

const paint = (w: number, h: number, fn: (g: CanvasRenderingContext2D) => void, repeat = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const R = new Rng(11);
const speckle = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, cols: string[], s = 2) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = R.pick(cols);
    g.fillRect(x + R.next() * w, y + R.next() * h, 1 + R.next() * s, 1 + R.next() * s);
  }
};

function floorTexture() {
  return paint(1024, 1024, (g) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const a = (i + j) % 2 === 0;
      g.fillStyle = a ? '#ddd0b4' : '#8fa79a';
      g.fillRect(i * 128, j * 128, 128, 128);
      g.fillStyle = `rgba(${R.chance(0.5) ? '60,40,20' : '255,250,235'},${R.range(0.01, 0.07)})`;
      g.fillRect(i * 128, j * 128, 128, 128);
      speckle(g, i * 128, j * 128, 126, 126, 90, a ? ['#c6b48f', '#efe6d0', '#b7a27c'] : ['#7b9487', '#a9bdb0', '#6f877b'], 3);
      g.strokeStyle = 'rgba(70,55,35,.28)';
      g.lineWidth = 1.6;
      g.strokeRect(i * 128, j * 128, 128, 128);
    }
    // years of shopping carts
    g.lineCap = 'round';
    for (let i = 0; i < 30; i++) {
      const x = R.next() * 1024, y = R.next() * 1024;
      g.strokeStyle = `rgba(60,45,30,${R.range(0.04, 0.12)})`;
      g.lineWidth = R.range(1, 4);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + R.gauss() * 60, y + R.gauss() * 60, x + R.gauss() * 120, y + R.gauss() * 120);
      g.stroke();
    }
  });
}
function wallTexture() {
  return paint(512, 1024, (g) => {
    const y = (m: number) => 1024 * (1 - m / 3.4);
    g.fillStyle = '#efe3c6';
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = '#5b7f78';
    g.fillRect(0, y(1.16), 512, 1024);
    g.fillStyle = '#d99f3a';
    g.fillRect(0, y(1.27), 512, y(1.2) - y(1.27));
    g.fillStyle = '#b5553a';
    g.fillRect(0, y(1.36), 512, y(1.29) - y(1.36));
    speckle(g, 0, 0, 512, 1024, 2600, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.035)'], 3);
  });
}
function woodTexture() {
  return paint(512, 512, (g) => {
    g.fillStyle = '#b5814f';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 170; i++) {
      const y = R.next() * 512;
      g.strokeStyle = `rgba(${R.chance(0.6) ? '96,58,28' : '224,176,120'},${R.range(0.06, 0.28)})`;
      g.lineWidth = R.range(0.6, 3.4);
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + R.gauss() * 7, 340, y + R.gauss() * 7, 512, y);
      g.stroke();
    }
  });
}
function ceilingTexture() {
  return paint(512, 512, (g) => {
    g.fillStyle = '#ece8dc';
    g.fillRect(0, 0, 512, 512);
    speckle(g, 0, 0, 512, 512, 1500, ['#d8d2c2', '#c9c2b0', '#f6f3ea'], 3);
    g.strokeStyle = '#b9b3a4';
    g.lineWidth = 7;
    for (const k of [0, 256, 512]) {
      g.beginPath();
      g.moveTo(k, 0);
      g.lineTo(k, 512);
      g.moveTo(0, k);
      g.lineTo(512, k);
      g.stroke();
    }
  });
}
function streetTexture() {
  return paint(2048, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#8fc3ea');
    s.addColorStop(0.55, '#f3e2c3');
    s.addColorStop(0.56, '#8d8a86');
    s.addColorStop(1, '#6f6c69');
    g.fillStyle = s;
    g.fillRect(0, 0, 2048, 512);
    let x = 0;
    const cols = ['#b5654a', '#d9b98a', '#7f93a0', '#c98a5c', '#9aa58a', '#e0cfae'];
    while (x < 2048) {
      const w = R.range(150, 300), h = R.range(130, 240);
      g.fillStyle = R.pick(cols);
      g.fillRect(x, 330 - h, w, h);
      g.fillStyle = 'rgba(40,50,60,.55)';
      for (let i = 20; i < w - 30; i += 48) for (let j = 24; j < h - 90; j += 52) g.fillRect(x + i, 330 - h + j, 26, 32);
      g.fillStyle = R.pick(['#7c2f24', '#2f4d59', '#d99f3a', '#3c6b64']);
      g.fillRect(x + 8, 262, w - 16, 18);
      g.fillStyle = 'rgba(30,38,44,.7)';
      g.fillRect(x + 16, 282, w - 32, 46);
      x += w + 2;
    }
    g.fillStyle = '#c9c3b8';
    g.fillRect(0, 328, 2048, 20);
    for (const [cx, c] of [[300, '#b5303a'], [900, '#e8e4da'], [1500, '#2f5c88']] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(cx, 362, 210, 46, 14);
      g.roundRect(cx + 40, 330, 126, 44, 18);
      g.fill();
      g.fillStyle = '#26303a';
      g.beginPath();
      g.roundRect(cx + 50, 337, 106, 27, 9);
      g.fill();
      g.fillStyle = '#17181a';
      for (const k of [44, 168]) { g.beginPath(); g.arc(cx + k, 408, 19, 0, 7); g.fill(); }
    }
    g.fillStyle = 'rgba(255,245,225,.18)';
    g.fillRect(0, 0, 2048, 512);
  }, false);
}

/** 4x8 cells of 512x256. Wide signs only show the middle band of their cell. */
function drawSigns(g: CanvasRenderingContext2D, sale: TagColor) {
  const text = (s: string, font: keyof typeof F, size: number, col: string, x: number, y: number, max = 470) => {
    g.font = F[font].replace('$', String(size));
    const w = g.measureText(s).width;
    if (w > max) g.font = F[font].replace('$', String((size * max) / w));
    g.fillStyle = col;
    g.fillText(s, x, y);
  };
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  SIGNS.forEach((s, i) => {
    const x0 = (i % 4) * 512, y0 = Math.floor(i / 4) * 256, cx = x0 + 256, cy = y0 + 128;
    g.save();
    g.beginPath();
    g.rect(x0, y0, 512, 256);
    g.clip();
    const bg = (c: string) => { g.fillStyle = c; g.fillRect(x0, y0, 512, 256); };
    if (s === 'POSTER1' || s === 'POSTER4') {
      bg('#f6edd6');
      g.fillStyle = TAG_HEX[sale];
      g.fillRect(x0, y0, 512, 92);
      text("TODAY'S TAG SALE", 'narrow', 50, sale === 'white' || sale === 'yellow' ? '#3a2b16' : '#fff', cx, y0 + 50);
      text(`${sale.toUpperCase()} TAGS`, 'heavy', 62, '#2a211b', cx, y0 + 138);
      text('50% OFF', 'heavy', 62, '#b5301f', cx, y0 + 208);
    } else if (s.startsWith('POSTER')) {
      const k = +s.slice(6);
      if (k === 0) {
        bg('#e0a13a');
        for (let r = 9; r > 0; r--) { g.fillStyle = r % 2 ? '#b5452f' : '#f2dcae'; g.beginPath(); g.arc(cx, cy + 40, r * 14, 0, 7); g.fill(); }
        text('LOVE', 'bubbly', 54, '#5a2418', cx, y0 + 40, 180);
      } else if (k === 2) {
        bg('#2f4d59');
        g.fillStyle = '#e0a13a';
        g.beginPath(); g.arc(cx, cy - 10, 58, 0, 7); g.fill();
        g.fillStyle = '#b5452f';
        g.beginPath(); g.moveTo(cx - 95, cy + 90); g.lineTo(cx - 20, cy - 25); g.lineTo(cx + 40, cy + 90); g.fill();
        g.fillStyle = '#7c2f24';
        g.beginPath(); g.moveTo(cx - 30, cy + 90); g.lineTo(cx + 45, cy); g.lineTo(cx + 100, cy + 90); g.fill();
        text('GET OUTSIDE', 'narrow', 30, '#f2dcae', cx, y0 + 232, 170);
      } else {
        bg('#b5452f');
        for (let r = 0; r < 12; r++) { g.fillStyle = r % 2 ? '#e8c48a' : '#d97a3a'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 190, (r / 12) * 6.283, ((r + 1) / 12) * 6.283); g.fill(); }
        g.fillStyle = '#1f1a18';
        g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill();
        g.fillStyle = '#e8c48a';
        g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
        text('SIDE B', 'cond', 34, '#1f1a18', cx, y0 + 30, 170);
      }
    } else if (s.includes('BIN')) {
      bg('#f0c23a');
      g.strokeStyle = '#7c2f24';
      g.lineWidth = 12;
      g.strokeRect(x0 + 12, y0 + 12, 488, 232);
      text(s.split(' ')[0], 'cond', 150, '#7c2f24', cx - 85, cy + 6);
      text('BIN', 'cond', 92, '#7c2f24', cx + 125, cy + 8);
    } else if (s === 'ALL SALES FINAL') {
      bg('#efe3c6');
      text('SECOND CHANCES', 'western', 58, '#7c2f24', cx, cy - 6, 490);
      text('thrift store · est. 1978', 'script', 30, '#5b7f78', cx, cy + 36);
    } else if (s === 'DESIGNER CASE') {
      bg('#1d1d20');
      text(s, 'didone', 60, '#e3c27a', cx, cy);
    } else if (s === 'EXIT') {
      bg('#f6edd6');
      text('EXIT', 'cond', 92, '#b5301f', cx, cy + 4);
    } else if (s.startsWith('TIPS')) {
      bg('#fff8e6');
      text(s, 'marker', 110, '#3a2b16', cx, cy);
    } else {
      const teal = ['SHOES', 'SNEAKERS', 'HATS', 'BAGS', 'ACCESSORIES', 'HOUSEWARES', 'BOOKS & MEDIA', 'FITTING ROOMS'].includes(s);
      bg(teal ? '#2f4d59' : '#7c2f24');
      text(s, 'narrow', 80, '#f8ecd0', cx, cy + 4, 480);
    }
    g.restore();
  });
}

export class Store {
  readonly group = new THREE.Group();
  private signs!: THREE.CanvasTexture;
  env!: THREE.Texture;

  async load(base: string, renderer: THREE.WebGLRenderer, scene: THREE.Scene, sale: TagColor, tick: () => void) {
    const [glb, lm] = await Promise.all([
      new GLTFLoader().loadAsync(`${base}models/store.glb`).then((g) => (tick(), g)),
      new THREE.TextureLoader().loadAsync(`${base}models/lightmap.jpg`).then((t) => (tick(), t)),
    ]);
    lm.flipY = false;
    lm.colorSpace = THREE.SRGBColorSpace;
    lm.channel = 1;
    lm.anisotropy = 4;
    this.signs = paint(2048, 2048, (g) => drawSigns(g, sale), false);
    this.signs.flipY = false;
    const lit = { lightMap: lm, lightMapIntensity: 4 * Math.PI * 1.12 };
    const tex = (t: THREE.Texture, sx: number, sy = sx) => (t.repeat.set(sx, sy), t);
    // glTF flips v, so world-space UVs come back as 1 - y
    const wall = wallTexture();
    wall.flipY = false;
    wall.repeat.set(1 / 1.7, 1 / 3.4);
    wall.offset.y = 1 - 1 / 3.4;
    const floor = new THREE.MeshStandardMaterial({ map: tex(floorTexture(), 1 / 2.4), roughness: 0.32, ...lit, envMapIntensity: 0.5 });
    // the floor is lit by the bake alone; it only borrows reflections from the environment
    floor.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('NUM_DIR_LIGHTS > 0', '0 > 1'))
        .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''));
    };
    const M: Record<string, THREE.Material> = {
      vc: new THREE.MeshBasicMaterial({ vertexColors: true, ...lit }),
      floor,
      wall: new THREE.MeshBasicMaterial({ map: wall, ...lit }),
      ceiling: new THREE.MeshBasicMaterial({ map: tex(ceilingTexture(), 1 / 1.2), ...lit }),
      wood: new THREE.MeshBasicMaterial({ map: tex(woodTexture(), 1 / 0.9), ...lit }),
      chrome: new THREE.MeshStandardMaterial({ color: '#d5d8dc', metalness: 1, roughness: 0.22, envMapIntensity: 1.25 }),
      sign: new THREE.MeshBasicMaterial({ map: this.signs, ...lit }),
      light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2.1) }),
      sky: new THREE.MeshBasicMaterial({ map: streetTexture(), color: new THREE.Color(1.5, 1.45, 1.35) }),
      glass: new THREE.MeshStandardMaterial({ color: '#dfeef2', transparent: true, opacity: 0.13, roughness: 0.02, depthWrite: false }),
    };
    glb.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const name = (o.material as THREE.Material).name;
      if (name === 'chrome' || name === 'floor') for (const k of ['color']) o.geometry.deleteAttribute(k);
      o.material = M[name] ?? M.vc;
      if (name === 'sky') (M.sky as THREE.MeshBasicMaterial).map!.flipY = false;
      if (name === 'glass') o.renderOrder = 5;
      o.matrixAutoUpdate = false;
    });
    this.group.add(glb.scene);
    scene.add(this.group);

    // what the shop looks like from the middle of the room lights everything that moves
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cube = new THREE.CubeCamera(0.1, 60, rt);
    cube.position.set(0.6, 1.9, 1.2);
    scene.add(cube);
    const tone = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    cube.update(renderer, scene);
    renderer.toneMapping = tone;
    scene.remove(cube);
    const pm = new THREE.PMREMGenerator(renderer);
    this.env = pm.fromCubemap(rt.texture).texture;
    rt.dispose();
    pm.dispose();
    scene.environment = this.env;
  }

  setSale(c: TagColor) {
    drawSigns((this.signs.image as HTMLCanvasElement).getContext('2d')!, c);
    this.signs.needsUpdate = true;
  }
}
