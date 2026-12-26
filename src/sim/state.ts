import LAYOUT from '../data/layout.json';
import { DESIGN } from '../data/catalog';
import type { Item } from '../data/item';
import type { Section } from '../data/types';
import { counterOffer, newTrends, payout, stepTrends, tickListing, type Listing, type MarketEvent, type Offer, type Trends } from './market';
import { Rng } from './rng';
import { BIN_SECTIONS, priceToday, rollCase, rollFor } from './stock';

export interface Owned { item: Item; paid: number; day: number }
export interface Save {
  v: 1;
  seed: number;
  day: number;
  cash: number;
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
  stats: { spent: number; earned: number; sold: number; bought: number; grails: number; best?: { name: string; profit: number } };
}
export const BAGS = [
  { capacity: 10, price: 30, name: 'Big blue tote' },
  { capacity: 16, price: 120, name: 'Rolling cart' },
];
const KEY = 'grail-hunt-save';
const r2 = (n: number) => Math.round(n * 100) / 100;

export interface Container { id: string; kind: 'rack' | 'bin' | 'shelf' | 'case'; slots: number; sections: Section[]; price?: number; fill: number }
export const CONTAINERS: Container[] = [
  ...LAYOUT.racks.map((r): Container => ({ id: r.id, kind: 'rack', slots: r.slots, sections: [r.section as Section], fill: 0.95 })),
  ...LAYOUT.bins.map((b): Container => ({ id: b.id, kind: 'bin', slots: b.slots, sections: BIN_SECTIONS, price: b.price, fill: 1 })),
  ...LAYOUT.shelves.map((s): Container => ({ id: s.id, kind: 'shelf', slots: s.levels.length * s.per, sections: [s.kind as Section], fill: 0.72 })),
  { id: LAYOUT.case.id, kind: 'case', slots: LAYOUT.case.slots, sections: [], fill: 1 },
];

export class Game {
  s: Save;
  rng: Rng;
  constructor(save?: Save) {
    this.s = save ?? Game.fresh();
    this.rng = new Rng((this.s.seed ^ (this.s.day * 7919)) + this.s.stats.bought * 31);
  }
  static fresh(seed = Math.floor(Math.random() * 1e9)): Save {
    const r = new Rng(seed);
    const s: Save = { v: 1, seed, day: 1, cash: 40, capacity: 6, stock: {}, bag: [], closet: [], listings: [], trends: newTrends(r), read: [], stats: { spent: 0, earned: 0, sold: 0, bought: 0, grails: 0 } };
    for (const c of CONTAINERS) s.stock[c.id] = Array.from({ length: c.slots }, () => (r.chance(c.fill) ? Game.roll(c, r) : null));
    return s;
  }
  static roll(c: Container, r: Rng) {
    return c.kind === 'case' ? rollCase(r) : rollFor(r, c.sections, { price: c.price });
  }
  static load(): Save | undefined {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
      if (s?.v !== 1 || !CONTAINERS.every((c) => Array.isArray(s.stock?.[c.id]))) return;
      // a design that no longer exists would break the shop, so drop those pieces
      const ok = (i: Item | null) => (i && DESIGN[i.design] ? i : null);
      for (const k of Object.keys(s.stock)) s.stock[k] = s.stock[k].map(ok);
      // a container that changed size since the save gets fresh stock
      const r = new Rng(s.seed + s.day);
      for (const c of CONTAINERS) if (s.stock[c.id].length !== c.slots) s.stock[c.id] = Array.from({ length: c.slots }, () => (r.chance(c.fill) ? Game.roll(c, r) : null));
      s.bag = s.bag.filter((b) => ok(b.item) && b.slot < (s.stock[b.from]?.length ?? 0));
      s.closet = s.closet.filter((b) => ok(b.item));
      s.listings = s.listings.filter((b) => ok(b.item));
      return s;
    } catch {
      return;
    }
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
    this.s.stock[b.from][b.slot] = b.item;
    return b;
  }
  get total() { return r2(this.s.bag.reduce((t, b) => t + this.price(b.item), 0)); }
  checkout() {
    const total = this.total;
    if (!this.s.bag.length || total > this.s.cash) return false;
    for (const { item } of this.s.bag) {
      this.s.closet.unshift({ item, paid: this.price(item), day: this.s.day });
      this.s.stats.bought++;
      if (DESIGN[item.design].tier === 'grail') this.s.stats.grails++;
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

  // ---- selling ----
  list(uid: string, price: number) {
    const k = this.s.closet.findIndex((o) => o.item.uid === uid);
    if (k < 0 || !(price >= 1)) return false;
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
    for (const c of CONTAINERS) s.stock[c.id] = s.stock[c.id].map((i) => {
      const stays = i && this.rng.chance(c.kind === 'case' ? 0.7 : 0.42);
      return stays ? i : this.rng.chance(c.fill) ? Game.roll(c, this.rng) : null;
    });
    s.read = s.read.filter((u) => Object.values(s.stock).some((a) => a.some((i) => i?.uid === u)));
    // never let anyone get completely stuck
    const broke = s.cash < 5 && !s.closet.length && !s.listings.length;
    if (broke) s.cash = r2(s.cash + 15);
    return { events, broke };
  }
}
