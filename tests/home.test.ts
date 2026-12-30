import { describe, expect, it } from 'vitest';
import { CATALOG, DESIGN, SECTION } from '../src/data/catalog';
import type { Item } from '../src/data/item';
import { CLOSET, CONTAINERS } from '../src/data/shops';
import { arrange, GOALS } from '../src/sim/home';
import { Rng } from '../src/sim/rng';
import { Game, repair } from '../src/sim/state';
import { rollItem } from '../src/sim/stock';

const r = new Rng(4), one = (id: string): Item => rollItem(r, DESIGN[id]);
const own = (g: Game, items: Item[]) => items.forEach((item) => g.s.closet.push({ item, paid: 5, day: 1 }));
const some = (n: number, test: (s: string) => boolean) => CATALOG.filter((d) => test(SECTION[d.model])).slice(0, n).map((d) => one(d.id));

describe('home', () => {
  it('hangs every kept piece exactly once, in the right kind of place', () => {
    const items = [...some(40, (s) => s === 'jackets'), ...some(20, (s) => s === 'shoes'), ...some(9, (s) => s === 'bags'), ...some(12, (s) => s === 'hats')];
    const { rails, left } = arrange(items);
    expect(left).toEqual([]);
    expect(Object.values(rails).flat().filter(Boolean).map((i) => i!.uid).sort()).toEqual(items.map((i) => i.uid).sort());
    for (const c of CLOSET) for (const i of rails[c.id]) if (i && c.kind !== 'case') {
      const s = SECTION[DESIGN[i.design].model];
      if (c.kind === 'shelf') expect(c.sections).toContain(s); else expect(['shoes', 'bags', 'hats', 'accessories']).not.toContain(s);
    }
  });
  it('puts the most valuable grails behind glass', () => {
    const top = CATALOG.filter((d) => d.tier === 'grail').sort((a, b) => b.value - a.value).slice(0, 9).map((d) => one(d.id));
    const glass = arrange([...top].reverse()).rails[CLOSET.find((c) => c.kind === 'case')!.id];
    expect(glass.map((i) => i!.design).sort()).toEqual(top.slice(0, 5).map((i) => i.design).sort());
  });
  it('says no when a shelf is full, and loses nothing', () => {
    const g = new Game(Game.fresh(3)), room = CLOSET.filter((c) => c.sections.includes('hats')).reduce((t, c) => t + c.slots, 0);
    const hat = CATALOG.find((d) => d.tier === 'mid' && SECTION[d.model] === 'hats')!.id;
    own(g, Array.from({ length: room + 1 }, () => one(hat)));
    const res = g.s.closet.map((o) => g.keep(o.item.uid));
    expect(res.filter((x) => x === null)).toHaveLength(1);
    expect(g.s.closet).toHaveLength(room + 1);
  });
  it('never sells what you keep, until you stop keeping it', () => {
    const g = new Game(Game.fresh(3)), it = one(CATALOG[0].id);
    own(g, [it]);
    g.keep(it.uid);
    expect(g.list(it.uid, 10)).toBe(false);
    g.keep(it.uid, false);
    expect(g.list(it.uid, 10)).toBe(true);
  });
  it('pays for a collection once', () => {
    const g = new Game(Game.fresh(3)), owls = CATALOG.filter((d) => d.brands[0] === 'ovo').slice(0, 4).map((d) => one(d.id)), cash = g.s.cash;
    own(g, owls);
    const done = owls.flatMap((i) => g.keep(i.uid)!.map((x) => x.id));
    expect(done).toEqual(expect.arrayContaining(['first', 'owl']));
    const paid = g.s.cash - cash;
    owls.forEach((i) => g.keep(i.uid, false));
    owls.forEach((i) => g.keep(i.uid));
    expect(g.s.cash - cash).toBe(paid);
  });
  it('counts different pieces, not copies', () => {
    const g = new Game(Game.fresh(3)), id = CATALOG.find((d) => d.brands[0] === 'ovo')!.id;
    own(g, Array.from({ length: 5 }, () => one(id)));
    g.s.closet.forEach((o) => g.keep(o.item.uid));
    expect(g.s.goals).not.toContain('owl');
  });
  it('every collection can be finished', () => {
    for (const g of GOALS) expect(g.count(CATALOG), g.name).toBeGreaterThanOrEqual(g.need);
  });
  it('survives a save, a night and old saves without a home', () => {
    const g = new Game(Game.fresh(3)), it = one(CATALOG[5].id);
    own(g, [it]);
    g.keep(it.uid);
    expect(g.travel('home')).toBe(true);
    g.endDay();
    const s = repair(JSON.parse(JSON.stringify(g.s)))!;
    expect([s.at, s.closet[0].keep, s.goals]).toEqual(['home', true, ['first']]);
    const old = JSON.parse(JSON.stringify(Game.fresh(2)));
    delete old.goals;
    expect(repair(old)!.goals).toEqual([]);
    expect(Object.keys(s.stock)).toHaveLength(CONTAINERS.length);
  });
  it('is always a free ride, so nobody gets stranded', () => {
    const g = new Game(Game.fresh(3));
    g.s.cash = 0;
    expect(g.travel('home')).toBe(true);
    expect(g.travel('second')).toBe(true);
  });
});
