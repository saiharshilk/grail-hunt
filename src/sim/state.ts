import { BRANDS } from '../data/brands';
import { DESIGN } from '../data/catalog';
import { CONDITION, FLAW_TEXT, rarityOf, TAG_HEX, type Item } from '../data/item';
import { CONTAINERS, containersOf, SHOP, SHOPS, type Container } from '../data/shops';
import { arrange, GOALS, progress, type Goal, type Rails } from './home';
import { counterOffer, newTrends, payout, stepTrends, tickListing, type Listing, type MarketEvent, type Offer, type Trends } from './market';
import { Rng } from './rng';
import { crowd, priceToday, roll } from './stock';

export interface Owned { item: Item; paid: number; day: number; /** hangs at home and is not for sale */ keep?: boolean }
export interface Save {
  v: 1;
  seed: number;
  day: number;
  cash: number;
  /** the store you are in */
  at: string;
  capacity: number;
  stock: Record<string, (Item | null)[]>;
  /** in hand, not paid for yet */
  bag: { item: Item; from: string; slot: number }[];
  closet: Owned[];
  listings: Listing[];
  trends: Trends;
  news?: { brand: string; up: boolean };
  /** uids whose label has been read */
  read: string[];
  /** every design whose label has ever been read */
  found: string[];
  /** uids pulled out of a bin but not looked at yet */
  loose: string[];
  /** collections finished and paid out */
  goals: string[];
  stats: { spent: number; earned: number; sold: number; bought: number; grails: number; best?: { name: string; profit: number } };
}
export const BAGS = [
  { capacity: 10, price: 60, name: 'Big blue tote' },
  { capacity: 16, price: 250, name: 'Rolling cart' },
];
const KEY = 'grail-hunt-save';
const r2 = (n: number) => Math.round(n * 100) / 100;

export { CONTAINERS, type Container };

const num = (v: unknown, or: number, lo = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, v) : or);
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []) as T[];
const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
/** An item from a save, or null when it cannot be drawn or sold any more. */
function piece(i: Item | null | undefined): Item | null {
  const d = i && typeof i === 'object' ? DESIGN[i.design] : undefined;
  if (!i || !d || typeof i.uid !== 'string' || !BRANDS[i.brand] || !CONDITION[i.cond]) return null;
  return {
    ...i, color: Math.floor(num(i.color, 0)) % d.colors.length, seed: Math.floor(num(i.seed, 1)), price: num(i.price, 4.99, 0.01), tag: TAG_HEX[i.tag] ? i.tag : 'white',
    size: String(i.size ?? 'M'), made: String(i.made ?? ''), flaw: i.flaw && FLAW_TEXT[i.flaw] ? i.flaw : undefined,
  };
}
/**
 * Saves outlive versions of the game, so nothing in one is trusted: broken parts are
 * replaced and good parts kept. Only something that is not a save at all is refused.
 */
export function repair(x: unknown): Save | undefined {
  const o = x as Partial<Save> | null;
  if (!o || typeof o !== 'object' || o.v !== 1) return;
  const seed = Math.floor(num(o.seed, 1)), day = Math.max(1, Math.floor(num(o.day, 1))), r = new Rng(seed + day);
  const seen = new Set<string>();
  /** the same piece must never exist twice */
  const once = (i: Item | null) => (i && !seen.has(i.uid) ? (seen.add(i.uid), i) : null);
  const closet = list<Owned>(o.closet).flatMap((c) => { const item = once(piece(c.item)); return item ? [{ item, paid: num(c.paid, 0), day: num(c.day, day), ...(c.keep === true ? { keep: true } : {}) }] : []; });
  const listings = list<Listing>(o.listings).flatMap((l) => {
    const item = once(piece(l.item));
    if (!item) return [];
    const offers = list<Offer>(l.offers).filter((f) => num(f.amount, 0) > 0 && num(f.max, 0) > 0 && typeof f.id === 'string' && typeof f.buyer === 'string' && typeof f.msg === 'string');
    return [{ item, paid: num(l.paid, 0), price: num(l.price, 10, 1), day: num(l.day, day), views: num(l.views, 0), likes: num(l.likes, 0), offers }];
  });
  const old = (o.stock && typeof o.stock === 'object' ? o.stock : {}) as Record<string, unknown>;
  const stock: Save['stock'] = {};
  for (const c of CONTAINERS) {
    const a = old[c.id];
    stock[c.id] = Array.isArray(a) && a.length === c.slots ? a.map((i) => once(piece(i))) : Array.from({ length: c.slots }, () => (r.chance(c.fill) ? roll(r, c) : null));
  }
  // bag pieces go back to an empty slot on checkout regret, so they need one that exists
  const bag = list<Save['bag'][number]>(o.bag).flatMap((b) => { const item = stock[b.from] && b.slot >= 0 && b.slot < stock[b.from].length && !stock[b.from][b.slot] ? once(piece(b.item)) : null; return item ? [{ item, from: b.from, slot: b.slot }] : []; });
  const fresh = newTrends(r), t = (o.trends && typeof o.trends === 'object' ? o.trends : {}) as Trends;
  for (const k of Object.keys(fresh)) fresh[k] = Math.min(1.6, num(t[k], fresh[k], 0.65));
  const st = (o.stats && typeof o.stats === 'object' ? o.stats : {}) as Partial<Save['stats']>;
  return {
    v: 1, seed, day, cash: r2(num(o.cash, 40)), at: SHOP[o.at as string] ? o.at! : 'second', capacity: [6, ...BAGS.map((b) => b.capacity)].includes(o.capacity as number) ? o.capacity! : 6, stock, bag, closet, listings, trends: fresh,
    news: o.news && BRANDS[o.news.brand] ? { brand: o.news.brand, up: !!o.news.up } : undefined, read: words(o.read), found: [...new Set(Array.isArray(o.found) ? words(o.found) : [...closet, ...listings].map((c) => c.item.design))].filter((d) => DESIGN[d]), loose: words(o.loose), goals: [...new Set(words(o.goals))].filter((g) => GOALS.some((x) => x.id === g)),
    stats: { spent: num(st.spent, 0), earned: num(st.earned, 0), sold: num(st.sold, 0), bought: num(st.bought, 0), grails: num(st.grails, 0), best: st.best && typeof st.best.name === 'string' ? { name: st.best.name, profit: typeof st.best.profit === 'number' ? st.best.profit : 0 } : undefined },
  };
}

export class Game {
  s: Save;
  rng: Rng;
  constructor(save?: Save) {
    this.s = save ?? Game.fresh();
    this.rng = new Rng((this.s.seed ^ (this.s.day * 7919)) + this.s.stats.bought * 31);
  }
  static fresh(seed = Math.floor(Math.random() * 1e9)): Save {
    const r = new Rng(seed);
    const s: Save = { v: 1, seed, day: 1, cash: 40, at: 'second', capacity: 6, stock: {}, bag: [], closet: [], listings: [], trends: newTrends(r), read: [], found: [], loose: [], goals: [], stats: { spent: 0, earned: 0, sold: 0, bought: 0, grails: 0 } };
    for (const { id } of SHOPS) { const mix = crowd(id, {}); for (const c of containersOf(id)) s.stock[c.id] = Array.from({ length: c.slots }, () => (r.chance(c.fill) ? mix.add(roll(r, c, mix.odds)) : null)); }
    return s;
  }
  static load(): Save | undefined {
    try {
      return repair(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    } catch {
      return;
    }
  }
  static forget() {
    try { localStorage.removeItem(KEY); } catch { /* nothing stored anyway */ }
  }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private mode: play on without saving */ }
  }

  // ---- in the store ----
  get full() { return this.s.bag.length >= this.s.capacity; }
  price(i: Item) { return priceToday(i, this.s.day); }
  take(from: string, slot: number): Item | null {
    const item = this.s.stock[from]?.[slot];
    if (!item || this.full) return null;
    this.s.stock[from][slot] = null;
    this.s.bag.push({ item, from, slot });
    return item;
  }
  putBack(uid: string) {
    const k = this.s.bag.findIndex((b) => b.item.uid === uid);
    if (k < 0) return null;
    const [b] = this.s.bag.splice(k, 1);
    const shelf = this.s.stock[b.from];
    if (shelf[b.slot]) b.slot = shelf.indexOf(null); // someone else's spot now: use any free one
    if (b.slot >= 0) shelf[b.slot] = b.item;
    return b;
  }
  get total() { return r2(this.s.bag.reduce((t, b) => t + this.price(b.item), 0)); }
  checkout() {
    const total = this.total;
    if (!this.s.bag.length || total > this.s.cash) return false;
    for (const { item } of this.s.bag) {
      this.s.closet.unshift({ item, paid: this.price(item), day: this.s.day });
      this.s.stats.bought++;
      if (rarityOf(DESIGN[item.design]) === 'grail') this.s.stats.grails++;
    }
    this.s.cash = r2(this.s.cash - total);
    this.s.stats.spent = r2(this.s.stats.spent + total);
    this.s.bag = [];
    return true;
  }
  get nextBag() { return BAGS.find((b) => b.capacity > this.s.capacity); }
  upgradeBag() {
    const b = this.nextBag;
    if (!b || this.s.cash < b.price) return false;
    this.s.cash = r2(this.s.cash - b.price);
    this.s.capacity = b.capacity;
    return true;
  }

  // ---- home ----
  /** what hangs where at home. Worked out from the closet, so it is never saved */
  rails: Rails = {};
  get kept() { return this.s.closet.filter((o) => o.keep).map((o) => o.item); }
  hang() { this.rails = arrange(this.kept).rails; }
  /** A rack, in a store or at home. */
  shelf(id: string): (Item | null)[] { return this.s.stock[id] ?? this.rails[id] ?? []; }
  /** Keep a piece, or put it back with the things to sell. Returns any collections that finishes, or null when there is no room. */
  keep(uid: string, on = true): Goal[] | null {
    const o = this.s.closet.find((x) => x.item.uid === uid);
    if (!o) return null;
    if (!on) { delete o.keep; return []; }
    if (o.keep) return [];
    if (arrange([...this.kept, o.item]).left.length) return null;
    o.keep = true;
    const done = GOALS.filter((g) => !this.s.goals.includes(g.id) && progress(g, this.kept) >= g.need);
    for (const g of done) { this.s.goals.push(g.id); this.s.cash = r2(this.s.cash + g.pays); }
    return done;
  }

  // ---- selling ----
  list(uid: string, price: number) {
    const k = this.s.closet.findIndex((o) => o.item.uid === uid);
    if (k < 0 || !(price >= 1) || this.s.closet[k].keep) return false;
    const [o] = this.s.closet.splice(k, 1);
    this.s.listings.unshift({ item: o.item, paid: o.paid, price: Math.round(price), day: this.s.day, views: 0, likes: 0, offers: [] });
    return true;
  }
  unlist(uid: string) {
    const k = this.s.listings.findIndex((l) => l.item.uid === uid);
    if (k < 0) return;
    const [l] = this.s.listings.splice(k, 1);
    this.s.closet.unshift({ item: l.item, paid: l.paid, day: this.s.day });
  }
  reprice(uid: string, price: number) {
    const l = this.s.listings.find((x) => x.item.uid === uid);
    if (l && price >= 1) l.price = Math.round(price);
  }
  sell(l: Listing, amount: number) {
    const k = this.s.listings.indexOf(l);
    if (k < 0) return 0;
    this.s.listings.splice(k, 1);
    const got = payout(amount);
    const profit = r2(got - l.paid);
    const st = this.s.stats;
    this.s.cash = r2(this.s.cash + got);
    st.earned = r2(st.earned + got);
    st.sold++;
    if (!st.best || profit > st.best.profit) st.best = { name: DESIGN[l.item.design].name, profit };
    return got;
  }
  accept(l: Listing, o: Offer) { return this.sell(l, o.amount); }
  decline(l: Listing, o: Offer) { l.offers = l.offers.filter((x) => x !== o); }
  counter(l: Listing, o: Offer, ask: number) {
    const res = counterOffer(o, ask, this.rng);
    if (res.ok) this.sell(l, res.amount);
    else if (res.gone) this.decline(l, o);
    return res;
  }
  /** Let the app run for a while. Sales pay out as they happen. */
  tick(n = 1): MarketEvent[] {
    const out: MarketEvent[] = [];
    for (let i = 0; i < n; i++) for (const l of [...this.s.listings]) {
      if (!this.s.listings.includes(l)) continue;
      const e = tickListing(l, this.s.trends, this.s.day, this.rng);
      if (!e) continue;
      if (e.kind === 'sold') this.sell(l, e.amount);
      out.push(e);
    }
    return out;
  }

  /** Take the bus. Anything not paid for stays behind. */
  travel(id: string) {
    const to = SHOP[id];
    if (!to || id === this.s.at || this.s.cash < to.fare) return false;
    for (const b of [...this.s.bag]) this.putBack(b.item.uid);
    this.s.cash = r2(this.s.cash - to.fare);
    this.s.at = id;
    return true;
  }

  // ---- the day ----
  endDay() {
    for (const b of [...this.s.bag]) this.putBack(b.item.uid);
    const events = this.tick(14);
    const s = this.s;
    s.day++;
    this.rng = new Rng((s.seed ^ (s.day * 7919)) + s.stats.bought * 31);
    for (const l of s.listings) l.offers = l.offers.filter((o) => s.day - o.day <= 2);
    const t = stepTrends(s.trends, this.rng);
    s.trends = t.trends;
    s.news = t.news;
    // first decide what stays, so the new pieces fit in around it
    for (const c of CONTAINERS) s.stock[c.id] = s.stock[c.id].map((i) => (i && this.rng.chance(c.kind === 'case' ? 0.7 : 0.42) ? i : null));
    for (const { id } of SHOPS) { const mix = crowd(id, s.stock); for (const c of containersOf(id)) s.stock[c.id] = s.stock[c.id].map((i) => i ?? (this.rng.chance(c.fill) ? mix.add(roll(this.rng, c, mix.odds)) : null)); }
    const here = new Set(Object.values(s.stock).flatMap((a) => a.map((i) => i?.uid)));
    s.read = s.read.filter((u) => here.has(u));
    s.loose = s.loose.filter((u) => here.has(u));
    // never let anyone get completely stuck
    const broke = s.cash < 5 && !s.closet.length && !s.listings.length;
    if (broke) s.cash = r2(s.cash + 15);
    return { events, broke };
  }
}
