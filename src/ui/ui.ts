import { drawLabel } from '../art/tags';
import { BRANDS } from '../data/brands';
import { CATALOG, DESIGN, SECTION } from '../data/catalog';
import { FLAW_TEXT, RARITY, rarityOf, TAG_HEX, type Item, type Rarity } from '../data/item';
import { brandName, comps, FEE, payout, type Listing, type MarketEvent, type Offer } from '../sim/market';
import { GOALS, progress } from '../sim/home';
import type { Game, Owned } from '../sim/state';
import { SHOP, type Shop } from '../data/shops';
import { saleColor } from '../sim/stock';
import { bestShop, MiniMap, mix, often, storePlan, townMap } from './map';

export const usd = (n: number) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M5 8h14l1.2 12.5H3.8z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/></svg>';
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 6.5C10 4.6 7 4 3 4.2v14.6c4-.2 7 .4 9 2.2 2-1.8 5-2.4 9-2.2V4.2C17 4 14 4.6 12 6.5zM12 6.5V21"/></svg>';
const PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M10.5 18.4h3"/></svg>';

const KIND: Record<string, string> = { tank: 'Tank top', babytee: 'Baby tee', longsleeve: 'Long sleeve', ziphoodie: 'Zip-up', buttonup: 'Button-up', bowling: 'Camp shirt', trucker: 'Jacket', bomber: 'Jacket', ma1: 'Flight jacket', balmacaan: 'Raincoat', trailsandal: 'Sandals', ballet: 'Ballet flats', toeshoe: 'Toe shoes', kneeboot: 'Tall boots', puffer: 'Puffer', lowtop: 'Low-top shoes', hightop: 'High-tops', runner: 'Sneakers', boot: 'Boots', flapbag: 'Shoulder bag', baggy: 'Wide pants', sweats: 'Track pants', vest: 'Puffer vest', moto: 'Biker jacket', quarterzip: 'Quarter-zip', trackjacket: 'Track jacket', hoops: 'Basketball jersey', sweatervest: 'Sweater vest', cami: 'Top', flares: 'Flared pants', jorts: 'Long shorts', maxiskirt: 'Maxi skirt', slide: 'Slides', clog: 'Clogs', pump: 'Heels', cowboyboot: 'Western boots', tabi: 'Ankle boots', saddle: 'Saddle bag', messenger: 'Messenger bag', beltbag: 'Belt bag', bucketbag: 'Bucket bag', cowboyhat: 'Western hat', trapper: 'Trapper hat', shades: 'Sunglasses', chain: 'Necklace', airmax: 'Sneakers', shox: 'Sneakers', foamposite: 'Basketball shoes', pods: 'Chunky sneakers', cushion: 'Running shoes', slim: 'Low-top shoes', platform: 'Platform sneakers', wallabee: 'Moccasins', sheepskin: 'Sheepskin boots', chelsea: 'Chelsea boots', boatshoe: 'Boat shoes', foamrunner: 'Foam clogs', maryjane: 'Mary Janes', sandal: 'Sandals' };
const ORDER: Rarity[] = ['grail', 'legendary', 'epic', 'rare', 'common'];
const KINDS: Record<string, string[]> = { All: [], Tops: ['tees', 'hoodies', 'sweats', 'shirts', 'shirts2', 'womens'], Jackets: ['jackets'], Bottoms: ['denim', 'pants', 'shorts'], Shoes: ['shoes'], Bags: ['bags'], Hats: ['hats'], Accessories: ['accessories'] };
/** lower case, no accents or punctuation, so "arcteryx" finds Arc'teryx */
const plain = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '');
/** What a piece obviously is before anyone reads the label. */
const kindOf = (i: Item) => { const m = DESIGN[i.design].model; return KIND[m] ?? cap(m); };

export type Act = (name: string, data: DOMStringMap, el: HTMLElement) => void;
type Tab = 'closet' | 'listings' | 'keep' | 'market' | 'me';

export class UI {
  readonly root = $('#ui');
  tab: Tab = 'closet';
  /** uid being priced, and the listing being countered */
  private listing: string | null = null;
  private countering: string | null = null;
  private confirmReset = false;
  /** half-typed counter, so an offer arriving elsewhere cannot wipe it */
  private typed: string | null = null;
  /** which dialog is open, for refreshing it when money comes in */
  modal: 'checkout' | 'bag' | null = null;
  thumbs = new Map<string, string>();
  thumb: (i: Item) => string = () => '';
  muted = false;
  readonly mini = new MiniMap();

  constructor(private g: Game, act: Act) {
    this.root.innerHTML = `
      <div id="hud" hidden>
        <div class="wallet"><b></b><span></span></div>
        <div class="sale"><i></i><span></span></div><div class="push"></div>
        <button class="hudbtn" data-act="guide" aria-label="Every piece you can find">${BOOK}<span>Guide</span><kbd>G</kbd></button>
        <button class="hudbtn" data-act="bag" aria-label="Your bag">${BAG}<span></span><kbd>B</kbd></button>
        <button class="hudbtn" data-act="phone" aria-label="Phone">${PHONE}<span>Phone</span><kbd>P</kbd></button>
      </div>
      <div id="dot" hidden></div><button id="prompt" data-act="use" hidden></button><div id="hint" hidden></div>
      <div id="stick" hidden><i></i></div>
      <div id="marks" hidden></div><div id="seen" hidden></div><div id="flip" hidden></div><div id="slot"></div><div id="toasts" role="status"></div>`;
    $('#hint').before(this.mini.el);
    // A tap must start and end on the same button. Without this, the click a browser sends
    // after a tap on the store lands on whatever dialog just opened under the finger.
    // Touches act on finger-up: browsers send no click for a second finger, and the first
    // one is usually busy walking.
    let last = { t: -1e4, x: 0, y: 0 }, touched = -1e4;
    const down = new Map<number, { el: Element | null; x: number; y: number }>();
    addEventListener('pointerdown', (e) => { down.set(e.pointerId, { el: (e.target as Element).closest?.('[data-act]') ?? null, x: e.clientX, y: e.clientY }); }, true);
    addEventListener('pointercancel', (e) => { down.delete(e.pointerId); }, true);
    const press = (e: PointerEvent | MouseEvent) => {
      const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-act]');
      const id = 'pointerId' in e ? e.pointerId : 1, from = down.get(id) ?? [...down.values()].pop();
      down.delete(id);
      if (!b || (b as HTMLButtonElement).disabled) return;
      const name = b.dataset.act!, flick = name === 'prev' || name === 'next';
      if (e.detail > 0 || e.type !== 'click') { // a click with no detail is the keyboard
        if (b !== from?.el || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 24) return;
        // the second half of a double click belongs to the button that is already gone
        if (!flick && e.timeStamp - last.t < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24) return;
      }
      if (!flick) last = { t: e.timeStamp, x: e.clientX, y: e.clientY };
      if (e.type !== 'click') touched = e.timeStamp;
      act(name, b.dataset, b);
    };
    this.root.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') press(e); });
    this.root.addEventListener('click', (e) => { if (e.detail === 0 || e.timeStamp - touched > 600) press(e); });
    this.root.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.id === 'ask' || t.id === 'askr') this.syncAsk(+t.value, t.id);
      if (t.id === 'ctr') this.typed = t.value;
      if (t.id === 'gq') { this.find.q = t.value; this.guideList(); }
    });
    // whole dollars only: show what it will really list at
    this.root.addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.id === 'ask') this.syncAsk(+t.value); });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).id === 'ctr') $('[data-act=sendcounter]')?.click();
    });
  }
  bind(g: Game) { this.g = g; this.listing = this.countering = null; }
  private slot(html: string) { $('#slot').outerHTML = `<div id="slot" style="pointer-events:none;position:absolute;inset:0"><div style="pointer-events:auto;display:contents">${html}</div></div>`; }
  clear() { this.slot(''); this.modal = null; this.confirmReset = false; }

  hud(show: boolean, quiet = false) {
    const s = this.g.s, h = $('#hud');
    h.hidden = !show;
    h.classList.toggle('quiet', quiet);
    if (!show) return;
    $('.wallet b', h).textContent = usd(s.cash);
    $('.wallet span', h).textContent = `Day ${s.day}`;
    const c = saleColor(s.day);
    $('.sale', h).hidden = !!SHOP[s.at].fixed;
    $('.sale i', h).style.background = TAG_HEX[c];
    $('.sale span', h).textContent = innerWidth > 760 ? `${cap(c)} tags half off` : innerWidth > 420 ? `${cap(c)} ½ off` : '½ off';
    $('[data-act=bag] span', h).textContent = `${s.bag.length}/${s.capacity}`;
    const n = s.listings.reduce((t, l) => t + l.offers.length, 0);
    const b = $('[data-act=phone]', h);
    b.querySelector('em')?.remove();
    if (n) b.insertAdjacentHTML('beforeend', `<em>${n}</em>`);
  }
  prompt(text: string | null, key = 'E') {
    const p = $('#prompt');
    if (p.dataset.t === (text ?? '')) return;
    p.dataset.t = text ?? '';
    p.hidden = !text;
    const idle = text === 'Picked clean';
    (p as HTMLButtonElement).disabled = idle;
    if (text) p.innerHTML = idle ? text : `<kbd>${key}</kbd>${text}`;
    $('#dot').classList.toggle('on', !!text);
  }
  dot(on: boolean) { $('#dot').hidden = !on; }
  hint(t: string | null) { const h = $('#hint'); h.hidden = !t; h.textContent = t ?? ''; }
  stick(on: boolean, x = 0, y = 0) {
    const s = $('#stick');
    s.hidden = !on;
    $('i', s).style.transform = `translate(${x * 36}px,${y * 36}px)`;
  }
  toast(html: string, kind = '') {
    const d = document.createElement('div');
    d.className = kind;
    d.innerHTML = html;
    const box = $('#toasts');
    box.append(d);
    while (box.children.length > 4) box.firstElementChild!.remove();
    setTimeout(() => d.remove(), 5200);
  }

  flip(it: Item | null, place: { n: number; of: number } | null) {
    const f = $('#flip');
    f.hidden = !it;
    if (!it || !place) return;
    f.innerHTML = `<div class="sign">${brandName(it)} ${DESIGN[it.design].name}<span>${place.n} of ${place.of}</span></div>
      <div class="row"><button class="arrow" data-act="prev" aria-label="Previous">◀</button>
      <button class="go" data-act="look"><kbd>E</kbd>Look closer</button>${this.g.s.at === 'home' ? '' : `<button class="alt" data-act="grab" ${this.g.full ? 'disabled' : ''}><kbd>F</kbd>${this.g.full ? 'Bag full' : `Bag it, ${usd(this.g.price(it))}`}</button>`}
      <button class="plain" data-act="back"><kbd>Q</kbd>Leave</button><button class="arrow" data-act="next" aria-label="Next">▶</button></div>`;
  }

  /** Bottom bar and progress while digging in a bin. */
  dig(sign: string, seen: number, of: number, tip: string) {
    const f = $('#flip');
    f.hidden = false;
    const p = $('#seen');
    p.hidden = false;
    p.innerHTML = `<b>${seen} of ${of} seen</b><p>${Array.from({ length: of }, (_, i) => `<i class="${i < seen ? 'on' : ''}"></i>`).join('')}</p>`;
    f.innerHTML = `<div class="digbar"><div><b>${sign.toLowerCase()}. Bag ${this.g.s.bag.length}/${this.g.s.capacity}, ${usd(this.g.total)}</b><span>${tip}</span></div><button class="alt" data-act="back"><kbd>Q</kbd>Done</button></div>`;
  }
  /** Markers floating over the heap: pull rings, and a tag on anything you have freed. */
  marks(list: { x: number; y: number; text: string; kind: 'pull' | 'up' | 'old'; on: boolean; color?: string }[] | null) {
    const m = $('#marks');
    m.hidden = !list;
    if (!list) { $('#seen').hidden = true; return; }
    while (m.children.length < list.length) m.append(document.createElement('div'));
    while (m.children.length > list.length) m.lastElementChild!.remove();
    list.forEach((k, i) => {
      const e = m.children[i] as HTMLElement, c = `${k.kind}${k.on ? ' on' : ''}`;
      if (e.className !== c) e.className = c;
      if (e.textContent !== k.text) e.textContent = k.text;
      const r = k.color ?? '';
      if (e.dataset.r !== r) { e.dataset.r = r; e.style.setProperty('--r', r); }
      e.style.transform = `translate(${k.x}px,${k.y}px) translate(-50%,-50%)`;
    });
  }
  /** Viewfinder and build-up while a piece is being scanned. */
  scan(it: Item | null) {
    $('#scan')?.remove();
    if (!it) return;
    const r = rarityOf(DESIGN[it.design]), v = RARITY[r];
    this.slot('');
    this.root.insertAdjacentHTML('beforeend', `<div id="scan" class="${r}" style="--r:${v.color};--t:${v.seconds}s"><div class="frame"><i></i><i></i><i></i><i></i></div>${r === 'grail' || r === 'legendary' ? '<div class="ring"></div>' : ''}</div>`);
  }
  private burst(it: Item) {
    const r = rarityOf(DESIGN[it.design]), v = RARITY[r], n = { common: 0, rare: 10, epic: 18, legendary: 30, grail: 46 }[r];
    if (!n) return;
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    $('#burst')?.remove();
    this.root.insertAdjacentHTML('beforeend', `<div id="burst" class="${r}" style="--r:${v.color}">${r === 'grail' ? '<div class="rays"></div>' : ''}${r === 'grail' || r === 'legendary' ? '<div class="glow"></div>' : ''}${Array.from({ length: n }, () => `<i style="left:${rnd(6, innerWidth > 760 ? 68 : 94)}%;top:${rnd(8, 88)}%;--s:${rnd(9, r === 'rare' ? 15 : 25)}px;animation-delay:${rnd(0, 1.8).toFixed(2)}s;animation-duration:${rnd(1.1, 2.3).toFixed(2)}s"></i>`).join('')}</div>`);
  }
  calm() { $('#burst')?.remove(); $('#scan')?.remove(); }

  card(it: Item, o: { read: boolean; own?: number; fresh?: boolean; bin?: boolean; guide?: boolean }) {
    const d = DESIGN[it.design], now = this.g.price(it), half = now < it.price;
    const col = d.colors[it.color].name;
    const c = comps(it, this.g.s.trends);
    const kind = kindOf(it);
    const lo = Math.min(...c.sold, now), hi = Math.max(...c.sold, now), at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
    const rar = rarityOf(d), rv = RARITY[rar], gain = Math.round(payout(c.mid) - (o.own ?? now));
    const worth = o.guide
      ? `<div class="comps"><div><span>Usually sells for<b>${usd(d.value)}</b></span><span>Rarity<b>${rv.name}</b></span></div></div>${d.colors.length > 1 ? `<div class="tints">${d.colors.map((x, n) => `<button data-act="tint" data-v="${n}" class="${n === it.color ? 'on' : ''}" aria-label="${x.name}" title="${x.name}"><i style="background:linear-gradient(135deg,${x.a} 55%,${x.b} 55%)"></i></button>`).join('')}</div>` : ''}`
      : o.read
        ? `<div class="comps"><div><span>Sells for<b>${usd(c.low)} to ${usd(c.high)}</b></span><span>Est. profit<b class="${gain >= 0 ? 'up' : 'down'}">${gain >= 0 ? '+' : ''}${usd(gain)}</b></span></div><div class="dots">${c.sold.map((v) => `<i style="left:${at(v)}%"></i>`).join('')}${o.own === undefined ? `<u style="left:${at(now)}%"></u>` : ''}</div></div>`
        : '<button class="alt check" data-act="read"><kbd>E</kbd>Check resale price</button>';
    const facts: [string, string][] = o.guide ? [['Best place', bestShop(d.id).s.name], ['There', often(bestShop(d.id).n)]] : [['Condition', `${it.cond}${it.flaw ? `. ${FLAW_TEXT[it.flaw]}` : ''}`], ['Size', it.size === 'OS' ? 'One size' : it.size]];
    facts.push(['Made in', it.made], ['Fabric', d.content]);
    const known = o.read || o.guide;
    const body = `<div class="label"><img alt="${brandName(it)} label" src="${drawLabel(it).toDataURL()}"></div>
        <h2>${brandName(it)} ${d.name}</h2><p class="sub">${known ? `<em class="pill">${rv.name}</em>` : ''}${[kind, col !== 'Stock' && col, d.era].filter(Boolean).join(', ')}</p>${worth}
        <ul>${facts.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>${d.note ? `<p class="note">${d.note}</p>` : ''}`;
    const acts = o.guide ? '<button class="plain wide" data-act="unlook"><kbd>Q</kbd>Back to the guide</button>' : o.own === undefined
      ? `<button class="go" data-act="grab" ${this.g.full ? 'disabled' : ''}><kbd>F</kbd>${this.g.full ? 'Bag is full' : 'Put in bag'}</button><button class="plain" data-act="unlook"><kbd>Q</kbd>${o.bin ? 'Set aside' : 'Put back'}</button>`
      : `${this.g.s.closet.some((x) => x.item.uid === it.uid) ? (this.g.s.closet.find((x) => x.item.uid === it.uid)!.keep ? `<button class="alt" data-act="letgo" data-id="${it.uid}">Stop keeping</button>` : `<button class="go" data-act="keep" data-id="${it.uid}">Keep it</button>`) : ''}<button class="plain" data-act="unlook"><kbd>Q</kbd>Done</button>`;
    this.slot(`<div id="card" class="${known ? 'read ' + rar : ''}" style="--tag:${known ? rv.color : TAG_HEX[it.tag]};--dark:${known ? rv.dark : '#3a2d23'}"><div class="top"></div><div class="in">
      ${o.guide ? '' : `<div class="price">${o.own === undefined ? `${half ? `<s>${usd(it.price)}</s>` : ''}${usd(now)}` : `<small style="margin:0">You paid</small>${usd(o.own)}`}<small>${o.own === undefined ? `${it.fixed ? 'firm price' : `<i class="dot" style="background:${TAG_HEX[it.tag]}"></i>${half ? 'half off today' : `${it.tag} tag`}`}` : ''}</small></div>`}
      ${body}<div class="acts">${acts}</div></div></div>`);
    if (o.fresh) this.burst(it);
  }

  // ---------- phone ----------
  private scrolled = new Map<string, number>();
  phone() {
    const s = this.g.s, n = s.listings.reduce((t, l) => t + l.offers.length, 0);
    const tabs: [Tab, string, number][] = [['closet', 'Closet', 0], ['listings', 'Selling', n], ['keep', 'Keeping', 0], ['market', 'Trends', 0], ['me', 'Me', 0]];
    this.wanted = [];
    const view = this.tab + this.listing, same = $('#phone')?.dataset.v === view;
    this.slot(`<div id="phone" data-v="${this.tab + this.listing}" role="dialog" aria-label="Phone"><div class="screen">
      <header><h1>flipt</h1><span>${usd(s.cash)}</span><button data-act="closephone" aria-label="Close phone">✕</button></header>
      <main>${this.listing ? this.sellForm() : { closet: () => this.closet(), listings: () => this.listings(), keep: () => this.keeping(), market: () => this.market(), me: () => this.me() }[this.tab]()}</main>
      <nav>${tabs.map(([k, l, c]) => `<button data-act="tab" data-tab="${k}" class="${k === this.tab ? 'on' : ''}">${l}${c ? `<em>${c}</em>` : ''}</button>`).join('')}</nav></div></div>`);
    const main = $('#phone main');
    main.scrollTop = this.scrolled.get(view) ?? 0;
    main.addEventListener('scroll', () => this.scrolled.set(view, main.scrollTop), { passive: true });
    if (same) $('#phone').style.animation = 'none';
  }
  private wanted: Item[] = [];
  /** Picture of a piece. Drawing one costs a few milliseconds, so they fill in one per frame. */
  private img(i: Item, cls = '') {
    const t = this.thumbs.get(i.uid);
    if (!t && !this.wanted.some((w) => w.uid === i.uid)) this.wanted.push(i);
    return `<img alt="" class="${cls}" data-t="${i.uid}" src="${t ?? BLANK}">`;
  }
  pump() {
    const i = this.wanted.shift();
    if (!i) return;
    const t = this.thumbs.get(i.uid) ?? this.thumb(i);
    this.thumbs.set(i.uid, t);
    this.root.querySelectorAll<HTMLImageElement>(`img[data-t="${i.uid}"]`).forEach((e) => { e.src = t; });
  }
  private closet() {
    const c = this.g.s.closet.filter((o) => !o.keep);
    if (!c.length) return `<div class="empty"><b>${this.g.s.listings.length ? 'Everything is listed' : 'Nothing to sell yet'}</b><p>Pay for something at the checkout and it shows up here, ready to sell or keep.</p></div>`;
    return `<h2>Sell it or keep it</h2>${c.map((o) => `<div class="it"><button class="pic" data-act="own" data-id="${o.item.uid}" aria-label="Look at it">${this.img(o.item)}</button><div><b>${brandName(o.item)} ${DESIGN[o.item.design].name}</b><small>${o.item.cond}, size ${o.item.size}</small><small>Paid ${usd(o.paid)}</small></div><div class="two"><button class="go" data-act="sellform" data-id="${o.item.uid}">Sell</button><button class="plain" data-act="keep" data-id="${o.item.uid}">Keep</button></div></div>`).join('')}`;
  }
  /** What hangs at home, and the collections it adds up to. */
  private keeping() {
    const kept = this.g.s.closet.filter((o) => o.keep), items = kept.map((o) => o.item), worth = items.reduce((t, i) => t + comps(i, this.g.s.trends).mid, 0), done = new Set(this.g.s.goals);
    const goals = GOALS.map((g) => ({ g, n: done.has(g.id) ? g.need : progress(g, items) })).sort((a, b) => +done.has(a.g.id) - +done.has(b.g.id) || b.n / b.g.need - a.n / a.g.need);
    return `<h2>Your collection</h2><div class="stats"><div><b>${kept.length}</b>hanging at home</div><div><b>${usd(worth)}</b>worth today</div></div>
      ${kept.length ? `<div class="wall">${[...kept].sort((a, b) => DESIGN[b.item.design].value - DESIGN[a.item.design].value).map((o) => { const d = DESIGN[o.item.design]; return `<button data-act="own" data-id="${o.item.uid}" style="--r:${RARITY[rarityOf(d)].color}" aria-label="${brandName(o.item)} ${d.name}">${this.img(o.item)}</button>`; }).join('')}</div>` : '<p>Press Keep on anything you own and it hangs in your closet at home. Home is on the town map, and getting there is free.</p>'}
      <h2>Collections</h2>${goals.map(({ g, n }) => `<div class="goal${done.has(g.id) ? ' done' : ''}"><div><b>${g.name}</b><small>${g.what}</small></div><span>${done.has(g.id) ? 'Done' : `${n} of ${g.need}`}</span><i style="--w:${(n / g.need) * 100}%"></i><em>${done.has(g.id) ? 'Paid' : 'Pays'} ${usd(g.pays)}</em></div>`).join('')}`;
  }
  private ask = 0;
  startListing(uid: string | null) {
    this.listing = uid;
    const o = this.priced;
    if (o) this.ask = 'offers' in o ? o.price : comps(o.item, this.g.s.trends).mid;
    this.phone();
    this.afterRender();
  }
  /** the piece on the price screen: still in the closet, or a live listing being edited */
  private get priced(): Owned | Listing | undefined {
    return this.g.s.closet.find((x) => x.item.uid === this.listing) ?? this.g.s.listings.find((x) => x.item.uid === this.listing);
  }
  private sellForm() {
    const o = this.priced;
    if (!o) { this.listing = null; return this.tab === 'listings' ? this.listings() : this.closet(); }
    const live = 'offers' in o;
    const c = comps(o.item, this.g.s.trends);
    return `${this.img(o.item, 'shot')}<h2>${brandName(o.item)} ${DESIGN[o.item.design].name}</h2>
      <p>Similar pieces sold for ${usd(c.low)} to ${usd(c.high)}. Price low to sell tonight, high if you can wait.</p>
      <div class="money">$<input id="ask" inputmode="numeric" type="number" min="1" max="99999" value="${this.ask}" aria-label="Your price"></div>
      <input id="askr" type="range" min="1" max="${Math.max(5, Math.round(c.mid * 2))}" value="${this.ask}" aria-label="Your price">
      <div class="split"><span>App fee (${FEE * 100}%)</span><b id="fee"></b></div><div class="split"><span>Paid</span><b>${usd(o.paid)}</b></div><div class="split"><span>Profit if it sells</span><b id="prof"></b></div>
      <div class="acts2 dock"><button class="go" data-act="${live ? 'reprice' : 'post'}">${live ? 'Save price' : 'List it'}</button><button class="plain" data-act="cancelsell">${live ? 'Back' : 'Cancel'}</button></div>${live ? `<button class="plain" style="width:100%;margin-top:8px" data-act="unlist" data-id="${o.item.uid}">Take it down</button>` : ''}`;
  }
  afterRender() { if (this.listing) this.syncAsk(this.ask); }
  private syncAsk(v: number, from = '') {
    this.ask = Math.min(99999, Math.max(0, Math.round(v || 0)));
    const o = this.priced;
    if (!o || !$('#fee')) return;
    if (from !== 'ask') $<HTMLInputElement>('#ask').value = String(this.ask);
    if (from !== 'askr') $<HTMLInputElement>('#askr').value = String(this.ask);
    const p = payout(this.ask) - o.paid;
    $('#fee').textContent = usd(this.ask - payout(this.ask));
    $('#prof').textContent = usd(Math.round(p * 100) / 100);
    $('#prof').className = p >= 0 ? 'up' : 'down';
  }
  get posting() { return { uid: this.listing!, price: this.ask }; }

  private listings() {
    const L = this.g.s.listings;
    if (!L.length) return '<div class="empty"><b>No listings</b><p>List something from your closet. Buyers send offers while you shop and overnight.</p></div>';
    const age = (l: Listing) => { const d = this.g.s.day - l.day; return d ? `${d} day${d > 1 ? 's' : ''}` : 'today'; };
    return `<h2>Your listings</h2>${[...L].sort((a, b) => b.offers.length - a.offers.length).map((l) => `<div class="it"><button class="pic" data-act="own" data-id="${l.item.uid}" aria-label="Look at it">${this.img(l.item)}</button>
      <div><b>${brandName(l.item)} ${DESIGN[l.item.design].name}</b><small>${l.views} views, ${l.likes} likes. Listed ${age(l)}</small><small>Paid ${usd(l.paid)}</small></div>
      <div><div class="amt">${usd(l.price)}</div><button class="plain" style="padding:0 10px;font-size:13px;margin-top:4px" data-act="edit" data-id="${l.item.uid}">Edit</button></div></div>
      ${l.offers.map((o) => this.offer(l, o)).join('')}`).join('')}`;
  }
  private offer(l: Listing, o: Offer) {
    const ids = `data-id="${l.item.uid}" data-offer="${o.id}"`;
    return `<div class="offer"><strong>@${o.buyer}</strong>${o.msg}${this.countering === o.id
      ? `<div><label class="money">$<input id="ctr" type="number" inputmode="numeric" value="${this.typed ?? Math.round((o.amount + l.price) / 2)}" aria-label="Your counter"></label><button class="go" style="flex:none" data-act="sendcounter" ${ids}>Send</button><button class="plain" data-act="uncounter" aria-label="Cancel counter">✕</button></div>`
      : `<div><button class="go" data-act="accept" ${ids}>Take ${usd(o.amount)}</button><button class="alt" data-act="counter" ${ids} ${o.final ? 'disabled' : ''}>Counter</button><button class="plain" data-act="decline" ${ids}>No</button></div>`}</div>`;
  }
  counter(id: string | null) { this.countering = id; this.typed = null; this.phone(); $<HTMLInputElement>('#ctr')?.select(); }
  get counterValue() { return Math.round(+$<HTMLInputElement>('#ctr').value || 0); }

  private market() {
    const t = this.g.s.trends;
    const all = Object.keys(t).filter((b) => BRANDS[b] && BRANDS[b].tier !== 'filler').sort((a, b) => t[b] - t[a]);
    const row = (b: string) => { const p = Math.round((t[b] - 1) * 100); return `<div class="trend">${BRANDS[b].name}<i style="--w:${Math.min(100, (t[b] / 1.6) * 100)}%;--c:${p >= 0 ? 'var(--green)' : '#b5301f'}"></i><span class="${p >= 0 ? 'up' : 'down'}">${p > 0 ? '+' : ''}${p}%</span></div>`; };
    const n = this.g.s.news;
    return `${n ? `<h2>${BRANDS[n.brand].name} is ${n.up ? 'all over the feed' : 'cooling off'}</h2><p>${n.up ? 'Buyers are paying over the usual price today.' : 'Maybe hold on to it for a few days.'}</p>` : ''}
      <h2>Going up</h2>${all.slice(0, 7).map(row).join('')}<h2>Going down</h2>${all.slice(-4).reverse().map(row).join('')}<p>Prices drift back to normal over a few days.</p>`;
  }
  private me() {
    const s = this.g.s.stats, p = Math.round((s.earned - s.spent) * 100) / 100;
    return `<h2>Your shop</h2><div class="stats"><div><b class="${p >= 0 ? 'up' : 'down'}">${usd(p)}</b>profit so far</div><div><b>${s.sold}</b>sold</div><div><b>${s.bought}</b>bought</div><div><b>${s.grails}</b>grails found</div></div>
      ${s.best ? `<p>Best flip: ${s.best.name}, ${usd(s.best.profit)} profit.</p>` : ''}
      <h2>Settings</h2><button class="plain" style="width:100%" data-act="mute">${this.muted ? 'Turn sound on' : 'Turn sound off'}</button>
      <button class="plain" style="width:100%;margin-top:8px" data-act="reset">${this.confirmReset ? 'Really erase everything? Tap again' : 'Start over'}</button>`;
  }
  askReset() { if (this.confirmReset) return true; this.confirmReset = true; this.phone(); return false; }
  setTab(t: Tab) { this.tab = t; this.listing = this.countering = null; this.confirmReset = false; this.phone(); }

  // ---------- maps ----------
  private view: 'town' | 'plan' = 'town';
  map(you: { x: number; z: number; yaw: number }, view = this.view, pick = this.g.s.at) {
    this.modal = null;
    this.view = view;
    const s = this.g.s, again = !!$('#map');
    this.slot(`<div id="map" role="dialog" aria-label="Map"><header><button data-act="map" data-view="town" class="${view === 'town' ? 'on' : ''}">Town</button><button data-act="map" data-view="plan" class="${view === 'plan' ? 'on' : ''}">${SHOP[s.at].name}</button><span></span><button class="plain" data-act="closemodal" aria-label="Close map">✕</button></header>${view === 'town' ? townMap(s, pick, usd) : storePlan(SHOP[s.at], this.g, you)}</div>`);
    if (again) $('#map').style.animation = 'none';
  }
  /** The curtain while another store loads. */
  ride(to: Shop) {
    this.mini.el.hidden = true;
    this.hud(false);
    this.slot(`<div id="ride"><p>${to.kind}</p><h2>${to.name}</h2><p>${to.blurb}</p><div id="load"><i></i></div></div>`);
  }

  // ---------- the guide: every piece there is ----------
  private find = { q: '', rarity: '' as Rarity | '', kind: 'All', show: 'All', by: 'rarity' as 'rarity' | 'brand' };
  private watch?: IntersectionObserver;
  guide() {
    this.modal = null;
    this.slot(`<div id="guide" role="dialog" aria-label="Every piece you can find"><header><h2>Every find</h2><button class="plain" data-act="closemodal" aria-label="Close guide">✕</button></header>
      <div class="bar"></div><input id="gq" type="search" placeholder="Search a brand or piece" autocomplete="off" aria-label="Search" value="${this.find.q.replace(/["<&]/g, '')}"><div class="kinds"></div><div class="kinds more"></div><main></main></div>`);
    this.guideList(true);
  }
  filter(k: 'rarity' | 'kind' | 'show' | 'by', v: string) {
    if (k === 'show') this.find.show = this.find.show === v ? 'All' : v; else if (k === 'by') this.find.by = this.find.by === 'brand' ? 'rarity' : 'brand'; else if (k === 'rarity') this.find.rarity = this.find.rarity === v ? '' : (v as Rarity); else this.find.kind = v;
    this.guideList();
  }
  private guideAt = 0;
  private guideList(back = false) {
    const f = this.find, have = new Set(this.g.s.found), q = plain(f.q).split(/\s+/).filter(Boolean);
    const box = $('#guide');
    $('.bar', box).innerHTML = ORDER.map((r) => { const l = CATALOG.filter((d) => rarityOf(d) === r), v = RARITY[r]; return `<button data-act="grar" data-v="${r}" class="${f.rarity === r ? 'on' : ''}" aria-pressed="${f.rarity === r}" style="--r:${v.color};--d:${v.dark}"><b>${v.name}</b><span>${l.filter((d) => have.has(d.id)).length} of ${l.length}</span></button>`; }).join('');
    $('.kinds', box).innerHTML = Object.keys(KINDS).map((k) => `<button data-act="gkind" data-v="${k}" class="${f.kind === k ? 'on' : ''}" aria-pressed="${f.kind === k}">${k}</button>`).join('');
    const mine = new Set(this.g.s.closet.map((o) => o.item.design)), kept = new Set(this.g.s.closet.filter((o) => o.keep).map((o) => o.item.design));
    $('.more', box).innerHTML = `<button data-act="gby" class="${f.by === 'brand' ? 'on' : ''}" aria-pressed="${f.by === 'brand'}">Group by brand</button>${[['found', 'Found'], ['missing', 'Still missing'], ['kept', 'Keeping']].map(([k, l]) => `<button data-act="gshow" data-v="${k}" class="${f.show === k ? 'on' : ''}" aria-pressed="${f.show === k}">${l}</button>`).join('')}<span>${have.size} of ${CATALOG.length} found</span>`;
    const hits = CATALOG.filter((d) => (f.show === 'All' || (f.show === 'found' ? have.has(d.id) : f.show === 'kept' ? kept.has(d.id) : !have.has(d.id))) && (!f.rarity || rarityOf(d) === f.rarity) && (f.kind === 'All' || KINDS[f.kind].includes(SECTION[d.model])) && q.every((w) => plain(`${d.brands.map((b) => BRANDS[b].name).join(' ')} ${d.name}`).includes(w)));
    this.wanted = this.wanted.filter((i) => !i.uid.startsWith('g:'));
    const main = $('main', box);
    const labels = (d: { brands: string[] }) => (d.brands.length > 1 ? 'Any cheap label' : BRANDS[d.brands[0]].name);
    const at = this.g.s.at === 'home' ? 'second' : this.g.s.at, odds = mix(at);
    const groups: [string, string, string, typeof hits][] = f.by === 'brand'
      ? [...new Set(hits.map(labels))].sort((a, b) => a.localeCompare(b)).map((n) => { const l = hits.filter((d) => labels(d) === n); return [n, `${l.filter((d) => have.has(d.id)).length} of ${l.length} found`, '--r:#e6d9ba;--d:#3a2d23', l]; })
      : ORDER.map((r) => [RARITY[r].name, `${often(odds[r])} at ${SHOP[at].name}`, `--r:${RARITY[r].color};--d:${RARITY[r].dark}`, hits.filter((d) => rarityOf(d) === r)]);
    main.innerHTML = groups.map(([title, side, style, list]) => {
      const l = list.sort((a, b) => b.value - a.value);
      if (!l.length) return '';
      return `<h3 style="${style}">${title}<span>${side}</span></h3><div class="grid">${l.map((d) => { const r = rarityOf(d); const got = have.has(d.id), brand = labels(d); return `<button data-act="peek" data-id="${d.id}" class="find${got ? ' got' : ''}" style="--r:${RARITY[r].color}"><img alt="" data-t="g:${d.id}" src="${this.thumbs.get(`g:${d.id}`) ?? BLANK}">${kept.has(d.id) ? '<i class="k">Keeping</i>' : mine.has(d.id) ? '<i>Yours</i>' : got ? '<i>Found</i>' : ''}<small>${brand}</small><b>${d.name}</b><span>${usd(d.value)}</span></button>`; }).join('')}</div>`;
    }).join('') || '<p class="empty">Nothing matches that.</p>';
    main.scrollTop = back ? this.guideAt : 0;
    main.onscroll = () => { this.guideAt = main.scrollTop; };
    // only draw the pictures that are on screen, newest first
    this.watch?.disconnect();
    this.watch = new IntersectionObserver((es) => {
      for (const e of es) {
        const uid = (e.target as HTMLElement).dataset.t!;
        if (!e.isIntersecting) this.wanted = this.wanted.filter((i) => i.uid !== uid);
        else if (!this.thumbs.has(uid) && !this.wanted.some((i) => i.uid === uid)) { const d = DESIGN[uid.slice(2)]; this.wanted.push({ uid, design: d.id, brand: d.brands[0], color: 0, size: 'M', cond: 'Good', made: '', seed: 7, price: 1, tag: 'white' }); }
      }
    }, { root: main, rootMargin: '120px' });
    main.querySelectorAll('img').forEach((i) => this.watch!.observe(i));
  }

  // ---------- receipts ----------
  checkout(register = true) {
    this.modal = register ? 'checkout' : 'bag';
    const s = this.g.s, total = this.g.total, short = total > s.cash, up = this.g.nextBag;
    const lines = s.bag.map(({ item: i }) => { const n = this.g.price(i); return `<div class="line">${this.img(i)}<div>${brandName(i)} ${DESIGN[i.design].name}<small>${n < i.price ? `was ${usd(i.price)}` : i.fixed ? `size ${i.size}` : `${cap(i.tag)} tag`}</small></div><b>${usd(n)}</b><button class="plain" data-act="unbag" data-id="${i.uid}">Put back</button></div>`; }).join('');
    this.slot(`<div class="veil"><div class="receipt"><h2>${SHOP[s.at].name}</h2><p>${s.bag.length ? 'All sales final. No refunds, no exceptions.' : 'Nothing in your bag yet. Take your time.'}</p>
      ${s.bag.length ? `<div class="lines">${lines}</div><div class="total"><span>Total</span><span class="${short ? 'down' : ''}">${usd(total)}</span></div>` : ''}
      ${short ? `<p class="down">You have ${usd(s.cash)}. Something has to go back.</p>` : ''}
      <div class="acts2">${s.bag.length ? (register ? `<button class="go" data-act="pay" ${short ? 'disabled' : ''}>Pay ${usd(total)}</button>` : '<button class="go" disabled>Pay at the checkout</button>') : ''}<button class="plain" data-act="closemodal">Keep looking</button></div>
      ${up && register ? `<div class="offerbag"><span><b>${up.name}</b>Carry ${up.capacity} pieces instead of ${s.capacity}</span><button class="alt" data-act="upgrade" ${s.cash < up.price ? 'disabled' : ''}>${usd(up.price)}</button></div>` : ''}</div></div>`);
  }
  leave() {
    if (this.g.s.at === 'home') return this.slot(`<div class="veil"><div class="receipt"><h2>Heading out?</h2><p>The stores put out new stock overnight, and your listings keep running either way.</p>
      <div class="acts2"><button class="go" data-act="map" data-view="town">Go thrifting</button><button class="alt" data-act="sleep">Sleep until morning</button><button class="plain" data-act="closemodal">Stay in</button></div></div></div>`);
    const n = this.g.s.bag.length;
    this.slot(`<div class="veil"><div class="receipt"><h2>Where to?</h2><p>${n ? `You still have ${n} unpaid ${n > 1 ? 'pieces' : 'piece'} in your bag. ${n > 1 ? 'They go' : 'It goes'} back on the rack if you leave.` : 'Try another store, or call it a day. New stock goes out overnight and your listings keep running.'}</p>
      <div class="acts2"><button class="go" data-act="map" data-view="town">Another store</button><button class="alt" data-act="ride" data-id="home">Go home</button><button class="alt" data-act="sleep">Call it a day</button><button class="plain" data-act="closemodal">Stay</button></div></div></div>`);
  }
  morning(r: { events: MarketEvent[]; broke: boolean }) {
    const s = this.g.s, sold = r.events.filter((e) => e.kind === 'sold'), offers = r.events.filter((e) => e.kind === 'offer' && s.listings.some((l) => l.offers.includes(e.offer))), n = s.news, c = saleColor(s.day);
    const made = sold.reduce((t, e) => t + (e.kind === 'sold' ? payout(e.amount) : 0), 0);
    this.slot(`<div class="veil"><div class="receipt"><h2>Day ${s.day}</h2><p>${cap(c)} tags are half off today.${n ? ` ${BRANDS[n.brand].name} is ${n.up ? 'heating up' : 'cooling off'}.` : ''}</p>
      ${r.events.length ? `<div class="lines">${sold.map((e) => (e.kind === 'sold' ? `<div class="line"><div>${DESIGN[e.listing.item.design].name}<small>sold to @${e.buyer}</small></div><b class="up">+${usd(payout(e.amount))}</b></div>` : '')).join('')}${offers.length ? `<div class="line"><div>${offers.length} new offer${offers.length > 1 ? 's' : ''}<small>waiting on your phone</small></div></div>` : ''}</div>${made ? `<div class="total"><span>Overnight</span><span class="up">+${usd(Math.round(made * 100) / 100)}</span></div>` : ''}` : `<p>${s.listings.length ? 'Quiet night. No bites on your listings.' : 'Your shop is empty. List something and it can sell while you sleep.'}</p>`}
      ${r.broke ? '<p>You found $15 in an old coat. Lucky.</p>' : ''}
      <div class="acts2" style="margin-top:12px"><button class="go" data-act="morning">${s.at === 'home' ? 'Get up' : 'Back to the racks'}</button><button class="alt" data-act="map" data-view="town">Town map</button></div></div></div>`);
  }

  title(day: number | null, touch: boolean) {
    this.slot(`<div id="title"><h1>Grail <br>Hunt</h1><p>Forty dollars, eight stores across town, and somewhere between the family reunion tees there might be a Chrome Hearts long sleeve.</p>
      <div id="load"><i></i></div><div class="acts2" id="start" hidden><button class="go" data-act="start">${day ? `Continue, day ${day}` : 'Start thrifting'}</button>${day ? '<button class="plain" data-act="fresh">New game</button>' : ''}</div>
      <p class="keys">${touch ? 'Drag on the left to walk and on the right to look. Tap to dig in.' : 'WASD to walk, mouse to look, E to dig in, M for the map, G for the guide, P for your phone.'}</p></div>`);
  }
  /** New game wipes a save, so it takes two presses. */
  confirmFresh() {
    const b = $('[data-act=fresh]');
    if (!b || b.dataset.sure) return true;
    b.dataset.sure = '1';
    b.textContent = 'Erase this save and restart?';
    return false;
  }
  progress(k: number) { const i = $('#load i'); if (i) i.style.width = `${Math.round(k * 100)}%`; }
  /** Last resort when the store will not load with this save. */
  broken(msg: string) {
    this.slot(`<div class="veil"><div class="receipt"><h2>The store would not open</h2><p>${msg.replace(/[<>&]/g, '')}</p><p>Reloading usually helps. If it keeps happening, your save may be damaged.</p><div class="acts2"><button class="go" data-act="reload">Reload</button><button class="plain" data-act="wipe">Start fresh</button></div></div></div>`);
  }
  ready() { const l = $('#load'); if (l) l.hidden = true; const s = $('#start'); if (s) s.hidden = false; }
}
