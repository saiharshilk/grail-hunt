import { BRANDS } from '../data/brands';
import { BASE_PRICE, CATALOG, DESIGN, SECTION } from '../data/catalog';
import { containersOf, SHOP, SHOPS, type Container, type Shop } from '../data/shops';
import { CONDITION, type Condition, type Flaw, type Item, type TagColor } from '../data/item';
import type { Design, Model, Section, Tier } from '../data/types';
import type { Rng } from './rng';

export const TAGS: TagColor[] = ['red', 'yellow', 'green', 'blue', 'white'];
const TIERS: Tier[] = ['grail', 'hype', 'mid', 'filler'], sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** Dearer pieces are scarcer inside their own tier too: how hard the price counts, and the least any piece can weigh. */
const STEEP: Record<Tier, number> = { filler: 0, mid: 0.3, hype: 0.4, grail: 0.5 }, LEAST = 0.12;
const typical = Object.fromEntries(TIERS.map((t) => { const l = CATALOG.filter((d) => d.tier === t); return [t, Math.exp(l.reduce((a, d) => a + Math.log(d.value), 0) / l.length)]; })) as Record<Tier, number>;
const SCARCE = new Map(CATALOG.map((d) => [d.id, Math.max(LEAST, d.weight * (typical[d.tier] / d.value) ** STEEP[d.tier])]));
export const scarcity = (d: Design) => SCARCE.get(d.id)!;

type Lot = { list: Design[]; heft: number };
/**
 * Everything one store could put on one of its racks, worked out once.
 * A rack with two named designs should not show them as often as a rack with fifty shows all of
 * its own, so every section's share of a tier leans towards how much of that tier belongs there,
 * while the store as a whole still lands on its odds.
 */
function plan(shop: Shop) {
  const weight = new Map(CATALOG.map((d) => [d.id, scarcity(d) * shop.wants(d)])), w = (d: Design) => weight.get(d.id)!;
  const lots = new Map<string, Lot>();
  const lot = (s: Section[], t: Tier): Lot => {
    const k = `${s}/${t}`;
    let l = lots.get(k);
    if (!l) { const list = CATALOG.filter((d) => d.tier === t && s.includes(SECTION[d.model]) && w(d) > 0); lots.set(k, (l = { list, heft: sum(list.map(w)) })); }
    return l;
  };
  const cs = containersOf(shop.id).filter((c) => c.kind !== 'case'), room = {} as Record<Section, number>;
  for (const c of cs) for (const s of c.sections) room[s] = (room[s] ?? 0) + (c.slots * c.fill) / c.sections.length;
  const all = Object.keys(room) as Section[], space = (s: Section[]) => sum(s.map((x) => room[x]));
  const lean = (s: Section[], t: Tier) => { const h = lot(all, t).heft; return h ? Math.min(2.2, (lot(s, t).heft / h / (space(s) / space(all))) ** 0.6) : 0; };
  const even = Object.fromEntries(TIERS.map((t) => { const n = sum(all.map((s) => room[s] * lean([s], t))); return [t, n ? space(all) / n : 0]; })) as Record<Tier, number>;
  const odds = new Map<string, Record<Tier, number>>();
  const chance = (c: Container) => {
    const luck = c.kind === 'bin' ? shop.luck : 1, k = `${c.sections}/${luck}`;
    let o = odds.get(k);
    if (!o) {
      o = Object.fromEntries(TIERS.map((t) => [t, t === 'filler' ? 0 : shop.odds[t] * luck * lean(c.sections, t) * even[t]])) as Record<Tier, number>;
      const named = o.mid + o.hype + o.grail;
      // junk fills whatever is left; a store without junk shares it out instead
      if (lot(c.sections, 'filler').list.length && shop.odds.filler) o.filler = Math.max(0.02, 1 - named);
      const total = named + o.filler;
      for (const t of TIERS) o[t] /= total;
      odds.set(k, o);
    }
    return o;
  };
  const glass = (t: 'grail' | 'hype'): Lot => { const list = CATALOG.filter((d) => d.tier === t && w(d) > 0 && d.value < shop.glass.to && d.value > shop.glass.from); return { list, heft: sum(list.map(w)) }; };
  return { shop, w, lot, chance, glass: { grail: glass('grail'), hype: glass('hype') }, containers: containersOf(shop.id) };
}
const PLANS = Object.fromEntries(SHOPS.map((s) => [s.id, plan(s)]));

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

const tidy = (p: number) => (p < 1.5 ? 0.99 : Math.max(1.99, Math.round(p) - 0.01));

let counter = 0;
export function rollItem(r: Rng, d: Design, o: { price?: number; glass?: boolean; shop?: Shop } = {}): Item {
  const shop = o.shop ?? SHOP.second;
  const cond = r.weighted<Condition>(['Deadstock', 'Excellent', 'Good', 'Worn', 'Rough'], (c) => ({ Deadstock: 0.05, Excellent: 0.22, Good: 0.42, Worn: 0.23, Rough: 0.08 })[c]);
  const flaws: Flaw[] = d.model === 'tee' || d.model === 'hoodie' ? ['stain', 'hole', 'fade', 'crack', 'pill'] : SECTION[d.model] === 'shoes' || SECTION[d.model] === 'bags' ? ['stain', 'fade'] : ['stain', 'hole', 'fade', 'pill'];
  const flaw = r.chance(cond === 'Rough' ? 0.95 : cond === 'Worn' ? 0.4 : 0) ? r.pick(flaws) : undefined;
  const brand = r.pick(d.brands);
  const [lo, hi] = BASE_PRICE[SECTION[d.model]];
  let price = r.range(lo, hi);
  // The sorting table usually knows a name when it sees one, and prices it so there is
  // only a little left to make. The money is in what slips past them.
  const { chance, ask } = shop.spotted[d.tier], known = r.chance(chance);
  if (known) price = Math.max(price, d.value * r.range(...ask));
  else if (shop.slip && d.tier !== 'filler') price = d.value * r.range(...shop.slip);
  if (o.glass) price = d.value * CONDITION[cond].mult * r.range(...shop.glass.ask);
  return {
    uid: `${Date.now().toString(36)}${(counter++).toString(36)}${Math.floor(r.next() * 1e6).toString(36)}`,
    design: d.id, brand, color: r.int(0, d.colors.length - 1), size: sizeFor(d.model, r), cond, flaw,
    made: r.pick(BRANDS[brand].made), seed: r.int(1, 1e9), price: tidy(o.price ?? price), tag: r.pick(TAGS), ...(shop.fixed ? { fixed: true } : {}),
  };
}

/** One fresh piece for a hanger, a shelf, a bin or the glass case. */
export function roll(r: Rng, c: Container, odds: (d: Design) => number = () => 1): Item {
  const p = PLANS[c.shop], pick = (l: Lot) => r.weighted(l.list, (d) => p.w(d) * odds(d));
  if (c.kind === 'case') return rollItem(r, pick(p.glass[r.chance(p.shop.glass.grail) ? 'grail' : 'hype']), { glass: true, shop: p.shop });
  const o = p.chance(c), t = r.weighted(TIERS.filter((x) => p.lot(c.sections, x).list.length), (x) => o[x]);
  return rollItem(r, pick(p.lot(c.sections, t)), { price: c.price, shop: p.shop });
}

/** How many pieces a label may have out in a store before more of it gets less likely. */
const USUAL = new Map<string, number>();
function usual(shop: string, b: string) {
  const k = `${shop}/${b}`;
  if (!USUAL.has(`${shop}/`)) { USUAL.set(`${shop}/`, 1); for (const d of CATALOG) if (d.tier !== 'filler') USUAL.set(`${shop}/${d.brands[0]}`, (USUAL.get(`${shop}/${d.brands[0]}`) ?? 0) + perDay(d, shop)); }
  return Math.min(shop === 'second' ? 3 : 9, USUAL.get(k) ?? 0);
}
/** Keeps one label from taking over a shop: past its usual number, every piece already out makes another from the same brand less likely. */
export function crowd(shop: string, stock: Record<string, (Item | null)[]>) {
  const n = new Map<string, number>(), labels = new Set<string>(), up = (k: string) => n.set(k, (n.get(k) ?? 0) + 1);
  const add = (i: Item | null) => { if (i) { up(i.design); up(`@${i.brand}`); labels.add(i.brand); } return i; };
  for (const c of containersOf(shop)) (stock[c.id] ?? []).forEach(add);
  const share = (d: Design, here: number) => (d.tier === 'filler' ? 0.4 ** here : 0.08 ** here * 0.45 ** Math.max(0, (n.get(`@${d.brands[0]}`) ?? 0) - usual(shop, d.brands[0]))) + 1e-6;
  // most pieces and labels are not out at all, and asking is most of the work of restocking a store
  return { add, odds: (d: Design) => { const here = n.get(d.id) ?? 0; return here || (d.tier !== 'filler' && labels.has(d.brands[0])) ? share(d, here) : 1 + 1e-6; } };
}

export const saleColor = (day: number): TagColor => TAGS[(day * 2) % TAGS.length];
export const priceToday = (it: Item, day: number) => (!it.fixed && it.tag === saleColor(day) ? Math.round(it.price * 50) / 100 : it.price);
export const designOf = (it: Item) => DESIGN[it.design];

/** How many of a piece are in a store on an average day. Shown in the guide, checked in the tests. */
export function perDay(d: Design, shop = 'second') {
  const p = PLANS[shop], here = SECTION[d.model], w = p?.w(d);
  if (!w) return 0;
  return sum(p.containers.map((c) => {
    if (c.kind === 'case') {
      const g = p.shop.glass.grail, l = d.tier === 'grail' ? p.glass.grail : d.tier === 'hype' ? p.glass.hype : null;
      return l?.list.includes(d) ? (c.slots * (d.tier === 'grail' ? g : 1 - g) * w) / l.heft : 0;
    }
    return c.sections.includes(here) ? (c.slots * c.fill * p.chance(c)[d.tier] * w) / p.lot(c.sections, d.tier).heft : 0;
  }));
}
