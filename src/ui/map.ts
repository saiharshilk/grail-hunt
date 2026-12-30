/** The town map, the plan of the store you are in, and the little radar in the corner. */
import { CATALOG } from '../data/catalog';
import { RARITY, rarityOf, type Rarity } from '../data/item';
import { HOME, SHOP, SHOPS, type Layout, type Shop } from '../data/shops';
import { GOALS } from '../sim/home';
import { comps } from '../sim/market';
import { perDay } from '../sim/stock';
import type { Game, Save } from '../sim/state';

const TINT: Record<string, string> = {
  jackets: '#c8603a', hoodies: '#d9903a', tees: '#e0b53f', sweats: '#c9a45a', shirts: '#8fae5a', shirts2: '#6fa86a', denim: '#5b8fc4', womens: '#d982a8', pants: '#7f93a8', shorts: '#5fb0a8',
  shoes: '#b58ad9', hats: '#8f7fd0', bags: '#a8744a', accessories: '#cfa0d0', bin: '#2f6fe0', case: '#f3c552', counter: '#3c6b64',
};
interface Spot { id: string; x: number; z: number; w: number; d: number; sign: string; kind: string }
const spots = (l: Layout): Spot[] => [
  ...l.racks.map((r) => ({ id: r.id, x: r.x, z: r.z, w: r.len, d: 0.62, sign: r.sign, kind: r.section })),
  ...l.bins.map((b) => ({ id: b.id, x: b.x, z: b.z, w: b.w, d: b.d, sign: b.sign, kind: 'bin' })),
  ...l.shelves.map((s) => (Math.abs(s.rot) === 90 ? { id: s.id, x: s.x, z: s.z, w: s.d, d: s.w, sign: s.sign, kind: s.kind } : { id: s.id, x: s.x, z: s.z, w: s.w, d: s.d, sign: s.sign, kind: s.kind })),
  ...(l.case ? [{ id: l.case.id, x: l.case.x, z: l.case.z, w: l.case.d, d: l.case.w, sign: l.case.sign, kind: 'case' }] : []),
];

/** Corner radar: north is the back wall, the arrow is you. */
export class MiniMap {
  readonly el = document.createElement('button');
  private cv = document.createElement('canvas');
  private name = document.createElement('span');
  private base = document.createElement('canvas');
  private layout!: Layout;
  private spots: Spot[] = [];
  private k = 1;
  constructor() {
    this.el.id = 'mini';
    this.el.dataset.act = 'map';
    this.el.hidden = true;
    this.el.setAttribute('aria-label', 'Open the map');
    this.el.append(this.cv, this.name);
  }
  set(shop: Shop) {
    this.layout = shop.layout;
    this.spots = spots(shop.layout);
    const { w, d } = shop.layout.room, W = 360;
    this.k = W / w;
    for (const c of [this.cv, this.base]) { c.width = W; c.height = Math.round(d * this.k); }
    const g = this.base.getContext('2d')!, k = this.k, X = (x: number) => (x + w / 2) * k, Y = (z: number) => (z + d / 2) * k;
    g.fillStyle = 'rgba(28,21,17,.82)';
    g.fillRect(0, 0, W, d * k);
    const box = (x: number, z: number, bw: number, bd: number, col: string) => { g.fillStyle = col; g.beginPath(); g.roundRect(X(x - bw / 2), Y(z - bd / 2), bw * k, bd * k, 4); g.fill(); };
    for (const s of this.spots) box(s.x, s.z, Math.max(s.w, 0.7), Math.max(s.d, 0.7), TINT[s.kind]);
    const c = shop.layout.counter;
    box(c.x, c.z, c.w, c.d, TINT.counter);
    g.fillStyle = '#7ed08a';
    g.fillRect(X(shop.layout.door.x - shop.layout.door.w / 2), d * k - 8, shop.layout.door.w * k, 8);
  }
  draw(p: { x: number; z: number }, yaw: number, people: { x: number; z: number }[]) {
    if (this.el.hidden || !this.layout) return;
    const g = this.cv.getContext('2d')!, { w, d } = this.layout.room, k = this.k;
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.drawImage(this.base, 0, 0);
    g.fillStyle = 'rgba(246,237,214,.55)';
    for (const o of people) { g.beginPath(); g.arc((o.x + w / 2) * k, (o.z + d / 2) * k, 5, 0, 7); g.fill(); }
    g.save();
    g.translate((p.x + w / 2) * k, (p.z + d / 2) * k);
    g.rotate(-yaw);
    const f = g.createLinearGradient(0, 0, 0, -70);
    f.addColorStop(0, 'rgba(255,236,170,.5)'); f.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = f;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-44, -72); g.lineTo(44, -72); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = '#2a211b'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.fill();
    g.restore();
    let best = '', bd = 1.7;
    for (const s of this.spots) {
      const dx = Math.max(0, Math.abs(p.x - s.x) - s.w / 2), dz = Math.max(0, Math.abs(p.z - s.z) - s.d / 2), q = Math.hypot(dx, dz);
      if (q < bd) { bd = q; best = s.sign; }
    }
    if (this.name.textContent !== best) this.name.textContent = best;
  }
}

/** Labelled floor plan. */
export function storePlan(shop: Shop, game: Game, you: { x: number; z: number; yaw: number }) {
  const { w, d } = shop.layout.room, l = shop.layout;
  const left = (id: string) => game.shelf(id).filter(Boolean).length;
  const label = (q: Spot) => {
    const tall = q.d > q.w * 1.6, room = (tall ? q.d : q.w) + 0.9, size = Math.min(0.34, room / (q.sign.length * 0.56));
    return `<g transform="translate(${q.x} ${q.z})${tall ? ' rotate(-90)' : ''}"><text y="${tall ? (q.x < 0 ? 0.62 : -0.42) : q.z < -d / 2 + 1 ? q.d / 2 + 0.4 : -q.d / 2 - 0.16}" font-size="${size.toFixed(2)}">${q.sign.replace(/&/g, '&amp;')}</text><text y="0.12" font-size=".32" class="n">${left(q.id)}</text></g>`;
  };
  return `<div class="plan"><svg viewBox="${-w / 2 - 0.4} ${-d / 2 - 0.4} ${w + 0.8} ${d + 0.8}" role="img" aria-label="Plan of ${shop.name}">
    <rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx=".15" fill="#fffaf0" stroke="#3a2d23" stroke-width=".14"/>
    <rect x="${l.door.x - l.door.w / 2}" y="${d / 2 - 0.12}" width="${l.door.w}" height=".24" fill="#3b7a49"/><text x="${l.door.x}" y="${d / 2 - 0.35}" font-size=".34">DOOR</text>
    <rect x="${l.counter.x - l.counter.w / 2}" y="${l.counter.z - l.counter.d / 2}" width="${l.counter.w}" height="${l.counter.d}" rx=".1" fill="${TINT.counter}"/><text x="${l.counter.x}" y="${l.counter.z - 0.6}" font-size=".34">${l.home ? 'DESK' : 'CHECKOUT'}</text>
    ${spots(l).map((q) => `<rect x="${q.x - q.w / 2}" y="${q.z - q.d / 2}" width="${q.w}" height="${q.d}" rx=".1" fill="${TINT[q.kind]}"/>${label(q)}`).join('')}
    <g transform="translate(${you.x} ${you.z}) rotate(${(-you.yaw * 180) / Math.PI})"><path d="M0-.5L.36.4 0 .2-.36.4Z" fill="#b5301f" stroke="#fff" stroke-width=".07"/></g></svg></div>
    <p class="key">The red arrow is you. ${l.home ? 'Numbers are how many pieces hang on each rail.' : 'Numbers are how many pieces are left on each rack.'}</p>`;
}

const ORDER: Rarity[] = ['grail', 'legendary', 'epic', 'rare', 'common'];
const totals = new Map<string, Record<Rarity, number>>();
export function mix(shop: string) {
  let t = totals.get(shop);
  if (!t) {
    t = { grail: 0, legendary: 0, epic: 0, rare: 0, common: 0 };
    for (const d of CATALOG) t[rarityOf(d)] += perDay(d, shop);
    totals.set(shop, t);
  }
  return t;
}
export const often = (n: number) => (n >= 10 ? `about ${Math.round(n)} a day` : n >= 0.75 ? `about ${+n.toFixed(1)} a day` : n > 0 ? `about 1 day in ${Math.round(1 / n).toLocaleString('en-US')}` : 'never');
/** The store where a piece turns up most. */
export function bestShop(id: string) {
  const d = CATALOG.find((x) => x.id === id)!;
  return SHOPS.map((s) => ({ s, n: perDay(d, s.id) })).sort((a, b) => b.n - a.n)[0];
}

const HOUSE: Record<string, string> = {
  second: '<path d="M-7 5V-4H7V5Z" fill="#efe3c6"/><path d="M-8-4H8L6.6-7H-6.6Z" fill="#7c2f24"/><path d="M-7-4h2v1.6h-2zM-3-4h2v1.6h-2zM1-4h2v1.6H1zM5-4h2v1.6H5z" fill="#d99f3a"/><path d="M-5-1h4v4h-4zM1-1h4V5H1z" fill="#5b7f78"/>',
  outlet: '<path d="M-9 5V-3L-4-6V-3L1-6V-3L6-6V-3H9V5Z" fill="#aeb4b8"/><path d="M-9-1H9V.6H-9z" fill="#1f5ad0"/><path d="M-6 5V1.6h4V5zM2 5V1.6h4V5z" fill="#4a4f55"/>',
  rewind: '<path d="M-6 5V-5H6V5Z" fill="#d9883a"/><path d="M-6-5H6V-3.4H-6z" fill="#5a2a6a"/><circle cx="0" cy="-7.4" r="2.6" fill="#1b1430"/><circle cx="0" cy="-7.4" r=".9" fill="#ffd24a"/><path d="M-4.4-1.6h3.6V2.4h-3.6zM1-1.6h3.4V5H1z" fill="#5e3620"/>',
  sole: '<path d="M-6.5 5V-6H6.5V5Z" fill="#26282c"/><path d="M-6.5-6H6.5v2H-6.5z" fill="#d8301f"/><path d="M-5-2.6h10v4H-5z" fill="#eef2f4"/><path d="M-3.6 1c0-1.6 1-2.4 2.2-2.4L1.8-.2c1.4.4 2 .6 2 1.2z" fill="#d8301f"/>',
  encore: '<path d="M-7 5V-6H7V5Z" fill="#f3ece0"/><path d="M-8-6L0-10 8-6Z" fill="#e3d6bf"/><path d="M-5.6-5h1.4V5h-1.4zM-2-5h1.4V5H-2zM.8-5h1.4V5H.8zM4.2-5h1.4V5H4.2z" fill="#c9a45a"/><path d="M-1 1H1V5H-1z" fill="#1d1d20"/>',
};
const EXTRA: Record<string, string> = {
  home: '<path d="M-6.5 5V-2.6L0-7.4L6.5-2.6V5Z" fill="#f1e2c0"/><path d="M-8-1.6L0-8.6L8-1.6L6.8-.5L0-6.4L-6.8-.5Z" fill="#b5453a"/><path d="M3-8.6h2v3.4L3-7z" fill="#8a5a44"/><path d="M-1.5 5V.6h3V5z" fill="#3f6f73"/><path d="M-5 .4h2.4v2.4H-5zM2.6.4H5v2.4H2.6z" fill="#ffd98a"/><path d="M0-1C-2-3-1.8-4.4-.7-4.4C-.2-4.4 0-4 0-4C0-4 .2-4.4.7-4.4C1.8-4.4 2-3 0-1Z" fill="#b5453a"/>',
  rummage: '<path d="M-7 5V-3L-1-7L5-3V5Z" fill="#ece2c8"/><path d="M-8-2.4L-1-8L6-2.4L5-1.6L-1-6.4L-7-1.6Z" fill="#3c5a48"/><path d="M5 5V-6H9V5Z" fill="#d9ccaa"/><path d="M4.4-6L7-11L9.6-6Z" fill="#3c5a48"/><path d="M6.6-14h.8v1.2h1.2v.8H7.4V-10h-.8v-2H5.4v-.8h1.2z" fill="#6d4f30"/><path d="M-2.4 5V1.4a1.4 1.4 0 0 1 2.8 0V5z" fill="#8a3a2e"/><circle cx="-1" cy="-2.8" r="1.2" fill="#8fc1d4"/>',
  summit: '<path d="M-8 5V-2L0-8.6L8-2V5Z" fill="#c29a62"/><path d="M-9.4-1.6L0-9.6L9.4-1.6L8.4-.4L0-7.6L-8.4-.4Z" fill="#2c3f32"/><path d="M-2 5V0H2V5z" fill="#2c3f32"/><path d="M-6.4 0h3v2.6h-3zM3.4 0h3v2.6h-3z" fill="#f2d79a"/><path d="M-2.6-2.4L-.6-5.4L.6-3.8L1.4-4.6L2.8-2.4Z" fill="#d8702a"/>',
  kura: '<path d="M-6.5 5V-2H6.5V5Z" fill="#efe8da"/><path d="M-9-2C-6-2.6-5.4-4.6-5-6H5C5.4-4.6 6-2.6 9-2Z" fill="#2a1d17"/><path d="M-5.6-6h11.2v-1.2H-5.6z" fill="#b5202c"/><path d="M-3.6-2H3.6V.8H1.4V-.8H.6V.8H-.6V-.8H-1.4V.8H-3.6Z" fill="#1d2c55"/><path d="M-1.6.8H1.6V5H-1.6z" fill="#4a3226"/><circle cx="-5" cy=".6" r="1.1" fill="#b5202c"/><circle cx="5" cy=".6" r="1.1" fill="#b5202c"/>',
};
const tree = (x: number, y: number, r = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6f9a5a"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.6}" fill="#86b06d"/>`;
const block = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".6" fill="${c}"/><rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h * 0.4}" rx=".4" fill="#ffffff33"/>`;

/** The whole town: tap a store to read about it, take the bus from there. */
export function townMap(s: Save, pick: string, usd: (n: number) => string) {
  const shop = SHOP[pick], here = shop.id === s.at, m = mix(shop.id), max = Math.max(...ORDER.map((r) => m[r])), short = s.cash < shop.fare;
  const kept = s.closet.filter((o) => o.keep), worth = kept.reduce((t, o) => t + comps(o.item, s.trends).mid, 0);
  const facts = shop.layout.home
    ? `<ul class="facts"><li><b>Pieces kept</b><span>${kept.length}</span></li><li><b>Worth about</b><span>${usd(worth)}</span></li><li><b>Collections</b><span>${s.goals.length} of ${GOALS.length}</span></li></ul>`
    : `<p class="known"><b>Known for</b>${shop.known}</p>
      <ul>${ORDER.map((r) => `<li><b>${RARITY[r].name}</b><i style="--w:${m[r] ? Math.max(3, Math.sqrt(m[r] / max) * 100) : 0}%;--c:${RARITY[r].dark}"></i><span>${often(m[r])}</span></li>`).join('')}</ul>`;
  return `<div class="town"><svg viewBox="0 0 130 92" role="img" aria-label="Map of town">
      <rect width="130" height="92" fill="#e9ddbf"/>
      <path d="M96-2H132V34C122 36 108 32 98 34Z" fill="#c4cf9c"/><path d="M92 8L103-6L111 4L119-8L134 12V-4H92Z" fill="#8d9a86"/><path d="M99-1L103-6L107-1L104 0L102-1ZM115-2L119-8L124-1L120 0L118-2Z" fill="#f4f4ee"/>
      <path d="M-2 40C14 36 20 52 34 62S62 84 66 94H48C42 82 24 76 14 62S2 52-2 52Z" fill="#8fc1d4"/><path d="M-2 45C12 43 18 56 30 66S52 82 56 94" fill="none" stroke="#b7dbe6" stroke-width=".7"/>
      <path d="M52 2H96V26H60Z" fill="#b9cf9a"/>${[[60, 7], [66, 14], [73, 6], [80, 12], [88, 7], [92, 18], [84, 21], [72, 21]].map(([x, y]) => tree(x, y, 2)).join('')}
      <g fill="none" stroke="#fffaf0" stroke-linecap="round"><path d="M-2 30H132M22-2V34M58-2V94M58 60H132M88 30V94M-2 86H40M14 62V94M124 30V94M88 80H124" stroke-width="3.6"/><path d="M22 30L58 60" stroke-width="3.6"/></g>
      <g fill="none" stroke="#d9a83a" stroke-width=".5" stroke-dasharray="1.8 1.6"><path d="M-2 30H132M58-2V94M58 60H132M88 30V94M22 30L58 60M124 30V94M88 80H124"/></g>
      ${block(27, 34, 9, 6, '#d2b184')}${block(63, 34, 8, 7, '#a9b59a')}${block(63, 46, 7, 9, '#c98a5c')}${block(63, 82, 9, 7, '#a9b59a')}${block(76, 84, 8, 6, '#c98a5c')}${block(40, 34, 9, 8, '#b5a68a')}
      ${tree(6, 34)}${tree(18, 44)}${tree(44, 74)}${tree(50, 88)}${tree(26, 90)}${tree(97, 56)}${tree(100, 28, 1.8)}${tree(127, 25, 1.8)}${tree(103, 13, 2)}${tree(125, 15, 2)}${tree(3, 27)}${tree(18, 5)}${block(94, 84, 9, 6, '#a9b59a')}${block(108, 66, 8, 8, '#c98a5c')}${block(108, 84, 10, 6, '#d2b184')}${block(127, 70, 6, 10, '#a9b59a')}
      ${[...SHOPS, HOME].map((q) => `<g data-act="pin" data-id="${q.id}" class="pin${q.id === pick ? ' on' : ''}" transform="translate(${q.at.x} ${q.at.y})" role="button" aria-label="${q.name}"><ellipse cy="5.4" rx="10" ry="2.2" fill="#0002"/><circle r="11" fill="#0000"/><g class="h">${HOUSE[q.id] ?? EXTRA[q.id]}</g>${q.id === s.at ? '<g transform="translate(0 -11)"><path d="M0 6C-5 0-4.4-5 0-5S5 0 0 6Z" fill="#b5301f" stroke="#fff" stroke-width=".6"/><circle cy="-1" r="1.6" fill="#fff"/></g>' : ''}<text y="11">${q.short ?? q.name}</text></g>`).join('')}
    </svg>
    <div class="about"><p class="kind">${shop.kind}${shop.cost ? `<span aria-label="Price level ${shop.cost} of 4">${'$'.repeat(shop.cost)}<i>${'$'.repeat(4 - shop.cost)}</i></span>` : ''}</p><h3>${shop.name}</h3><p>${shop.blurb}</p>
      ${facts}
      ${here ? `<button class="plain" data-act="closemodal">${shop.layout.home ? 'You are home' : 'You are here. Keep looking'}</button>` : `<button class="go" data-act="ride" data-id="${shop.id}" ${short ? 'disabled' : ''}>${short ? `Bus fare is ${usd(shop.fare)}` : shop.fare ? `Take the bus, ${usd(shop.fare)}` : shop.layout.home ? 'Head home, free' : 'Walk over, free'}</button>`}
      ${s.bag.length && !here ? `<p class="warn">Pay first, or the ${s.bag.length} ${s.bag.length > 1 ? 'pieces' : 'piece'} in your bag ${s.bag.length > 1 ? 'go' : 'goes'} back.</p>` : ''}</div></div>`;
}
