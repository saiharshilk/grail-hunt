import { describe, expect, it } from 'vitest';
import { BRANDS } from '../src/data/brands';
import { CATALOG, DESIGN, SECTION } from '../src/data/catalog';
import SIGNS from '../src/data/signs.json';
import { counterOffer, payout, worth } from '../src/sim/market';
import { containersOf, SHOPS } from '../src/data/shops';
import { Rng } from '../src/sim/rng';
import { CONTAINERS, Game, type Save } from '../src/sim/state';
import { rarityOf } from '../src/data/item';
import { perDay, priceToday, saleColor } from '../src/sim/stock';

const inStore = (shop: string, s: Save) => containersOf(shop).flatMap((c) => s.stock[c.id]);

describe('catalogue', () => {
  it('has unique ids, real brands and sane values', () => {
    expect(new Set(CATALOG.map((d) => d.id)).size).toBe(CATALOG.length);
    for (const d of CATALOG) {
      expect(d.brands.length, d.id).toBeGreaterThan(0);
      for (const b of d.brands) expect(BRANDS[b], `${d.id}: ${b}`).toBeTruthy();
      expect(d.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c.a)), d.id).toBe(true);
      expect(d.value).toBeGreaterThan(0);
      expect(SECTION[d.model]).toBeTruthy();
    }
  });
  it('uses every brand', () => {
    const used = new Set(CATALOG.flatMap((d) => d.brands));
    expect(Object.keys(BRANDS).filter((b) => !used.has(b))).toEqual([]);
  });
  it('fits the sign atlas', () => expect(SIGNS.length).toBeLessThanOrEqual(32));
});

describe('stock', () => {
  it('is mostly junk with the odd grail', () => {
    const n = { filler: 0, mid: 0, hype: 0, grail: 0 };
    for (let s = 1; s <= 60; s++) for (const c of containersOf('second')) if (c.kind !== 'case') for (const i of Game.fresh(s).stock[c.id]) if (i) n[DESIGN[i.design].tier]++;
    const all = n.filler + n.mid + n.hype + n.grail;
    expect(n.filler / all).toBeGreaterThan(0.68);
    expect(n.hype / all).toBeLessThan(0.06);
    expect(n.grail / all).toBeGreaterThan(0.002);
    expect(n.grail / all).toBeLessThan(0.015);
  });
  it('halves today’s tag colour', () => {
    const i = Object.values(Game.fresh(3).stock).flat().find((x) => x)!;
    expect(priceToday({ ...i, tag: saleColor(1), price: 9.99 }, 1)).toBe(5);
    expect(new Set([1, 2, 3, 4, 5].map(saleColor)).size).toBe(5);
  });
});

const grab = (g: Game) => {
  const c = CONTAINERS.find((x) => x.kind === 'bin')!;
  const k = g.s.stock[c.id].findIndex(Boolean);
  return { c, k, item: g.take(c.id, k)! };
};
describe('a trip to the shop', () => {
  it('takes, puts back, pays and respects the bag size', () => {
    const g = new Game(Game.fresh(5));
    const { c, k, item } = grab(g);
    expect(g.s.stock[c.id][k]).toBeNull();
    g.putBack(item.uid);
    expect(g.s.stock[c.id][k]).toBe(item);
    for (let i = 0; i < 9; i++) grab(g);
    expect(g.s.bag.length).toBe(6);
    const total = g.total;
    expect(g.checkout()).toBe(true);
    expect(g.s.cash).toBeCloseTo(40 - total, 2);
    expect(g.s.closet.length).toBe(6);
  });
  it('refuses a sale you cannot afford', () => {
    const g = new Game(Game.fresh(5));
    grab(g);
    g.s.cash = 0.5;
    expect(g.checkout()).toBe(false);
    expect(g.s.bag.length).toBe(1);
  });
  it('returns unpaid pieces to the rack overnight and restocks', () => {
    const g = new Game(Game.fresh(5));
    grab(g);
    const before = JSON.stringify(g.s.stock);
    g.endDay();
    expect(g.s.bag.length).toBe(0);
    expect(g.s.day).toBe(2);
    expect(JSON.stringify(g.s.stock)).not.toBe(before);
  });
  it('bails you out when you have nothing left', () => {
    const g = new Game(Game.fresh(5));
    g.s.cash = 1;
    expect(g.endDay().broke).toBe(true);
    expect(g.s.cash).toBe(16);
  });
});

describe('selling', () => {
  const setup = (mult: number, seed: number) => {
    const g = new Game(Game.fresh(seed));
    const item = { ...Object.values(g.s.stock).flat().find((i) => i && DESIGN[i.design].tier === 'mid')! };
    g.s.closet.push({ item, paid: 8, day: 1 });
    const w = worth(item, g.s.trends);
    g.list(item.uid, w * mult);
    return { g, w };
  };
  const soldBy = (mult: number, days: number) => {
    let n = 0;
    for (let s = 1; s <= 80; s++) {
      const { g } = setup(mult, s);
      for (let d = 0; d < days; d++) g.endDay();
      n += g.s.stats.sold;
    }
    return n / 80;
  };
  it('moves fairly priced pieces and leaves greedy ones sitting', () => {
    const cheap = soldBy(0.7, 3), fair = soldBy(1, 3), greedy = soldBy(1.8, 3);
    expect(cheap).toBeGreaterThan(fair);
    expect(fair).toBeGreaterThan(0.35);
    expect(greedy).toBeLessThan(0.08);
  });
  it('pays out minus the fee', () => {
    const { g } = setup(1, 4);
    const l = g.s.listings[0];
    const cash = g.s.cash;
    g.sell(l, 50);
    expect(g.s.cash).toBeCloseTo(cash + payout(50), 2);
    expect(g.s.stats.best!.profit).toBe(37);
  });
  it('handles counters', () => {
    const o = () => ({ id: 'a', buyer: 'x', amount: 40, max: 50, msg: '', day: 1 });
    const r = new Rng(1);
    expect(counterOffer(o(), 49, r).ok).toBe(true);
    const a = o();
    expect(counterOffer(a, 60, r)).toMatchObject({ ok: false, gone: false });
    expect(a.amount).toBe(49);
    expect(counterOffer(a, 60, r)).toMatchObject({ ok: false, gone: true });
    expect(counterOffer(o(), 90, r)).toMatchObject({ ok: false, gone: true });
  });
  it('lets a sensible player grow the bankroll', () => {
    // buys anything where comps clear twice the sticker, lists at market
    let up = 0;
    for (let s = 1; s <= 30; s++) {
      const g = new Game(Game.fresh(s * 13));
      for (let d = 0; d < 6; d++) {
        for (const c of CONTAINERS) g.s.stock[c.id].forEach((i, k) => {
          if (i && worth(i, g.s.trends) > g.price(i) * 2.2 + 6 && g.total + g.price(i) <= g.s.cash) g.take(c.id, k);
        });
        g.checkout();
        for (const o of [...g.s.closet]) g.list(o.item.uid, worth(o.item, g.s.trends));
        g.endDay();
        for (const l of [...g.s.listings]) { const best = l.offers.sort((a, b) => b.amount - a.amount)[0]; if (best && best.amount > l.price * 0.8) g.accept(l, best); }
      }
      if (g.s.cash > 80) up++;
    }
    expect(up).toBeGreaterThan(24);
  });
  it('never lets one label take over the shop', () => {
    for (let k = 0; k < 30; k++) {
      const n: Record<string, number> = {};
      for (const i of inStore('second', Game.fresh(k * 31 + 2))) if (i && DESIGN[i.design].tier !== 'filler') n[i.brand] = (n[i.brand] ?? 0) + 1;
      expect(Math.max(...Object.values(n)), JSON.stringify(n)).toBeLessThanOrEqual(7);
    }
  });
  it('makes every rarity as rare as it says', () => {
    const N = 250, seen: Record<string, number> = {};
    for (let k = 0; k < N; k++) for (const i of inStore('second', Game.fresh(k * 613 + 9))) if (i) seen[i.design] = (seen[i.design] ?? 0) + 1;
    const group = (r: string) => CATALOG.filter((d) => rarityOf(d) === r), mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
    const total = (r: string) => group(r).reduce((t, d) => t + perDay(d), 0);
    for (const r of ['common', 'rare', 'epic', 'legendary']) {
      // what the guide prints is what the racks do
      const real = group(r).reduce((t, d) => t + (seen[d.id] ?? 0), 0) / N;
      expect(real / total(r), `${r}: ${real} against ${total(r)}`).toBeGreaterThan(0.85);
      expect(real / total(r), `${r}: ${real} against ${total(r)}`).toBeLessThan(1.15);
    }
    // a typical piece gets scarcer with every step up, and nothing is out of reach
    const typical = ['common', 'rare', 'epic', 'legendary', 'grail'].map((r) => mid(group(r).map((d) => perDay(d))));
    for (let i = 1; i < typical.length; i++) expect(typical[i], typical.join(' > ')).toBeLessThan(typical[i - 1]);
    // no single rare or epic piece is everywhere
    expect(Math.max(...group('rare').map((d) => perDay(d)))).toBeLessThan(0.8);
    expect(Math.max(...group('epic').map((d) => perDay(d)))).toBeLessThan(0.2);
    expect(Math.min(...CATALOG.map((d) => perDay(d)))).toBeGreaterThan(0.0003);
  });
  it('gives every store its own character', () => {
    const N = 60, n: Record<string, Record<string, number>> = {}, ask: Record<string, number[]> = {}, brands: Record<string, Set<string>> = {};
    for (let k = 0; k < N; k++) {
      const s = Game.fresh(k * 97 + 4);
      for (const { id } of SHOPS) for (const i of inStore(id, s)) if (i) {
        const d = DESIGN[i.design], r = rarityOf(d);
        (n[id] ??= {})[r] = (n[id][r] ?? 0) + 1 / N;
        if (r !== 'common') (ask[id] ??= []).push(i.price / d.value);
        if (r === 'grail') (brands[id] ??= new Set()).add(d.brands[0]);
      }
    }
    const named = (id: string) => (n[id].epic ?? 0) + (n[id].legendary ?? 0) + (n[id].grail ?? 0), mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
    // cheap bins almost never pay off, the boutique always has something and charges for it
    expect(named('outlet')).toBeLessThan(1.2);
    expect(named('encore')).toBeGreaterThan(40);
    expect(n.encore.common ?? 0).toBe(0);
    expect(mid(ask.outlet)).toBeLessThan(0.1);
    expect(mid(ask.second)).toBeLessThan(mid(ask.rewind));
    expect(mid(ask.rewind)).toBeLessThan(mid(ask.encore));
    // and they hunt different grails
    expect(brands.encore.has('hermes') || brands.encore.has('chanel') || brands.encore.has('dior')).toBe(true);
    expect([...brands.rewind].some((b) => ['hermes', 'chanel', 'dior'].includes(b))).toBe(false);
    expect([...brands.sole].every((b) => ['nike', 'offwhite', 'cactusjack', 'ovo', 'jordan', 'vans'].includes(b))).toBe(true);
    const only = (id: string, list: string) => [...(brands[id] ?? [])].filter((b) => !list.split(' ').includes(b));
    expect(only('summit', 'moncler stoneisland supreme descente')).toEqual([]);
    expect(only('kura', 'undercover numbernine yohji issey junya kapital visvim humanmade sacai mastermind acne')).toEqual([]);
    // nobody at the church looks anything up
    expect(mid(ask.rummage)).toBeLessThan(mid(ask.second));
    expect(named('rummage')).toBeLessThan(2);
    // every piece can be found somewhere, and the case and shelves are never short of candidates
    expect(CATALOG.filter((d) => !SHOPS.some((s) => perDay(d, s.id) > 0))).toEqual([]);
  });
  it('charges the bus fare and leaves unpaid things behind', () => {
    const g = new Game(Game.fresh(5)), c = containersOf('second')[0], k = g.s.stock[c.id].findIndex(Boolean);
    g.take(c.id, k);
    expect(g.travel('encore')).toBe(true);
    expect([g.s.at, g.s.cash, g.s.bag.length]).toEqual(['encore', 35, 0]);
    expect(g.s.stock[c.id][k]).toBeTruthy();
    expect(g.travel('encore')).toBe(false);
    g.s.cash = 1;
    expect(g.travel('rewind')).toBe(false);
    // there is always a way back
    expect(g.travel('second')).toBe(true);
    const firm = inStore('encore', g.s).find(Boolean)!;
    expect([1, 2, 3, 4, 5].map((d) => priceToday(firm, d))).toEqual(Array(5).fill(firm.price));
  });
});
