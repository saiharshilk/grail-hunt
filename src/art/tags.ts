import { BRANDS } from '../data/brands';
import { TAG_HEX, type Item } from '../data/item';
import { lum, shade } from './color';
import { F } from './fonts';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
};
const fit = (g: CanvasRenderingContext2D, font: string, s: string, size: number, max: number) => {
  g.font = font.replace('$', String(size));
  const w = g.measureText(s).width;
  if (w > max) g.font = font.replace('$', String((size * max) / w));
};

/** The woven label at the back of the neck. */
export function drawLabel(it: Item, W = 512) {
  const H = W / 2;
  const { label, name } = BRANDS[it.brand];
  const [c, g] = canvas(W, H);
  g.fillStyle = label.bg;
  g.fillRect(0, 0, W, H);
  // weave
  g.globalAlpha = 0.09;
  g.fillStyle = lum(label.bg) > 0.5 ? '#000' : '#fff';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.6);
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = label.fg;
  fit(g, F[label.font], label.text ?? name, H * 0.36, W * 0.84);
  g.fillText(label.text ?? name, W / 2, label.sub ? H * 0.42 : H * 0.5);
  if (label.sub) {
    fit(g, F.sans, label.sub, H * 0.11, W * 0.8);
    g.fillText(label.sub, W / 2, H * 0.72);
  }
  g.strokeStyle = shade(label.bg, lum(label.bg) > 0.5 ? -0.25 : 0.25);
  g.lineWidth = 3;
  g.setLineDash([9, 6]);
  for (const x of [10, W - 10]) {
    g.beginPath();
    g.moveTo(x, 6);
    g.lineTo(x, H - 6);
    g.stroke();
  }
  return c;
}

/** `back` draws the blank reverse of the card. */
export function drawPriceTag(it: Item, p: { now: number; was: number }, back = false) {
  const [c, g] = canvas(256, 512);
  const col = TAG_HEX[it.tag];
  g.beginPath();
  g.moveTo(60, 8);
  g.lineTo(196, 8);
  g.lineTo(248, 70);
  g.lineTo(248, 504);
  g.lineTo(8, 504);
  g.lineTo(8, 70);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)';
  g.lineWidth = 5;
  g.stroke();
  if (!back) {
    g.fillStyle = '#fbf6e8';
    g.fillRect(26, 150, 204, 250);
  }
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(128, 58, 17, 0, 7);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  if (back) return c;
  const dark = it.tag === 'white' || it.tag === 'yellow' ? '#3a2b16' : '#fff';
  g.textAlign = 'center';
  g.fillStyle = dark;
  g.font = F.narrow.replace('$', '40');
  g.fillText('SECOND', 128, 112);
  g.fillText('CHANCES', 128, 144);
  g.fillText(`SIZE ${it.size}`, 128, 456, 210);
  g.fillStyle = '#2a211b';
  const half = p.now < p.was;
  fit(g, F.marker, `$${p.was.toFixed(2)}`, half ? 52 : 74, 190);
  g.fillText(`$${p.was.toFixed(2)}`, 128, half ? 225 : 300);
  if (half) {
    g.strokeStyle = '#c0281c';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(44, 232);
    g.lineTo(212, 190);
    g.stroke();
    g.fillStyle = '#c0281c';
    fit(g, F.marker, `$${p.now.toFixed(2)}`, 74, 190);
    g.fillText(`$${p.now.toFixed(2)}`, 128, 340);
  }
  return c;
}
