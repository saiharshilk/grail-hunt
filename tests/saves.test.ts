import { describe, expect, it } from 'vitest';
import { DESIGN } from '../src/data/catalog';
import { worth } from '../src/sim/market';
import { Rng } from '../src/sim/rng';
import { CONTAINERS, Game, repair, type Save } from '../src/sim/state';

const busy = () => {
  const g = new Game(Game.fresh(9));
  g.s.cash = 500;
  const c = CONTAINERS.filter((x) => x.kind === 'rack');
  for (let i = 0; i < 5; i++) g.take(c[i].id, g.s.stock[c[i].id].findIndex(Boolean));
  g.checkout();
  for (const o of [...g.s.closet].slice(0, 3)) g.list(o.item.uid, 20);
  g.take(c[6].id, g.s.stock[c[6].id].findIndex(Boolean));
  g.endDay();
  g.take(c[7].id, g.s.stock[c[7].id].findIndex(Boolean));
  return g.s;
};
const copy = (s: Save) => JSON.parse(JSON.stringify(s));
/** a repaired save must survive a few days of actual play */
const playable = (s: Save) => {
  const g = new Game(s);
  for (const c of CONTAINERS) expect(g.s.stock[c.id]).toHaveLength(c.slots);
  for (const i of [...Object.values(g.s.stock).flat(), ...g.s.closet.map((o) => o.item), ...g.s.listings.map((l) => l.item), ...g.s.bag.map((b) => b.item)]) if (i && !(DESIGN[i.design].colors[i.color] && worth(i, g.s.trends) > 0)) expect.fail(`unusable piece: ${JSON.stringify(i)}`);
  for (let d = 0; d < 3; d++) g.endDay();
  expect(Number.isFinite(g.s.cash)).toBe(true);
};

describe('saves', () => {
  it('come back exactly as they were', () => {
    const s = copy(busy());
    expect(copy(repair(copy(s))!)).toEqual(s);
  });
  it('refuse things that are not saves', () => {
    for (const x of [null, undefined, 5, 'hi', [], {}, { v: 2 }]) expect(repair(x)).toBeUndefined();
  });
  it('from the first release still load', () => {
    const s = copy(busy());
    delete s.loose;
    s.stock.bin0 = [...s.stock.bin0, null, null, null, null];
    playable(repair(s)!);
  });
  it('never hold the same piece twice', () => {
    const s = copy(busy());
    s.closet.push({ ...s.closet[0] });
    s.stock.rack0[0] = s.closet[0].item;
    const r = repair(s)!;
    const all = [...Object.values(r.stock).flat(), ...r.closet.map((o) => o.item), ...r.listings.map((l) => l.item), ...r.bag.map((b) => b.item)].filter(Boolean).map((i) => i!.uid);
    expect(new Set(all).size).toBe(all.length);
  });
  it('survive random damage anywhere', () => {
    const base = copy(busy()), r = new Rng(4), junk = [null, -5, NaN, 1e12, '', 'x', [], {}, true, undefined];
    for (let n = 0; n < 400; n++) {
      const s = copy(base);
      for (let k = 0; k < 4; k++) {
        let o = s, key = '';
        for (let depth = r.int(1, 5); depth > 0; depth--) {
          const keys = Object.keys(o ?? {});
          if (!keys.length) break;
          key = r.pick(keys);
          if (depth === 1 || typeof o[key] !== 'object' || !o[key]) { if (key !== 'v') o[key] = r.pick(junk); break; }
          o = o[key];
        }
      }
      const fixed = repair(JSON.parse(JSON.stringify(s)));
      if (fixed) playable(fixed);
    }
  }, 30_000);
});

describe('putting things back', () => {
  it('never replaces a piece that took the spot', () => {
    const g = new Game(Game.fresh(3)), i = g.s.stock.rack0.findIndex(Boolean), a = g.take('rack0', i)!;
    const b = g.s.stock.rack1.find(Boolean)!;
    g.s.stock.rack0[i] = b;
    g.s.stock.rack0[(i + 1) % 15] = null;
    g.putBack(a.uid);
    expect(g.s.stock.rack0).toContain(b);
    expect(g.s.stock.rack0).toContain(a);
  });
});
