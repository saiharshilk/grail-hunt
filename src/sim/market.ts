import { BRAND_LIST, BRANDS } from '../data/brands';
import { DESIGN } from '../data/catalog';
import { CONDITION, type Item } from '../data/item';
import type { Tier } from '../data/types';
import type { Rng } from './rng';
import { sizeFactor } from './stock';

export const FEE = 0.1;
export type Trends = Record<string, number>;
export interface Offer { id: string; buyer: string; amount: number; /** the most they would really pay */ max: number; msg: string; day: number; final?: boolean }
export interface Listing { item: Item; paid: number; price: number; day: number; views: number; likes: number; offers: Offer[] }
export type MarketEvent = { kind: 'sold'; listing: Listing; buyer: string; amount: number } | { kind: 'offer'; listing: Listing; offer: Offer };

const HEAT: Record<Tier, number> = { filler: 0.02, mid: 0.042, hype: 0.055, grail: 0.04 };
const BUYERS = ['archivedaddy', 'thriftgod_99', 'emma.k', 'y2kbaddie', 'notyourmomscloset', 'jp_archive', 'sizeXLproblems', 'vintage.vinny', 'depop_dave', 'mallgoth2003', 'oldheadfits', 'cozyboikev', 'lena_wears', 'grailedgary', 'fitpicfrank', 'selvedgesam', 'moonboots', 'tuckedintee', 'rackrat', 'closetcase_', 'softgrunge', 'dripcheck1', 'nana.finds', 'kyoto_kid', 'studioleftovers'];
const NICE = ['hey! would you take ${}?', 'love this. can you do ${} shipped?', '${} and i’ll pay right now', 'been looking for this forever, ${}?', 'would ${} work for you?', 'can do ${} today if you’re down'];
const LOW = ['${} lol', 'is this real?? also ${}', '${} final. i know what i have (your shirt)', 'my cousin sells these for ${}', 'ill give u ${} and a trade', '${} cuz of shipping u know how it is'];

export function newTrends(r: Rng): Trends {
  return Object.fromEntries(BRAND_LIST.map((b) => [b.id, r.range(0.9, 1.12)]));
}
/** Drift back to normal, with the odd brand catching fire or going cold. */
export function stepTrends(t: Trends, r: Rng): { trends: Trends; news?: { brand: string; up: boolean } } {
  const out: Trends = {};
  for (const b of BRAND_LIST) {
    const v = t[b.id] ?? 1;
    out[b.id] = Math.min(1.6, Math.max(0.65, v + (1 - v) * 0.22 + r.gauss() * 0.03));
  }
  if (!r.chance(0.65)) return { trends: out };
  const b = r.pick(BRAND_LIST.filter((x) => x.tier !== 'filler'));
  const up = r.chance(0.65);
  out[b.id] = up ? r.range(1.3, 1.55) : r.range(0.68, 0.8);
  return { trends: out, news: { brand: b.id, up } };
}

export function worth(it: Item, trends: Trends) {
  const d = DESIGN[it.design];
  const v = d.value * CONDITION[it.cond].mult * (it.flaw ? 0.82 : 1) * sizeFactor(it.size) * (d.tier === 'filler' ? 1 : trends[it.brand] ?? 1);
  return Math.max(2, v);
}
/** What recent sales look like. Close to the truth, never exact. */
export function comps(it: Item, trends: Trends) {
  const w = worth(it, trends);
  const wob = 1 + ((it.seed % 100) / 100 - 0.5) * 0.14;
  const n = (x: number) => (x > 100 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x)));
  const mid = w * wob;
  const sold = [0.82, 1.08, 0.94, 1.17, 1].map((k, i) => n(mid * (k + (((it.seed >> (i * 3)) % 9) - 4) * 0.012)));
  return { low: n(mid * 0.82), mid: n(mid), high: n(mid * 1.18), sold };
}

let oid = 0;
const line = (r: Rng, set: string[], n: number) => r.pick(set).replace('${}', `$${n}`);
/** One slice of time for one listing. */
export function tickListing(l: Listing, trends: Trends, day: number, r: Rng): MarketEvent | null {
  const w = worth(l.item, trends);
  const ratio = l.price / w;
  const tier = DESIGN[l.item.design].tier;
  const pull = Math.min(2.4, Math.exp(-1.7 * (ratio - 1)));
  l.views += Math.round(r.range(0, 4) * (0.4 + pull) * (tier === 'filler' ? 0.5 : 1.6));
  if (r.chance(0.12 * pull)) l.likes++;
  if (!r.chance(HEAT[tier] * pull)) return null;
  const max = Math.min(w * 1.45, Math.max(w * 0.45, w * (0.94 + r.gauss() * 0.15)));
  const buyer = r.pick(BUYERS);
  if (max >= l.price) return { kind: 'sold', listing: l, buyer, amount: l.price };
  const low = r.chance(0.22);
  const amount = Math.max(1, Math.round(max * (low ? r.range(0.4, 0.6) : r.range(0.8, 0.97))));
  if (amount >= l.price || l.offers.length >= 4 || l.offers.some((o) => o.buyer === buyer)) return null;
  const offer: Offer = { id: `o${day}-${oid++}-${r.int(0, 1e6)}`, buyer, amount, max, msg: line(r, low ? LOW : NICE, amount), day };
  l.offers.push(offer);
  return { kind: 'offer', listing: l, offer };
}

export type CounterResult = { ok: true; amount: number; msg: string } | { ok: false; gone: boolean; msg: string };
export function counterOffer(o: Offer, ask: number, r: Rng): CounterResult {
  if (ask <= o.max * 1.02) return { ok: true, amount: ask, msg: r.pick(['deal 🤝', 'ok ok. sending now', 'say less', 'fine, you win']) };
  if (!o.final && ask <= o.max * 1.35) {
    o.amount = Math.max(o.amount, Math.round(o.max * 0.98));
    o.final = true;
    o.msg = `best i can do is $${o.amount}`;
    return { ok: false, gone: false, msg: o.msg };
  }
  return { ok: false, gone: true, msg: r.pick(['nah im good', 'lol no', 'found one cheaper', 'good luck with that']) };
}
export const payout = (amount: number) => Math.round(amount * (1 - FEE) * 100) / 100;
export const brandName = (it: Item) => BRANDS[it.brand].name;
