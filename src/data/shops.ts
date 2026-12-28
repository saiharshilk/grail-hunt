/** The five stores in town: floor plan, what they stock, how they price it and what makes each worth the bus. */
import MAIN from './layout.json';
import SIGNS from './signs.json';
import SIGNS_ENCORE from './signs-encore.json';
import SIGNS_OUTLET from './signs-outlet.json';
import SIGNS_REWIND from './signs-rewind.json';
import SIGNS_SOLE from './signs-sole.json';
import ENCORE from './stores/encore.json';
import OUTLET from './stores/outlet.json';
import REWIND from './stores/rewind.json';
import SOLE from './stores/sole.json';
import type { Design, Section, Tier } from './types';

export interface Rack { id: string; x: number; z: number; len: number; slots: number; section: string; sections?: string[]; sign: string }
export interface Bin { id: string; x: number; z: number; w: number; d: number; h: number; slots: number; price: number; sign: string }
export interface Shelf { id: string; kind: string; x: number; z: number; rot: number; w: number; d: number; levels: number[]; per: number; sign: string; top: number; price?: number }
export interface Case { id: string; x: number; z: number; rot: number; w: number; d: number; slots: number; sign: string }
export interface Theme { gain?: number; tint?: number[]; floor: string; wall: string[]; ceiling: string; wood: string; sign: string; sign2: string; ink: string; name: string; tag: string; font: string; nameBg: string; nameInk: string }
export interface Layout {
  room: { w: number; d: number; h: number }; railY: number; racks: Rack[]; bins: Bin[]; shelves: Shelf[]; case: Case | null;
  counter: { x: number; z: number; w: number; d: number }; door: { x: number; w: number }; spawn: { x: number; z: number; yaw: number };
  /** where shoppers walk: aisles along x, the two cross aisles, and how far along they go */
  aisles?: number[]; links?: number[]; walk?: number[];
  /** other furniture nobody can walk through: x z w d */
  blocks?: number[][];
  theme?: Theme;
}
type Odds = Record<Tier, number>;
type Range = [number, number];
export interface Shop {
  id: string;
  name: string;
  kind: string;
  /** one line on the town map */
  blurb: string;
  /** what turns up here and nowhere as often */
  known: string;
  /** 1 to 4 dollar signs */
  cost: number;
  fare: number;
  layout: Layout;
  signs: string[];
  /** model and lightmap file suffix */
  files: string;
  at: { x: number; y: number };
  odds: Odds;
  /** how often staff recognise a piece, and the share of its value they then ask */
  spotted: Record<Tier, { chance: number; ask: Range }>;
  /** what an unrecognised piece costs, as a share of its value. Without it, the usual sorting-table price */
  slip?: Range;
  /** no coloured tag sales */
  fixed?: boolean;
  sections: Section[];
  luck: number;
  glass: { grail: number; from: number; to: number; ask: Range };
  /** how much this store wants a design: 0 never, 1 as usual */
  wants: (d: Design) => number;
}
const set = (s: string) => new Set(s.split(' '));
/** Runway and archive names people hunt for in vintage shops, not on a consignment floor. */
const ARCHIVE = set('raf numbernine undercover supreme stoneisland kapital chromehearts westwood rick helmutlang humanmade cactusjack junya margiela yohji issey gaultier visvim');
const SNEAKER = set('nike offwhite cactusjack jordan');
const LUXE_HYPE = set('ami kitsune apc casablanca goldengoose commonprojects ganni sportyrich diesel acne marni missoni loewe issey amiri mihara visvim givenchy burberry gucci mcqueen moncler jacquemus');
const LUXE_MID = set('coach katespade toryburch marcjacobs michaelkors longchamp dooney theory allsaints reformation hugoboss brooksbrothers armaniex samedelman barbour frye freepeople lululemon aritzia dale pendleton rayban juicy');
const PREPPY = set('jcrew brooksbrothers uniqlo zara theory toryburch katespade michaelkors longchamp verabradley dansko lululemon aritzia hugoboss reformation samedelman llbean dooney veja brandy');
const DRESSY = set('pump maryjane loafer cowboyboot sheepskin tabi boatshoe sandal chelsea');
const GARMENT: Section[] = ['tees', 'womens', 'shorts', 'sweats', 'shirts2', 'hoodies'];

export const SHOPS: Shop[] = [
  {
    id: 'second', name: 'Second Chances', kind: 'Thrift store', blurb: 'A bit of everything, priced by people who mostly know what they have.', known: 'Anything at all, now and then', cost: 1, fare: 0,
    layout: MAIN as Layout, signs: SIGNS, files: '', at: { x: 46, y: 52 },
    odds: { grail: 0.006, hype: 0.032, mid: 0.2, filler: 0.762 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.87, ask: [0.42, 0.85] }, hype: { chance: 0.86, ask: [0.4, 0.75] }, grail: { chance: 0.72, ask: [0.3, 0.6] } },
    sections: GARMENT, luck: 0.6, glass: { grail: 0.4, from: 60, to: 2000, ask: [0.5, 0.72] }, wants: () => 1,
  },
  {
    id: 'outlet', name: 'Last Stop Outlet', kind: 'Dollar bins', blurb: 'Nine bins of what no other store could sell. Everything is a dollar. Almost all of it is worth less.', known: 'Any grail in town, for $1. Hardly ever.', cost: 1, fare: 2,
    layout: OUTLET as Layout, signs: SIGNS_OUTLET, files: '-outlet', at: { x: 14, y: 78 },
    odds: { grail: 0.0007, hype: 0.003, mid: 0.03, filler: 0.9663 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0, ask: [0, 0] }, hype: { chance: 0, ask: [0, 0] }, grail: { chance: 0, ask: [0, 0] } },
    sections: [...GARMENT, 'jackets', 'denim', 'pants', 'shirts'], luck: 1, glass: { grail: 0, from: 0, to: 0, ask: [0, 0] }, wants: () => 1,
  },
  {
    id: 'rewind', name: 'Rewind Vintage', kind: 'Vintage and streetwear', blurb: 'Nineties sportswear, band tees and streetwear. The owner reads price guides for fun.', known: 'Raf Simons, Number (N)ine, Undercover, Supreme, Chrome Hearts', cost: 2, fare: 3,
    layout: REWIND as Layout, signs: SIGNS_REWIND, files: '-rewind', at: { x: 72, y: 72 },
    odds: { grail: 0.018, hype: 0.17, mid: 0.52, filler: 0.292 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.93, ask: [0.55, 0.95] }, hype: { chance: 0.92, ask: [0.52, 0.9] }, grail: { chance: 0.85, ask: [0.45, 0.8] } },
    slip: [0.2, 0.4], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 0.85, from: 300, to: 10000, ask: [0.6, 0.85] },
    wants: (d) => (d.tier === 'grail' ? (ARCHIVE.has(d.brands[0]) ? 1 : 0) : d.tier === 'hype' ? (LUXE_HYPE.has(d.brands[0]) ? 0.12 : 1) : d.tier === 'mid' ? (PREPPY.has(d.brands[0]) ? 0.12 : 1) : 1),
  },
  {
    id: 'sole', name: 'Sole Exchange', kind: 'Sneaker resale', blurb: 'A wall of pairs. They check the soles, the box and the group chat before they price anything.', known: 'Red Octobers, Off-White, Travis Scott, Chunky Dunkys', cost: 3, fare: 3,
    layout: SOLE as Layout, signs: SIGNS_SOLE, files: '-sole', at: { x: 80, y: 38 },
    odds: { grail: 0.014, hype: 0.3, mid: 0.536, filler: 0.15 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.93, ask: [0.55, 0.95] }, hype: { chance: 0.93, ask: [0.55, 0.92] }, grail: { chance: 0.9, ask: [0.55, 0.88] } },
    slip: [0.22, 0.42], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 0.3, from: 150, to: 10000, ask: [0.6, 0.86] },
    wants: (d) => (d.tier === 'grail' ? (SNEAKER.has(d.brands[0]) ? 4 : DRESSY.has(d.model) || !['lowtop', 'hightop', 'runner', 'airmax', 'slim'].includes(d.model) ? 0 : 0.5) : PREPPY.has(d.brands[0]) || LUXE_HYPE.has(d.brands[0]) || DRESSY.has(d.model) ? 0.1 : 1),
  },
  {
    id: 'encore', name: 'Encore', kind: 'Luxury consignment', blurb: 'Real designer pieces on every rail, at prices to match. Bring money and an eye for the odd mistake.', known: 'Hermès, Chanel, Dior, Louis Vuitton, Celine, Gucci', cost: 4, fare: 5,
    layout: ENCORE as Layout, signs: SIGNS_ENCORE, files: '-encore', at: { x: 34, y: 20 },
    odds: { grail: 0.42, hype: 0.33, mid: 0.25, filler: 0 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.92, ask: [0.65, 1] }, hype: { chance: 0.92, ask: [0.62, 0.98] }, grail: { chance: 0.92, ask: [0.6, 0.95] } },
    slip: [0.3, 0.5], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 1, from: 1400, to: 20000, ask: [0.66, 0.9] },
    wants: (d) => (d.tier === 'filler' ? 0 : d.tier === 'grail' ? (['supreme', 'nike', 'offwhite', 'cactusjack', 'humanmade', 'kapital', 'stoneisland'].includes(d.brands[0]) ? 0 : ARCHIVE.has(d.brands[0]) ? 0.35 : 1) : d.tier === 'hype' ? (LUXE_HYPE.has(d.brands[0]) ? 1 : 0) : LUXE_MID.has(d.brands[0]) ? 1 : 0),
  },
];
export const SHOP = Object.fromEntries(SHOPS.map((s) => [s.id, s])) as Record<string, Shop>;

export interface Container { id: string; shop: string; kind: 'rack' | 'bin' | 'shelf' | 'case'; slots: number; sections: Section[]; price?: number; fill: number }
/** How full the racks and shelves are kept. */
const FILL = { rack: 0.95, shelf: 0.72 };
export const CONTAINERS: Container[] = SHOPS.flatMap(({ id: shop, layout: l, sections }): Container[] => [
  ...l.racks.map((r): Container => ({ id: r.id, shop, kind: 'rack', slots: r.slots, sections: (r.sections ?? [r.section]) as Section[], fill: FILL.rack })),
  ...l.bins.map((b): Container => ({ id: b.id, shop, kind: 'bin', slots: b.slots, sections, price: b.price, fill: 1 })),
  ...l.shelves.map((s): Container => ({ id: s.id, shop, kind: 'shelf', slots: s.levels.length * s.per, sections: [s.kind as Section], price: s.price, fill: FILL.shelf })),
  ...(l.case ? [{ id: l.case.id, shop, kind: 'case' as const, slots: l.case.slots, sections: [], fill: 1 }] : []),
]);
export const containersOf = (shop: string) => CONTAINERS.filter((c) => c.shop === shop);
