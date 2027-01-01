/** The stores in town: floor plan, what they stock, how they price it and what makes each worth the bus. */
import MAIN from './layout.json';
import SIGNS from './signs.json';
import SIGNS_ENCORE from './signs-encore.json';
import SIGNS_HOME from './signs-home.json';
import SIGNS_KURA from './signs-kura.json';
import SIGNS_OUTLET from './signs-outlet.json';
import SIGNS_REWIND from './signs-rewind.json';
import SIGNS_RUMMAGE from './signs-rummage.json';
import SIGNS_SOLE from './signs-sole.json';
import SIGNS_SUMMIT from './signs-summit.json';
import ENCORE from './stores/encore.json';
import HOME_PLAN from './stores/home.json';
import KURA from './stores/kura.json';
import OUTLET from './stores/outlet.json';
import REWIND from './stores/rewind.json';
import RUMMAGE from './stores/rummage.json';
import SOLE from './stores/sole.json';
import SUMMIT from './stores/summit.json';
import type { Design, Section, Tier } from './types';

export interface Rack { id: string; x: number; z: number; len: number; slots: number; section: string; sections?: string[]; sign: string }
export interface Bin { id: string; x: number; z: number; w: number; d: number; h: number; slots: number; price: number; sign: string }
export interface Shelf { id: string; kind: string; x: number; z: number; rot: number; w: number; d: number; levels: number[]; per: number; sign: string; top: number; price?: number }
export interface Case { id: string; x: number; z: number; rot: number; w: number; d: number; slots: number; sign: string }
export interface Theme { gain?: number; tint?: number[]; floor: string; wall: string[]; ceiling: string; wood: string; sign: string; sign2: string; ink: string; name: string; tag: string; font: string; nameBg: string; nameInk: string }
export interface Layout {
  /** your own place: nobody behind a till, no strangers */
  home?: boolean;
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
  /** shorter name under the pin on the town map */
  short?: string;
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
const ARCHIVE = set('raf numbernine undercover supreme stoneisland kapital chromehearts westwood rick helmutlang humanmade cactusjack junya margiela yohji issey gaultier visvim sacai mastermind acne ovo');
const SNEAKER = set('nike offwhite cactusjack jordan ovo vans');
const LUXE_HYPE = set('ami kitsune apc casablanca goldengoose commonprojects ganni sportyrich diesel acne marni missoni loewe issey amiri mihara visvim givenchy burberry gucci mcqueen moncler jacquemus sacai auralee veilance lanvin ourlegacy cpcompany repetto telfar gentlemonster tods autry stuartweitzman mcm tagheuer houseofcb');
const LUXE_MID = set('coach katespade toryburch marcjacobs michaelkors longchamp dooney theory allsaints reformation hugoboss brooksbrothers armaniex samedelman barbour frye freepeople lululemon aritzia dale pendleton rayban juicy ferragamo escada stjohn aquascutum brunomagli');
const PREPPY = set('jcrew brooksbrothers uniqlo zara theory toryburch katespade michaelkors longchamp verabradley dansko lululemon aritzia hugoboss reformation samedelman llbean dooney veja brandy');
const DRESSY = set('pump ballet kneeboot maryjane loafer cowboyboot sheepskin tabi boatshoe sandal chelsea');
/** What the congregation has in its closets. */
const ATTIC_GRAIL = set('chanel hermes dior burberry gucci versace louisvuitton missoni celine fendi westwood dolce issey acne omega loropiana');
const ATTIC = set('pendleton woolrich llbean eddiebauer dale stetson coach dooney brooksbrothers jcrew levis wrangler lacoste polo columbia harley wilsons tonylama frye longchamp verabradley katespade dansko nautica starter champion lee toryburch barbour hardrock rayban docmartens redwing majestic guess ferragamo gunnesax lauraashley escada stjohn aquascutum londonfog aigner vera lanz membersonly brunomagli bobmackie russell nutmeg disney looney bigdogs kangol bass casio swatch seiko tommybahama reynspooner lilly dvf johndeere lesportsac kipling hunter tumi');
const TRAIL_GRAIL = set('moncler stoneisland supreme descente');
const TRAIL_HYPE = set('cpcompany arcteryx salomon snowpeak marmot northface stoneisland visvim birkenstock ugg carharttwip andwander goldwin canadagoose mammut klattermusen norrona veilance roa nanamica');
const TRAIL = set('patagonia northface columbia llbean eddiebauer woolrich carhartt timberland redwing fjallraven cotopaxi gramicci barbour jansport timbuk2 hoka oncloud brooks saucony blundstone sperry birkenstock dickies burton oakley dansko pendleton haglofs rab osprey merrell keen lasportiva danner hellyhansen mtnhardwear rei smartwool vibram hunter');
const TOKYO_GRAIL = set('undercover numbernine yohji issey junya kapital visvim humanmade sacai mastermind acne');
const TOKYO = set('bape evisu cdg kapital humanmade neighborhood wtaps onitsuka mizuno hysteric needles issey visvim mihara snowpeak undercover wackomaria sacai porter cavempt mastermind nanamica auralee engineered fragment goodenough momotaro buzzrickson andwander goldwin acne sunsurf');
const TOKYO_MID = set('asics onitsuka uniqlo levis champion schott polo redwing carhartt dickies coogi converse vans newbalance harley wrangler vintage oakley rayban jansport beams muji edwin xlarge milkfed casio seiko');
const GARMENT: Section[] = ['tees', 'womens', 'shorts', 'sweats', 'shirts2', 'hoodies'];

export const SHOPS: Shop[] = [
  {
    id: 'second', name: 'Second Chances', kind: 'Thrift store', blurb: 'A bit of everything, priced by people who mostly know what they have.', known: 'Anything at all, now and then', cost: 1, fare: 0,
    layout: MAIN as Layout, signs: SIGNS, files: '', at: { x: 46, y: 52 },
    odds: { grail: 0.0052, hype: 0.0368, mid: 0.2, filler: 0.758 },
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
    id: 'rewind', name: 'Rewind Vintage', kind: 'Vintage and streetwear', blurb: 'Nineties sportswear, band tees and streetwear. The owner reads price guides for fun.', known: 'Cactus Jack, OVO, Supreme, Raf Simons, Chrome Hearts', cost: 2, fare: 3,
    layout: REWIND as Layout, signs: SIGNS_REWIND, files: '-rewind', at: { x: 72, y: 72 },
    odds: { grail: 0.018, hype: 0.17, mid: 0.52, filler: 0.292 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.93, ask: [0.55, 0.95] }, hype: { chance: 0.92, ask: [0.52, 0.9] }, grail: { chance: 0.85, ask: [0.45, 0.8] } },
    slip: [0.2, 0.4], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 0.85, from: 300, to: 10000, ask: [0.6, 0.85] },
    wants: (d) => (d.tier === 'grail' ? (ARCHIVE.has(d.brands[0]) ? 1 : 0) : d.tier === 'hype' ? (d.brands[0] === 'acne' ? 1 : LUXE_HYPE.has(d.brands[0]) ? 0.12 : 1) : d.tier === 'mid' ? (PREPPY.has(d.brands[0]) ? 0.12 : 1) : 1),
  },
  {
    id: 'sole', name: 'Sole Exchange', kind: 'Sneaker resale', blurb: 'A wall of pairs. They check the soles, the box and the group chat before they price anything.', known: 'Travis Scott, Red Octobers, OVO, Off-White, Chunky Dunkys', cost: 3, fare: 3,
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
    wants: (d) => (d.tier === 'filler' ? 0 : d.tier === 'grail' ? (['supreme', 'nike', 'offwhite', 'cactusjack', 'humanmade', 'kapital', 'stoneisland', 'descente'].includes(d.brands[0]) ? 0 : ARCHIVE.has(d.brands[0]) ? 0.35 : 1) : d.tier === 'hype' ? (LUXE_HYPE.has(d.brands[0]) ? 1 : 0) : LUXE_MID.has(d.brands[0]) ? 1 : 0),
  },
  {
    id: 'rummage', name: 'St. Brenda’s Rummage', short: 'St. Brenda’s', kind: 'Church basement sale', blurb: 'Everything was donated, nothing was looked up. Marjorie prices by how nice the color is.', known: 'Somebody’s grandmother’s Chanel, for what the coat rack paid', cost: 1, fare: 2,
    layout: RUMMAGE as Layout, signs: SIGNS_RUMMAGE, files: '-rummage', at: { x: 10, y: 17 },
    odds: { grail: 0.0032, hype: 0.004, mid: 0.085, filler: 0.9078 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.12, ask: [0.3, 0.6] }, hype: { chance: 0.12, ask: [0.2, 0.5] }, grail: { chance: 0.12, ask: [0.05, 0.25] } },
    sections: GARMENT, luck: 0.8, glass: { grail: 0, from: 0, to: 0, ask: [0, 0] },
    wants: (d) => (d.tier === 'grail' ? (ATTIC_GRAIL.has(d.brands[0]) ? 1 : 0) : d.tier === 'hype' ? (LUXE_HYPE.has(d.brands[0]) ? 1 : 0.1) : d.tier === 'mid' ? (ATTIC.has(d.brands[0]) ? 1 : 0.1) : ['talbots', 'lizclaiborne', 'alfreddunner', 'quacker', 'whitestag', 'jaclyn'].includes(d.brands[0]) ? 2.5 : 1),
  },
  {
    id: 'summit', name: 'Summit Exchange', kind: 'Outdoor gear', blurb: 'Shells, fleece and boots that have seen weather. Staff can tell a real zipper by the sound.', known: 'Arc’teryx, Canada Goose, Moncler, Descente, the Leopard Nuptse', cost: 2, fare: 3,
    layout: SUMMIT as Layout, signs: SIGNS_SUMMIT, files: '-summit', at: { x: 114, y: 22 },
    odds: { grail: 0.009, hype: 0.15, mid: 0.541, filler: 0.3 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.92, ask: [0.52, 0.92] }, hype: { chance: 0.92, ask: [0.52, 0.9] }, grail: { chance: 0.88, ask: [0.5, 0.85] } },
    slip: [0.2, 0.4], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 0.35, from: 150, to: 10000, ask: [0.58, 0.84] },
    wants: (d) => (d.tier === 'grail' ? (TRAIL_GRAIL.has(d.brands[0]) && ['puffer', 'vest', 'parka', 'trackjacket', 'trucker'].includes(d.model) ? 1 : 0) : d.tier === 'hype' ? (TRAIL_HYPE.has(d.brands[0]) || /ACG/.test(d.name) ? 1 : 0) : d.tier === 'mid' ? (TRAIL.has(d.brands[0]) ? 1 : 0) : 1),
  },
  {
    id: 'kura', name: 'Kura Tokyo', kind: 'Japanese imports', blurb: 'Two suitcases a week from Harajuku and Koenji. Small, dense and priced in someone’s head in yen.', known: 'Undercover, Number (N)ine, Sacai, Mastermind, Kapital, Acne Studios', cost: 3, fare: 4,
    layout: KURA as Layout, signs: SIGNS_KURA, files: '-kura', at: { x: 114, y: 58 },
    odds: { grail: 0.03, hype: 0.36, mid: 0.46, filler: 0.15 },
    spotted: { filler: { chance: 0, ask: [0, 0] }, mid: { chance: 0.92, ask: [0.55, 0.95] }, hype: { chance: 0.92, ask: [0.55, 0.93] }, grail: { chance: 0.9, ask: [0.5, 0.88] } },
    slip: [0.22, 0.42], fixed: true, sections: GARMENT, luck: 1, glass: { grail: 1, from: 200, to: 10000, ask: [0.6, 0.86] },
    wants: (d) => (d.tier === 'grail' ? (TOKYO_GRAIL.has(d.brands[0]) ? 1 : 0) : d.tier === 'hype' ? (TOKYO.has(d.brands[0]) ? 1 : 0) : d.tier === 'mid' ? (TOKYO_MID.has(d.brands[0]) ? 1 : 0) : 1),
  },
];
/** Where you live. A place on the map like the stores, but nothing in it is for sale. */
export const HOME: Shop = {
  id: 'home', name: 'Home', kind: 'Your place', blurb: 'Six rails, a wall of shoes and one good glass case. Everything you decide to keep hangs here.', known: 'Whatever you could not bring yourself to sell', cost: 0, fare: 0,
  layout: HOME_PLAN as Layout, signs: SIGNS_HOME, files: '-home', at: { x: 97, y: 73 },
  odds: { grail: 0, hype: 0, mid: 0, filler: 0 }, spotted: SHOPS[0].spotted, fixed: true, sections: [], luck: 0, glass: { grail: 0, from: 0, to: 0, ask: [0, 0] }, wants: () => 0,
};
export const SHOP = Object.fromEntries([...SHOPS, HOME].map((s) => [s.id, s])) as Record<string, Shop>;

export interface Container { id: string; shop: string; kind: 'rack' | 'bin' | 'shelf' | 'case'; slots: number; sections: Section[]; price?: number; fill: number }
/** How full the racks and shelves are kept. */
const FILL = { rack: 0.95, shelf: 0.72 };
const fixtures = ({ id: shop, layout: l, sections }: Shop): Container[] => [
  ...l.racks.map((r): Container => ({ id: r.id, shop, kind: 'rack', slots: r.slots, sections: (r.sections ?? [r.section]) as Section[], fill: FILL.rack })),
  ...l.bins.map((b): Container => ({ id: b.id, shop, kind: 'bin', slots: b.slots, sections, price: b.price, fill: 1 })),
  ...l.shelves.map((s): Container => ({ id: s.id, shop, kind: 'shelf', slots: s.levels.length * s.per, sections: [s.kind as Section], price: s.price, fill: FILL.shelf })),
  ...(l.case ? [{ id: l.case.id, shop, kind: 'case' as const, slots: l.case.slots, sections: [], fill: 1 }] : []),
];
export const CONTAINERS: Container[] = SHOPS.flatMap(fixtures);
/** The rails and shelves at home. Not stock, so nothing is ever rolled into them. */
export const CLOSET: Container[] = fixtures(HOME);
export const containersOf = (shop: string) => CONTAINERS.filter((c) => c.shop === shop);
