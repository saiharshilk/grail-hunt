import { drawLabel } from '../art/tags';
import { BRANDS } from '../data/brands';
import { DESIGN } from '../data/catalog';
import { CONDITION, FLAW_TEXT, TAG_HEX, type Item } from '../data/item';
import { brandName, comps, FEE, payout, type Listing, type MarketEvent, type Offer } from '../sim/market';
import type { Game } from '../sim/state';
import { saleColor } from '../sim/stock';

export const usd = (n: number) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M5 8h14l1.2 12.5H3.8z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/></svg>';
const PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M10.5 18.4h3"/></svg>';

export type Act = (name: string, data: DOMStringMap, el: HTMLElement) => void;
type Tab = 'closet' | 'listings' | 'market' | 'me';

export class UI {
  readonly root = $('#ui');
  tab: Tab = 'closet';
  /** uid being priced, and the listing being countered */
  private listing: string | null = null;
  private countering: string | null = null;
  private confirmReset = false;
  thumbs = new Map<string, string>();
  thumb: (i: Item) => string = () => '';
  muted = false;

  constructor(private g: Game, act: Act) {
    this.root.innerHTML = `
      <div id="hud" hidden>
        <div class="wallet"><b></b><span></span></div>
        <div class="sale"><i></i><span></span></div><div class="push"></div>
        <button class="hudbtn" data-act="bag" aria-label="Your bag">${BAG}<span></span><kbd>B</kbd></button>
        <button class="hudbtn" data-act="phone" aria-label="Phone">${PHONE}<span>Phone</span><kbd>P</kbd></button>
      </div>
      <div id="dot" hidden></div><button id="prompt" data-act="use" hidden></button><div id="hint" hidden></div>
      <div id="stick" hidden><i></i></div>
      <div id="flip" hidden></div><div id="slot"></div><div id="toasts" role="status"></div>`;
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (b && !(b as HTMLButtonElement).disabled) act(b.dataset.act!, b.dataset, b);
    });
    this.root.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.id === 'ask' || t.id === 'askr') this.syncAsk(+t.value, t.id);
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).id === 'ctr') $('[data-act=sendcounter]')?.click();
    });
  }
  bind(g: Game) { this.g = g; this.listing = this.countering = null; }
  private slot(html: string) { $('#slot').outerHTML = `<div id="slot" style="pointer-events:none;position:absolute;inset:0"><div style="pointer-events:auto;display:contents">${html}</div></div>`; }
  clear() { this.slot(''); }

  hud(show: boolean) {
    const s = this.g.s, h = $('#hud');
    h.hidden = !show;
    if (!show) return;
    $('.wallet b', h).textContent = usd(s.cash);
    $('.wallet span', h).textContent = `Day ${s.day}`;
    const c = saleColor(s.day);
    $('.sale i', h).style.background = TAG_HEX[c];
    $('.sale span', h).textContent = `${cap(c)} tags half off`;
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
    if (text) p.innerHTML = `<kbd>${key}</kbd>${text}`;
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

  flip(it: Item | null, sign: string, place: { n: number; of: number } | null, read: boolean) {
    const f = $('#flip');
    f.hidden = !it;
    if (!it || !place) return;
    f.innerHTML = `<div class="sign">${read ? `${brandName(it)} ${DESIGN[it.design].name}` : sign}<span>${place.n} of ${place.of}</span></div>
      <div class="row"><button class="arrow" data-act="prev" aria-label="Previous">◀</button>
      <button class="go" data-act="look"><kbd>E</kbd>Look closer</button><button class="alt" data-act="grab" ${this.g.full ? 'disabled' : ''}><kbd>F</kbd>${this.g.full ? 'Bag full' : `Bag it, ${usd(this.g.price(it))}`}</button>
      <button class="plain" data-act="back"><kbd>Q</kbd>Leave</button><button class="arrow" data-act="next" aria-label="Next">▶</button></div>`;
  }

  card(it: Item, o: { read: boolean; comps: boolean; own?: number; fresh?: boolean }) {
    const d = DESIGN[it.design], now = this.g.price(it), half = now < it.price;
    const col = d.colors[it.color].name;
    const c = comps(it, this.g.s.trends);
    const kind = d.model === 'tank' ? 'Tank top' : { babytee: 'Baby tee', longsleeve: 'Long sleeve', ziphoodie: 'Zip-up', buttonup: 'Button-up', bowling: 'Camp shirt', trucker: 'Jacket', bomber: 'Jacket', puffer: 'Puffer', lowtop: 'Low-top shoes', hightop: 'High-tops', runner: 'Sneakers', boot: 'Boots', flapbag: 'Shoulder bag', baggy: 'Wide pants', sweats: 'Track pants' }[d.model as string] ?? cap(d.model);
    const lo = Math.min(...c.sold, now), hi = Math.max(...c.sold, now), at = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
    const stamp = o.fresh && d.tier === 'grail' ? '<div class="stamp">GRAIL</div>' : o.fresh && d.tier === 'hype' ? '<div class="stamp hype">HEAT</div>' : '';
    const body = o.read
      ? `<div class="label"><img alt="${brandName(it)} label" src="${drawLabel(it).toDataURL()}"></div>
        <h2>${brandName(it)} ${d.name}</h2><p class="sub">${[col !== 'Stock' && col, d.era].filter(Boolean).join(', ')}</p>
        <ul><li><span>Condition</span><b>${it.cond}${it.flaw ? `. ${FLAW_TEXT[it.flaw]}` : ''}</b></li><li><span>Size</span><b>${it.size === 'OS' ? 'One size' : it.size}</b></li><li><span>Made in</span><b>${it.made}</b></li><li><span>Fabric</span><b>${d.content}</b></li></ul>
        ${d.note ? `<p class="note">${d.note}</p>` : ''}
        ${o.comps ? `<div class="comps">Recently sold for<b>${usd(c.low)} to ${usd(c.high)}</b><div class="dots">${c.sold.map((v) => `<i style="left:${at(v)}%"></i>`).join('')}${o.own === undefined ? `<u style="left:${at(now)}%"></u>` : ''}</div></div>` : ''}`
      : `<button class="label" data-act="read"><span><kbd>R</kbd>Check the label</span></button><h2>${kind}</h2><p class="sub">${col === 'Stock' ? '' : `${col}, `}size ${it.size === 'OS' ? 'one size' : it.size}. ${CONDITION[it.cond].blurb}</p>`;
    const compBtn = o.read && !o.comps ? '<button class="plain wide" data-act="comps"><kbd>C</kbd>Look up sold prices</button>' : '';
    const acts = o.own === undefined
      ? `${compBtn}<button class="go" data-act="grab" ${this.g.full ? 'disabled' : ''}><kbd>F</kbd>${this.g.full ? 'Bag is full' : 'Put in bag'}</button><button class="plain" data-act="unlook"><kbd>Q</kbd>Put back</button>`
      : `${compBtn}<button class="plain wide" data-act="unlook">Done</button>`;
    this.slot(`<div id="card" style="--tag:${TAG_HEX[it.tag]}"><div class="top"></div><div class="in">
      <div class="price">${o.own === undefined ? `${half ? `<s>${usd(it.price)}</s>` : ''}${usd(now)}` : `<small style="margin:0">You paid</small>${usd(o.own)}`}<small>${o.own === undefined ? (half ? 'half off today' : `${it.tag} tag`) : ''}</small></div>
      ${body}<div class="acts">${acts}</div></div>${stamp}</div>`);
    if (o.fresh && d.tier === 'grail') this.root.insertAdjacentHTML('beforeend', '<div id="flash"></div>'), setTimeout(() => $('#flash')?.remove(), 1600);
  }

  // ---------- phone ----------
  phone() {
    const s = this.g.s, n = s.listings.reduce((t, l) => t + l.offers.length, 0);
    const tabs: [Tab, string, number][] = [['closet', 'Closet', 0], ['listings', 'Selling', n], ['market', 'Trends', 0], ['me', 'Me', 0]];
    const keep = $('#phone main')?.scrollTop ?? 0, same = $('#phone')?.dataset.v === this.tab + this.listing;
    this.slot(`<div id="phone" data-v="${this.tab + this.listing}" role="dialog" aria-label="Phone"><div class="screen">
      <header><h1>flipt</h1><span>${usd(s.cash)}</span><button data-act="closephone" aria-label="Close phone">✕</button></header>
      <main>${this.listing ? this.sellForm() : { closet: () => this.closet(), listings: () => this.listings(), market: () => this.market(), me: () => this.me() }[this.tab]()}</main>
      <nav>${tabs.map(([k, l, c]) => `<button data-act="tab" data-tab="${k}" class="${k === this.tab ? 'on' : ''}">${l}${c ? `<em>${c}</em>` : ''}</button>`).join('')}</nav></div></div>`);
    if (same) { $('#phone main').scrollTop = keep; $('#phone').style.animation = 'none'; }
  }
  private pic(i: Item) {
    let t = this.thumbs.get(i.uid);
    if (!t) this.thumbs.set(i.uid, (t = this.thumb(i)));
    return t;
  }
  private closet() {
    const c = this.g.s.closet;
    if (!c.length) return `<div class="empty"><b>${this.g.s.listings.length ? 'Everything is listed' : 'Nothing to sell yet'}</b><p>Pay for something at the checkout and it shows up here, ready to list.</p></div>`;
    return `<h2>Ready to list</h2>${c.map((o) => `<div class="it"><button class="pic" data-act="own" data-id="${o.item.uid}" aria-label="Look at it"><img alt="" src="${this.pic(o.item)}"></button><div><b>${brandName(o.item)} ${DESIGN[o.item.design].name}</b><small>${o.item.cond}, size ${o.item.size}</small><small>Paid ${usd(o.paid)}</small></div><button class="go" data-act="sellform" data-id="${o.item.uid}">Sell</button></div>`).join('')}`;
  }
  private ask = 0;
  startListing(uid: string | null) {
    this.listing = uid;
    const o = this.g.s.closet.find((x) => x.item.uid === uid);
    if (o) this.ask = comps(o.item, this.g.s.trends).mid;
    this.phone();
  }
  private sellForm() {
    const o = this.g.s.closet.find((x) => x.item.uid === this.listing);
    if (!o) return '';
    const c = comps(o.item, this.g.s.trends);
    return `<img class="shot" alt="" src="${this.pic(o.item)}"><h2>${brandName(o.item)} ${DESIGN[o.item.design].name}</h2>
      <p>Similar pieces sold for ${usd(c.low)} to ${usd(c.high)}. Price low to sell tonight, high if you can wait.</p>
      <div class="money">$<input id="ask" inputmode="numeric" type="number" min="1" value="${this.ask}" aria-label="Your price"></div>
      <input id="askr" type="range" min="1" max="${Math.max(5, Math.round(c.mid * 2))}" value="${this.ask}" aria-label="Your price">
      <div class="split"><span>App fee (${FEE * 100}%)</span><b id="fee"></b></div><div class="split"><span>Paid</span><b>${usd(o.paid)}</b></div><div class="split"><span>Profit if it sells</span><b id="prof"></b></div>
      <div class="acts2" style="margin-top:10px"><button class="go" data-act="post">List it</button><button class="plain" data-act="cancelsell">Cancel</button></div>`;
  }
  afterRender() { if (this.listing) this.syncAsk(this.ask); }
  private syncAsk(v: number, from = '') {
    this.ask = Math.max(0, Math.round(v || 0));
    const o = this.g.s.closet.find((x) => x.item.uid === this.listing);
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
    return `<h2>Your listings</h2>${[...L].sort((a, b) => b.offers.length - a.offers.length).map((l) => `<div class="it"><button class="pic" data-act="own" data-id="${l.item.uid}" aria-label="Look at it"><img alt="" src="${this.pic(l.item)}"></button>
      <div><b>${brandName(l.item)} ${DESIGN[l.item.design].name}</b><small>${l.views} views, ${l.likes} likes. Listed ${age(l)}</small><small>Paid ${usd(l.paid)}</small></div>
      <div><div class="amt">${usd(l.price)}</div><button class="plain" style="padding:0 10px;font-size:13px;margin-top:4px" data-act="unlist" data-id="${l.item.uid}">Edit</button></div></div>
      ${l.offers.map((o) => this.offer(l, o)).join('')}`).join('')}`;
  }
  private offer(l: Listing, o: Offer) {
    const ids = `data-id="${l.item.uid}" data-offer="${o.id}"`;
    return `<div class="offer"><strong>@${o.buyer}</strong>${o.msg}${this.countering === o.id
      ? `<div><label class="money">$<input id="ctr" type="number" inputmode="numeric" value="${Math.round((o.amount + l.price) / 2)}" aria-label="Your counter"></label><button class="go" style="flex:none" data-act="sendcounter" ${ids}>Send</button></div>`
      : `<div><button class="go" data-act="accept" ${ids}>Take ${usd(o.amount)}</button><button class="alt" data-act="counter" ${ids} ${o.final ? 'disabled' : ''}>Counter</button><button class="plain" data-act="decline" ${ids}>No</button></div>`}</div>`;
  }
  counter(id: string | null) { this.countering = id; this.phone(); $<HTMLInputElement>('#ctr')?.select(); }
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

  // ---------- receipts ----------
  checkout() {
    const s = this.g.s, total = this.g.total, short = total > s.cash, up = this.g.nextBag;
    const lines = s.bag.map(({ item: i }) => { const n = this.g.price(i); const known = s.read.includes(i.uid); return `<div class="line"><div>${known ? `${brandName(i)} ${DESIGN[i.design].name}` : `${cap(i.tag)} tag, size ${i.size}`}<small>${n < i.price ? `was ${usd(i.price)}` : i.cond}</small></div><b>${usd(n)}</b><button class="plain" data-act="unbag" data-id="${i.uid}">Put back</button></div>`; }).join('');
    this.slot(`<div class="veil"><div class="receipt"><h2>Second Chances</h2><p>${s.bag.length ? 'All sales final. No refunds, no exceptions.' : 'Nothing in your bag yet. Take your time.'}</p>
      ${s.bag.length ? `<div class="lines">${lines}</div><div class="total"><span>Total</span><span class="${short ? 'down' : ''}">${usd(total)}</span></div>` : ''}
      ${short ? `<p class="down">You have ${usd(s.cash)}. Something has to go back.</p>` : ''}
      <div class="acts2">${s.bag.length ? `<button class="go" data-act="pay" ${short ? 'disabled' : ''}>Pay ${usd(total)}</button>` : ''}<button class="plain" data-act="closemodal">Keep looking</button></div>
      ${up ? `<div class="offerbag"><span><b>${up.name}</b>Carry ${up.capacity} pieces instead of ${s.capacity}</span><button class="alt" data-act="upgrade" ${s.cash < up.price ? 'disabled' : ''}>${usd(up.price)}</button></div>` : ''}</div></div>`);
  }
  leave() {
    const n = this.g.s.bag.length;
    this.slot(`<div class="veil"><div class="receipt"><h2>Call it a day?</h2><p>${n ? `You still have ${n} unpaid ${n > 1 ? 'pieces' : 'piece'} in your bag. They go back on the rack if you leave.` : 'New stock goes out overnight and your listings keep running.'}</p>
      <div class="acts2"><button class="go" data-act="sleep">Head home</button><button class="plain" data-act="closemodal">Stay</button></div></div></div>`);
  }
  morning(r: { events: MarketEvent[]; broke: boolean }) {
    const s = this.g.s, sold = r.events.filter((e) => e.kind === 'sold'), offers = r.events.filter((e) => e.kind === 'offer'), n = s.news, c = saleColor(s.day);
    const made = sold.reduce((t, e) => t + (e.kind === 'sold' ? payout(e.amount) : 0), 0);
    this.slot(`<div class="veil"><div class="receipt"><h2>Day ${s.day}</h2><p>${cap(c)} tags are half off today.${n ? ` ${BRANDS[n.brand].name} is ${n.up ? 'heating up' : 'cooling off'}.` : ''}</p>
      ${r.events.length ? `<div class="lines">${sold.map((e) => (e.kind === 'sold' ? `<div class="line"><div>${DESIGN[e.listing.item.design].name}<small>sold to @${e.buyer}</small></div><b class="up">+${usd(payout(e.amount))}</b></div>` : '')).join('')}${offers.length ? `<div class="line"><div>${offers.length} new offer${offers.length > 1 ? 's' : ''}<small>waiting on your phone</small></div></div>` : ''}</div>${made ? `<div class="total"><span>Overnight</span><span class="up">+${usd(Math.round(made * 100) / 100)}</span></div>` : ''}` : `<p>${s.listings.length ? 'Quiet night. No bites on your listings.' : 'Your shop is empty. List something and it can sell while you sleep.'}</p>`}
      ${r.broke ? '<p>You found $15 in an old coat. Lucky.</p>' : ''}
      <div class="acts2" style="margin-top:12px"><button class="go" data-act="morning">Back to the racks</button></div></div></div>`);
  }

  title(day: number | null, touch: boolean) {
    this.slot(`<div id="title"><h1>Grail<br>Hunt</h1><p>Forty dollars, one thrift store, and somewhere between the family reunion tees there might be a Chrome Hearts long sleeve.</p>
      <div id="load"><i></i></div><div class="acts2" id="start" hidden><button class="go" data-act="start">${day ? `Continue, day ${day}` : 'Start thrifting'}</button>${day ? '<button class="plain" data-act="fresh">New game</button>' : ''}</div>
      <p class="keys">${touch ? 'Drag on the left to walk and on the right to look. Tap to dig in.' : 'WASD to walk, mouse to look, E to dig in, P for your phone.'}</p></div>`);
  }
  progress(k: number) { const i = $('#load i'); if (i) i.style.width = `${Math.round(k * 100)}%`; }
  ready() { const l = $('#load'); if (l) l.hidden = true; const s = $('#start'); if (s) s.hidden = false; }
}
