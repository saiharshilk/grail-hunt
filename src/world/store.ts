import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { F } from '../art/fonts';
import type { Shop, Theme } from '../data/shops';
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
/** The other stores' floors. One tile is 2.4 m. */
const FLOORS: Record<string, () => THREE.CanvasTexture> = {
  concrete: () => paint(1024, 1024, (g) => {
    g.fillStyle = '#aaa69d';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 90; i++) {
      const x = R.next() * 1024, y = R.next() * 1024, r = R.range(40, 190);
      for (const [ox, oy] of [[0, 0], [1024, 0], [-1024, 0], [0, 1024], [0, -1024]]) {
        const f = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r), c = R.chance(0.5) ? '90,86,78' : '214,210,200';
        f.addColorStop(0, `rgba(${c},.12)`); f.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = f; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    speckle(g, 0, 0, 1024, 1024, 5000, ['rgba(60,58,52,.18)', 'rgba(235,232,224,.2)'], 2);
    g.strokeStyle = 'rgba(60,58,54,.55)'; g.lineWidth = 5; g.strokeRect(0, 0, 1024, 1024);
    g.strokeStyle = 'rgba(70,66,60,.4)'; g.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { let x = R.next() * 1024, y = R.next() * 1024; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += R.gauss() * 40; y += R.range(8, 46); g.lineTo(x, y); } g.stroke(); }
  }),
  planks: () => paint(1024, 1024, (g) => {
    for (let i = 0; i < 12; i++) {
      const h = 1024 / 12;
      let x = -R.next() * 400;
      while (x < 1024) {
        const w = R.range(300, 520), l = R.range(26, 37);
        g.fillStyle = `hsl(${R.range(20, 27)} 42% ${l}%)`;
        g.fillRect(x, i * h, w, h);
        for (let k = 0; k < 12; k++) { g.strokeStyle = `rgba(${R.chance(0.6) ? '40,20,8' : '190,130,80'},${R.range(0.05, 0.2)})`; g.lineWidth = R.range(0.7, 2.6); const y = i * h + R.next() * h; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w / 3, y + R.gauss() * 5, x + w / 1.5, y + R.gauss() * 5, x + w, y); g.stroke(); }
        g.fillStyle = 'rgba(20,10,4,.6)'; g.fillRect(x, i * h, 2.5, h);
        x += w;
      }
      g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(0, i * h, 1024, 2.5);
    }
  }),
  carpet: () => paint(1024, 1024, (g) => {
    g.fillStyle = '#5f7059';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { g.fillStyle = 'rgba(30,44,30,.12)'; g.fillRect(i * 128, j * 128, 128, 128); }
    speckle(g, 0, 0, 1024, 1024, 26000, ['rgba(30,42,28,.28)', 'rgba(170,186,150,.2)', 'rgba(190,160,90,.16)'], 2);
    for (let i = 0; i < 7; i++) { const x = R.range(120, 900), y = R.range(120, 900), r = R.range(30, 90), f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(50,40,26,.2)'); f.addColorStop(1, 'rgba(50,40,26,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  }),
  ply: () => paint(1024, 1024, (g) => {
    for (const [x, y, w, h] of [[0, 0, 1024, 512], [0, 512, 512, 512], [512, 512, 512, 512]] as const) {
      g.fillStyle = R.pick(['#cfae7a', '#c9a673', '#d4b482']);
      g.fillRect(x, y, w, h);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(${R.chance(0.6) ? '140,98,52' : '236,208,160'},${R.range(0.08, 0.26)})`; g.lineWidth = R.range(1, 5); const q = y + R.next() * h, b = R.gauss() * 50; g.beginPath(); g.moveTo(x, q); g.bezierCurveTo(x + w * 0.3, q + b, x + w * 0.6, q - b, x + w, q + b * 0.4); g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(80,52,24,.6)'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
      g.fillStyle = 'rgba(70,64,58,.7)'; for (let k = 0; k < 6; k++) for (const e of [16, h - 16]) { g.beginPath(); g.arc(x + 20 + (k * (w - 40)) / 5, y + e, 4, 0, 7); g.fill(); }
    }
  }),
  slate: () => paint(1024, 1024, (g) => {
    g.fillStyle = '#47474a';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
      const x = i * 256 + (j % 2) * 128;
      for (const o of [0, -1024]) { g.fillStyle = `hsl(${R.range(200, 230)} 4% ${32 + ((i * 7 + j * 5) % 9)}%)`; g.fillRect(x + o + 3, j * 128 + 3, 250, 122); }
    }
    speckle(g, 0, 0, 1024, 1024, 7000, ['rgba(20,20,24,.2)', 'rgba(210,210,220,.1)'], 3);
  }),
  terrazzo: () => paint(1024, 1024, (g) => {
    g.fillStyle = '#d6d6d4';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) {
      const x = R.next() * 1024, y = R.next() * 1024, r = R.range(2, 9), a = R.next() * 6;
      g.fillStyle = R.pick(['#a9acad', '#8a8d90', '#efefed', '#c4bfb4', '#55585c', '#d8a08a']);
      g.beginPath(); for (let k = 0; k < 5; k++) { const t = a + (k / 5) * 6.283, q = r * R.range(0.6, 1.1); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, y + Math.sin(t) * q); } g.fill();
    }
    g.strokeStyle = 'rgba(120,122,124,.8)'; g.lineWidth = 3; g.strokeRect(0, 0, 1024, 1024); g.beginPath(); g.moveTo(512, 0); g.lineTo(512, 1024); g.moveTo(0, 512); g.lineTo(1024, 512); g.stroke();
  }),
  herring: () => paint(1024, 1024, (g) => {
    g.fillStyle = '#a9824f';
    g.fillRect(0, 0, 1024, 1024);
    const w = 64, l = 256;
    for (let j = -6; j < 22; j++) for (let i = -6; i < 10; i++) for (const k of [0, 1]) {
      g.save();
      g.translate(i * 256 + (j % 4) * 64, j * 64);
      if (k) { g.translate(l, 0); g.rotate(Math.PI / 2); g.translate(0, 0); }
      g.fillStyle = `hsl(${32 + ((i * 7 + j * 3 + 90) % 4)} 38% ${46 + ((i * 5 + j * 11 + 200) % 9) * 1.3}%)`;
      g.fillRect(0, 0, l, w);
      g.fillStyle = 'rgba(70,42,16,.12)'; for (let q = 1; q < 5; q++) g.fillRect(6, q * 13 + ((i + j) % 3) * 2, l - 12, 1.6);
      g.strokeStyle = 'rgba(66,40,16,.55)'; g.lineWidth = 2; g.strokeRect(0, 0, l, w);
      g.restore();
    }
  }),
};
/** Walls: upper colour, lower colour and the two stripes between them. */
function plainWall([up, low, s1, s2]: string[], h: number, luxe: boolean) {
  return paint(512, 1024, (g) => {
    const y = (m: number) => 1024 * (1 - m / h);
    g.fillStyle = up;
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = low;
    g.fillRect(0, y(1.05), 512, 1024);
    if (luxe) {
      // panelling with a thin gold line
      g.strokeStyle = 'rgba(120,96,56,.35)'; g.lineWidth = 3;
      g.strokeRect(36, y(2.9), 440, y(1.25) - y(2.9)); g.strokeRect(36, y(0.93), 440, y(0.2) - y(0.93));
      g.fillStyle = s1; g.fillRect(0, y(1.08), 512, 7);
    } else if (s1 !== up) { g.fillStyle = s1; g.fillRect(0, y(1.17), 512, y(1.05) - y(1.17)); g.fillStyle = s2; g.fillRect(0, y(1.2), 512, y(1.17) - y(1.2)); }
    speckle(g, 0, 0, 512, 1024, 2600, ['rgba(255,255,255,.06)', 'rgba(0,0,0,.035)'], 3);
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
function woodTexture(base = '#b5814f') {
  return paint(512, 512, (g) => {
    g.fillStyle = base;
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
function drawSigns(g: CanvasRenderingContext2D, sale: TagColor, SIGNS: string[], theme?: Theme) {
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
      } else if (k === 5) {
        bg('#f0b52a');
        text('NO RETURNS', 'heavy', 74, '#26282c', cx, cy - 58);
        text('NO REFUNDS', 'heavy', 74, '#26282c', cx, cy + 14);
        text('no idea what is in there either', 'narrow', 34, '#26282c', cx, cy + 82);
      } else if (k === 6) {
        bg('#1d1d20');
        g.strokeStyle = '#e3c27a'; g.lineWidth = 3; g.strokeRect(x0 + 20, y0 + 20, 472, 216);
        text('Loved once,', 'didone', 58, '#e3c27a', cx, cy - 32);
        text('worth it twice.', 'didone', 58, '#e3c27a', cx, cy + 36);
      } else if (k === 7) {
        bg('#1b1430');
        for (let r = 0; r < 26; r++) { g.fillStyle = `hsl(${270 + r * 4} 70% ${40 + r}%)`; g.beginPath(); g.moveTo(cx - 90 + r * 7, y0 + 60); g.lineTo(cx - 84 + r * 7, y0 + 60); g.lineTo(cx - 4 + (r - 13) * 1.2, cy + 60); g.fill(); }
        text('WORLD TOUR', 'cond', 40, '#ffd24a', cx, y0 + 34, 180);
        text('1994', 'cond', 70, '#ffd24a', cx, y0 + 214, 180);
      } else if (k === 9) {
        bg('#ece2c8');
        text('BAKE SALE', 'serif', 72, '#8a3a2e', cx, cy - 62);
        text('after the ten o’clock service', 'script', 38, '#3c5a48', cx, cy + 6);
        text('PLEASE LABEL YOUR DISHES', 'narrow', 34, '#6d4f30', cx, cy + 74);
      } else if (k === 10) {
        // a bit of stained glass
        bg('#2a2320');
        const C = ['#b5303a', '#2f6fb8', '#e0a93a', '#3f8a5a', '#7a4fa0', '#8fc1d4'];
        for (let r = 0; r < 12; r++) for (let q = 0; q < 3; q++) { g.fillStyle = C[(r * 5 + q * 2) % 6]; g.beginPath(); g.arc(cx, cy, 104 - q * 32, (r / 12) * 6.283 + 0.03, ((r + 1) / 12) * 6.283 - 0.03); g.arc(cx, cy, 78 - q * 32 + (q === 2 ? 0 : 0), ((r + 1) / 12) * 6.283 - 0.05, (r / 12) * 6.283 + 0.05, true); g.fill(); }
      } else if (k === 11) {
        bg('#2c3f32');
        g.fillStyle = '#f2b04a'; g.beginPath(); g.arc(cx + 120, cy - 40, 34, 0, 7); g.fill();
        g.fillStyle = '#8fa894'; g.beginPath(); g.moveTo(x0, y0 + 256); g.lineTo(cx - 110, cy - 50); g.lineTo(cx - 20, cy + 50); g.lineTo(cx + 60, cy - 24); g.lineTo(x0 + 512, y0 + 256); g.fill();
        g.fillStyle = '#f4f4ee'; g.beginPath(); g.moveTo(cx - 110, cy - 50); g.lineTo(cx - 146, cy - 6); g.lineTo(cx - 112, cy - 16); g.lineTo(cx - 76, cy); g.fill();
        text('LEAVE NO TRACE. TAKE NO POLYESTER.', 'narrow', 34, '#fff4dc', cx, y0 + 228);
      } else if (k === 12) {
        bg('#efe8da');
        g.fillStyle = '#b5202c'; g.beginPath(); g.arc(cx, cy - 24, 62, 0, 7); g.fill();
        g.strokeStyle = '#1d2436'; g.lineWidth = 6;
        for (let r = 0; r < 4; r++) { g.beginPath(); for (let q = -4; q < 5; q++) { g.moveTo(cx + q * 44 + 22, cy + 50 + r * 15); g.arc(cx + q * 44, cy + 50 + r * 15, 22, 0, Math.PI, true); } g.stroke(); }
      } else if (k === 13) {
        bg('#1d2436');
        text('KOENJI', 'heavy', 46, '#efe8da', cx, cy - 66, 180);
        text('古着', 'heavy', 96, '#b5202c', cx, cy + 6, 180);
        text('1977', 'cond', 46, '#efe8da', cx, cy + 84, 180);
      } else if (k === 8) {
        bg('#d8301f');
        text('DEADSTOCK', 'futuraIt', 84, '#ffffff', cx, cy - 34);
        text('OR DEAD WRONG', 'futuraIt', 54, '#17181a', cx, cy + 44);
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
      bg(theme?.nameBg ?? '#efe3c6');
      text(theme?.name ?? 'SECOND CHANCES', (theme?.font ?? 'western') as keyof typeof F, theme ? 62 : 58, theme?.nameInk ?? '#7c2f24', cx, cy - 6, 490);
      text(theme?.tag ?? 'thrift store · est. 1978', 'script', 30, theme?.nameInk ?? '#5b7f78', cx, cy + 36);
    } else if (['DESIGNER CASE', 'THE VAULT', 'HOLY GRAILS', 'DEADSTOCK', 'HIGH CAMP', 'THE ARCHIVE', 'THE GRAILS'].includes(s)) {
      bg('#1d1d20');
      text(s, 'didone', 60, '#e3c27a', cx, cy);
    } else if (s === 'EXIT') {
      bg('#f6edd6');
      text('EXIT', 'cond', 92, '#b5301f', cx, cy + 4);
    } else if (s.startsWith('TIPS')) {
      bg('#fff8e6');
      text(s, 'marker', 110, '#3a2b16', cx, cy);
    } else {
      const teal = ['SHOES', 'SNEAKERS', 'HATS', 'BAGS', 'ACCESSORIES', 'HOUSEWARES', 'BOOKS & MEDIA', 'FITTING ROOMS', 'KICKS', 'BELTS & BITS', 'HANDBAGS', 'SHOULDER BAGS', 'SILK & JEWELRY', 'FRESH IN', 'USED PAIRS', 'JEWELRY & SCARVES', 'PURSES', 'BOOTS & TRAIL', 'PACKS', 'CAPS & BEANIES', 'KUTSU', 'CAPS', 'KOMONO', 'MORE SHOES', 'LITTLE THINGS'].includes(s);
      bg(theme ? (teal ? theme.sign2 : theme.sign) : teal ? '#2f4d59' : '#7c2f24');
      text(s, theme?.font === 'didone' ? 'didone' : 'narrow', theme?.font === 'didone' ? 58 : 80, theme?.ink ?? '#f8ecd0', cx, cy + 4, 480);
    }
    g.restore();
  });
}

export class Store {
  readonly group = new THREE.Group();
  private signs!: THREE.CanvasTexture;
  env!: THREE.Texture;
  private junk: { dispose(): void }[] = [];
  constructor(readonly shop: Shop) {}
  /** Off to another store: give the memory back. */
  dispose(scene: THREE.Scene) {
    scene.remove(this.group);
    this.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    for (const j of this.junk) j.dispose();
  }

  async load(base: string, renderer: THREE.WebGLRenderer, scene: THREE.Scene, sale: TagColor, tick: () => void) {
    const [glb, lm] = await Promise.all([
      new GLTFLoader().loadAsync(`${base}models/store${this.shop.files}.glb`).then((g) => (tick(), g)),
      new THREE.TextureLoader().loadAsync(`${base}models/lightmap${this.shop.files}.jpg`).then((t) => (tick(), t)),
    ]);
    lm.flipY = false;
    lm.colorSpace = THREE.SRGBColorSpace;
    lm.channel = 1;
    lm.anisotropy = 4;
    const theme = this.shop.layout.theme, H = this.shop.layout.room.h;
    this.signs = paint(2048, 2048, (g) => drawSigns(g, sale, this.shop.signs, theme), false);
    this.signs.flipY = false;
    const lit = { lightMap: lm, lightMapIntensity: 4 * Math.PI * 1.12 * (theme?.gain ?? 1) };
    const tex = (t: THREE.Texture, sx: number, sy = sx) => (t.repeat.set(sx, sy), t);
    // glTF flips v, so world-space UVs come back as 1 - y
    const wall = theme ? plainWall(theme.wall, H, theme.font === 'didone') : wallTexture();
    wall.flipY = false;
    wall.repeat.set(1 / 1.7, 1 / H);
    wall.offset.y = 1 - 1 / H;
    const floor = new THREE.MeshStandardMaterial({ map: tex(theme ? FLOORS[theme.floor]() : floorTexture(), 1 / 2.4), roughness: 0.32, ...lit, envMapIntensity: 0.5 });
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
      ceiling: new THREE.MeshBasicMaterial({ ...(theme && theme.ceiling !== 'tiles' ? { color: theme.ceiling === 'open' ? '#b9bcbd' : '#f6f1e8' } : { map: tex(ceilingTexture(), 1 / 1.2) }), ...lit }),
      wood: new THREE.MeshBasicMaterial({ map: tex(woodTexture(theme?.wood), 1 / 0.9), ...lit }),
      chrome: new THREE.MeshStandardMaterial({ color: '#d5d8dc', metalness: 1, roughness: 0.22, envMapIntensity: 1.25 }),
      sign: new THREE.MeshBasicMaterial({ map: this.signs, ...lit }),
      light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 2.1) }),
      sky: new THREE.MeshBasicMaterial({ map: streetTexture(), color: new THREE.Color(1.5, 1.45, 1.35) }),
      glass: new THREE.MeshStandardMaterial({ color: '#dfeef2', transparent: true, opacity: 0.13, roughness: 0.02, depthWrite: false }),
    };
    for (const m of Object.values(M)) { this.junk.push(m); const t = (m as THREE.MeshBasicMaterial).map; if (t) this.junk.push(t); }
    this.junk.push(lm);
    if (theme?.tint) for (const k of ['vc', 'floor', 'wall', 'ceiling', 'wood']) (M[k] as THREE.MeshBasicMaterial).color.multiply(new THREE.Color(...(theme.tint as [number, number, number])));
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
    const baked = pm.fromCubemap(rt.texture);
    this.env = baked.texture;
    this.junk.push(baked);
    rt.dispose();
    pm.dispose();
    scene.environment = this.env;
  }

  setSale(c: TagColor) {
    drawSigns((this.signs.image as HTMLCanvasElement).getContext('2d')!, c, this.shop.signs, this.shop.layout.theme);
    this.signs.needsUpdate = true;
  }
}
