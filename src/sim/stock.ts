import LAYOUT from '../data/layout.json';
import { BRANDS } from '../data/brands';
import { BASE_PRICE, CATALOG, DESIGN, SECTION } from '../data/catalog';
import { CONDITION, type Condition, type Flaw, type Item, type TagColor } from '../data/item';
import type { Design, Model, Section, Tier } from '../data/types';
import type { Rng } from './rng';

export const TAGS: TagColor[] = ['red', 'yellow', 'green', 'blue', 'white'];
const ODDS: Record<Tier, number> = { grail: 0.006, hype: 0.032, mid: 0.2, filler: 0.762 };
/** How often staff recognise a piece, and the share of its resale value they then ask. */
const SPOTTED: Record<Tier, { chance: number; from: number; to: number }> = {
  filler: { chance: 0, from: 0, to: 0 },
  mid: { chance: 0.87, from: 0.42, to: 0.85 },
  hype: { chance: 0.86, from: 0.4, to: 0.75 },
  grail: { chance: 0.72, from: 0.3, to: 0.6 },
};
const TIERS = Object.keys(ODDS) as Tier[];

const byKey = new Map<string, Design[]>();
for (const d of CATALOG) {
  const k = `${SECTION[d.model]}/${d.tier}`;
  byKey.set(k, [...(byKey.get(k) ?? []), d]);
}
/** Dearer pieces are scarcer inside their own tier too: how hard the price counts, and the least any piece can weigh. */
const STEEP: Record<Tier, number> = { filler: 0, mid: 0.3, hype: 0.4, grail: 0.5 }, LEAST = 0.12;
const typical = Object.fromEntries(TIERS.map((t) => { const l = CATALOG.filter((d) => d.tier === t); return [t, Math.exp(l.reduce((a, d) => a + Math.log(d.value), 0) / l.length)]; })) as Record<Tier, number>;
const SCARCE = new Map(CATALOG.map((d) => [d.id, Math.max(LEAST, d.weight * (typical[d.tier] / d.value) ** STEEP[d.tier])]));
export const scarcity = (d: Design) => SCARCE.get(d.id)!;
/** Remember answers: the same few racks are asked about hundreds of times a day. */
const memo = <A extends unknown[], R>(f: (...a: A) => R) => { const m = new Map<string, R>(); return (...a: A) => { const k = a.join('/'); if (!m.has(k)) m.set(k, f(...a)); return m.get(k)!; }; };
const pool = memo((s: Section[], t: Tier) => s.flatMap((x) => byKey.get(`${x}/${t}`) ?? []));

export const BIN_SECTIONS: Section[] = ['tees', 'womens', 'shorts', 'sweats', 'shirts2', 'hoodies'];
/** How full the racks and shelves are kept. */
export const FILL = { rack: 0.95, shelf: 0.72 };
/**
 * A rack with two named designs should not show them as often as a rack with fifty shows all of
 * its own. Every section's share of a tier leans towards how much of that tier belongs there,
 * and the store as a whole still lands on ODDS.
 */
const room = {} as Record<Section, number>;
for (const r of LAYOUT.racks) room[r.section as Section] = (room[r.section as Section] ?? 0) + r.slots * FILL.rack;
for (const s of LAYOUT.shelves) room[s.kind as Section] = (room[s.kind as Section] ?? 0) + s.levels.length * s.per * FILL.shelf;
for (const b of LAYOUT.bins) for (const s of BIN_SECTIONS) room[s] = (room[s] ?? 0) + b.slots / BIN_SECTIONS.length;
const SECTIONS = Object.keys(room) as Section[], sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const heft = memo((s: Section[], t: Tier) => sum(pool(s, t).map(scarcity))), space = (s: Section[]) => sum(s.map((x) => room[x]));
const lean = (s: Section[], t: Tier) => Math.min(2.2, (heft(s, t) / heft(SECTIONS, t) / (space(s) / space(SECTIONS))) ** 0.6);
const even = Object.fromEntries(TIERS.map((t) => [t, space(SECTIONS) / sum(SECTIONS.map((s) => room[s] * lean([s], t)))])) as Record<Tier, number>;
/** Chance of each tier for one hanger in these sections. */
export const tierOdds = memo((s: Section[], luck: number = 1): Record<Tier, number> => {
  const o = Object.fromEntries(TIERS.map((t) => [t, t === 'filler' ? 0 : ODDS[t] * luck * lean(s, t) * even[t]])) as Record<Tier, number>;
  o.filler = 1 - o.mid - o.hype - o.grail;
  return o;
});

const WAIST = ['28', '30', '31', '32', '33', '34', '36', '38', '40'];
const ALPHA = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const sizeFor = (m: Model, r: Rng) => {
  const s = SECTION[m];
  if (s === 'shoes') return String(r.int(14, 25) / 2);
  if (s === 'bags' || s === 'hats') return 'OS';
  if (['jeans', 'baggy', 'cargos'].includes(m)) return `W${r.pick(WAIST)} L${r.pick(['30', '32', '34'])}`;
  return r.weighted(ALPHA, (x) => ({ XS: 0.5, S: 1.3, M: 2, L: 2.2, XL: 1.8, XXL: 0.9 })[x]!);
};
/** The sizes everyone wants sell for a bit more. */
export const sizeFactor = (size: string) => (/^(L|XL|9|9.5|10|10.5|11|W3[0-4].*)$/.test(size) ? 1.08 : /^(XS|XXL|W2.*|W40.*)$/.test(size) ? 0.88 : 1);

const tidy = (p: number) => Math.max(1.99, Math.round(p) - 0.01);

let counter = 0;
export function rollItem(r: Rng, d: Design, o: { price?: number; known?: boolean } = {}): Item {
  const cond = r.weighted<Condition>(['Deadstock', 'Excellent', 'Good', 'Worn', 'Rough'], (c) => ({ Deadstock: 0.05, Excellent: 0.22, Good: 0.42, Worn: 0.23, Rough: 0.08 })[c]);
  const flaws: Flaw[] = d.model === 'tee' || d.model === 'hoodie' ? ['stain', 'hole', 'fade', 'crack', 'pill'] : SECTION[d.model] === 'shoes' || SECTION[d.model] === 'bags' ? ['stain', 'fade'] : ['stain', 'hole', 'fade', 'pill'];
  const flaw = r.chance(cond === 'Rough' ? 0.95 : cond === 'Worn' ? 0.4 : 0) ? r.pick(flaws) : undefined;
  const brand = r.pick(d.brands);
  const [lo, hi] = BASE_PRICE[SECTION[d.model]];
  let price = r.range(lo, hi);
  // The sorting table usually knows a name when it sees one, and prices it so there is
  // only a little left to make. The money is in what slips past them.
  const { chance, from, to } = SPOTTED[d.tier];
  if (r.chance(chance)) price = Math.max(price, d.value * r.range(from, to));
  if (o.known) price = d.value * CONDITION[cond].mult * r.range(0.5, 0.72);
  return {
    uid: `${Date.now().toString(36)}${(counter++).toString(36)}${Math.floor(r.next() * 1e6).toString(36)}`,
    design: d.id, brand, color: r.int(0, d.colors.length - 1), size: sizeFor(d.model, r), cond, flaw,
    made: r.pick(BRANDS[brand].made), seed: r.int(1, 1e9), price: tidy(o.price ?? price), tag: r.pick(TAGS),
  };
}

export function rollFor(r: Rng, sections: Section[], o: { price?: number; luck?: number; crowd?: (d: Design) => number } = {}): Item {
  const luck = o.luck ?? 1;
  const stocked = TIERS.filter((t) => pool(sections, t).length), chance = tierOdds(sections, luck);
  if (!stocked.length) throw new Error(`nothing in the catalogue for ${sections.join(', ')}`);
  const tier = r.weighted(stocked, (t) => chance[t]);
  return rollItem(r, r.weighted(pool(sections, tier), (d) => scarcity(d) * (o.crowd?.(d) ?? 1)), { price: o.price });
}
/** How many pieces a label may have out before more of it gets less likely. */
const USUAL = new Map<string, number>();
function usual(b: string) {
  if (!USUAL.size) for (const d of CATALOG) if (d.tier !== 'filler') USUAL.set(d.brands[0], (USUAL.get(d.brands[0]) ?? 0) + perDay(d));
  return Math.min(3, USUAL.get(b) ?? 0);
}
/** Keeps one label from taking over the shop: past its usual number, every piece already out makes another from the same brand less likely. */
export function crowd(stock: Record<string, (Item | null)[]>) {
  const n = new Map<string, number>(), up = (k: string) => n.set(k, (n.get(k) ?? 0) + 1);
  const add = (i: Item | null) => { if (i) { up(i.design); up(`@${i.brand}`); } return i; };
  Object.values(stock).flat().forEach(add);
  return { add, odds: (d: Design) => (d.tier === 'filler' ? 0.4 ** (n.get(d.id) ?? 0) : 0.08 ** (n.get(d.id) ?? 0) * 0.45 ** Math.max(0, (n.get(`@${d.brands[0]}`) ?? 0) - usual(d.brands[0]))) + 1e-6 };
}
const CASE_GRAIL = 0.4, forCase = (t: Tier) => CATALOG.filter((d) => d.tier === t && d.value < 2000 && d.value > 60);
const CASE = { grail: forCase('grail'), hype: forCase('hype') };
/** Pieces the manager pulled for the glass case. */
export function rollCase(r: Rng, odds?: (d: Design) => number): Item {
  return rollItem(r, r.weighted(CASE[r.chance(CASE_GRAIL) ? 'grail' : 'hype'], (d) => scarcity(d) * (odds?.(d) ?? 1)), { known: true });
}

export const saleColor = (day: number): TagColor => TAGS[(day * 2) % TAGS.length];
export const priceToday = (it: Item, day: number) => (it.tag === saleColor(day) ? Math.round(it.price * 50) / 100 : it.price);
export const designOf = (it: Item) => DESIGN[it.design];

const caseHeft = memo((t: 'grail' | 'hype') => sum(CASE[t].map(scarcity)));
/** How many of a piece are in the shop on an average day. Shown in the guide, checked in the tests. */
export function perDay(d: Design) {
  const here = SECTION[d.model], share = (s: Section[], luck: number) => (s.includes(here) ? (tierOdds(s, luck)[d.tier] * scarcity(d)) / heft(s, d.tier) : 0);
  let n = room[here] - (BIN_SECTIONS.includes(here) ? sum(LAYOUT.bins.map((b) => b.slots)) / BIN_SECTIONS.length : 0);
  n *= share([here], 1);
  n += sum(LAYOUT.bins.map((b) => b.slots)) * share(BIN_SECTIONS, BIN_LUCK);
  const c = d.tier === 'grail' || d.tier === 'hype' ? CASE[d.tier] : [];
  if (c.includes(d)) n += (LAYOUT.case.slots * (d.tier === 'grail' ? CASE_GRAIL : 1 - CASE_GRAIL) * scarcity(d)) / caseHeft(d.tier as 'grail' | 'hype');
  return n;
}
/** Bins are what the racks did not want. */
export const BIN_LUCK = 0.6;
