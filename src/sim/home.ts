/** The closet at home: where kept pieces hang, and the collections they add up to. */
import { BRANDS } from '../data/brands';
import { DESIGN, SECTION } from '../data/catalog';
import { rarityOf, type Item, type Rarity } from '../data/item';
import { CLOSET } from '../data/shops';
import type { Design } from '../data/types';

export type Rails = Record<string, (Item | null)[]>;
const RANK: Record<Rarity, number> = { grail: 4, legendary: 3, epic: 2, rare: 1, common: 0 };
const GOODS = new Set(['shoes', 'bags', 'hats', 'accessories']);
const spare = CLOSET.filter((c) => c.kind === 'rack').at(-1)!.id;

/** Hang everything up. The best few legendaries and grails go behind glass, the rest by kind and label. */
export function arrange(kept: Item[]): { rails: Rails; left: Item[] } {
  const rails: Rails = Object.fromEntries(CLOSET.map((c) => [c.id, Array<Item | null>(c.slots).fill(null)]));
  const d = (i: Item) => DESIGN[i.design], glass = CLOSET.find((c) => c.kind === 'case')!.id;
  const best = [...kept].filter((i) => RANK[rarityOf(d(i))] >= 3).sort((a, b) => d(b).value - d(a).value || a.uid.localeCompare(b.uid)).slice(0, rails[glass].length);
  best.forEach((i, k) => { rails[glass][k] = i; });
  const left: Item[] = [], shown = new Set(best), name = (i: Item) => `${BRANDS[i.brand].name} ${d(i).name}`;
  for (const i of kept.filter((x) => !shown.has(x)).sort((a, b) => name(a).localeCompare(name(b)) || a.uid.localeCompare(b.uid))) {
    const s = SECTION[d(i).model], fits = CLOSET.filter((c) => c.id !== glass && c.id !== spare && c.sections.includes(s)).map((c) => c.id);
    if (!GOODS.has(s)) fits.push(spare, ...CLOSET.filter((c) => c.kind === 'rack' && c.id !== spare && !fits.includes(c.id)).map((c) => c.id));
    const id = fits.find((f) => rails[f].includes(null));
    if (id) rails[id][rails[id].indexOf(null)] = i; else left.push(i);
  }
  return { rails, left };
}

export interface Goal { id: string; name: string; what: string; need: number; pays: number; count: (kept: Design[]) => number }
const TOKYO = new Set('bape evisu cdg kapital humanmade neighborhood wtaps onitsuka hysteric needles issey visvim mihara undercover numbernine yohji junya wackomaria sacai porter cavempt mastermind nanamica auralee fragment goodenough momotaro buzzrickson beams muji edwin milkfed uniqlo asics mizuno'.split(' '));
const of = (test: (d: Design) => boolean) => (l: Design[]) => l.filter(test).length;
const label = (id: string) => of((d) => d.brands[0] === id);
/** Collections. Each counts different pieces, not copies, and pays once. */
export const GOALS: Goal[] = [
  { id: 'first', name: 'First keeper', what: 'Keep one piece', need: 1, pays: 10, count: (l) => l.length },
  { id: 'owl', name: 'October’s own', what: 'Four OVO pieces', need: 4, pays: 120, count: label('ovo') },
  { id: 'cactus', name: 'Cactus patch', what: 'Four Cactus Jack pieces', need: 4, pays: 150, count: label('cactusjack') },
  { id: 'acne', name: 'Stockholm syndrome', what: 'Five Acne Studios pieces', need: 5, pays: 120, count: label('acne') },
  { id: 'tokyo', name: 'Suitcase from Harajuku', what: 'Six Japanese labels’ pieces', need: 6, pays: 150, count: of((d) => TOKYO.has(d.brands[0])) },
  { id: 'shoes', name: 'Two feet, ten pairs', what: 'Ten pairs of shoes', need: 10, pays: 150, count: of((d) => SECTION[d.model] === 'shoes') },
  { id: 'coats', name: 'Weatherproof', what: 'Eight jackets', need: 8, pays: 120, count: of((d) => SECTION[d.model] === 'jackets') },
  { id: 'bags', name: 'Baggage', what: 'Six bags', need: 6, pays: 100, count: of((d) => SECTION[d.model] === 'bags') },
  { id: 'hats', name: 'Hat person', what: 'Eight hats', need: 8, pays: 60, count: of((d) => SECTION[d.model] === 'hats') },
  { id: 'nineties', name: 'Born too late', what: 'Six pieces from the 80s or 90s', need: 6, pays: 80, count: of((d) => /(^|\D)(19)?[89]\d(s|\b)/.test(d.era ?? '')) },
  { id: 'junk', name: 'Somebody has to', what: 'Twelve commons', need: 12, pays: 25, count: of((d) => rarityOf(d) === 'common') },
  { id: 'each', name: 'Full spectrum', what: 'One of every rarity', need: 5, pays: 200, count: (l) => new Set(l.map(rarityOf)).size },
  { id: 'legend', name: 'Glass case', what: 'Five legendaries or better', need: 5, pays: 400, count: of((d) => RANK[rarityOf(d)] >= 3) },
  { id: 'grail', name: 'The one you keep', what: 'Keep a grail', need: 1, pays: 300, count: of((d) => rarityOf(d) === 'grail') },
  { id: 'trio', name: 'Museum piece', what: 'Three grails', need: 3, pays: 1500, count: of((d) => rarityOf(d) === 'grail') },
  { id: 'full', name: 'Needs a bigger place', what: 'Fifty different pieces', need: 50, pays: 500, count: (l) => l.length },
];
export const progress = (g: Goal, kept: Item[]) => Math.min(g.need, g.count([...new Set(kept.map((i) => i.design))].map((id) => DESIGN[id])));
