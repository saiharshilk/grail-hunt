import type { FontKey } from '../art/fonts';
import type { Painter } from '../art/painter';

export type Tier = 'filler' | 'mid' | 'hype' | 'grail';
export type Section = 'jackets' | 'hoodies' | 'tees' | 'sweats' | 'shirts' | 'shirts2' | 'denim' | 'womens' | 'pants' | 'shorts' | 'shoes' | 'bags' | 'hats';
export type Model =
  | 'tee' | 'babytee' | 'longsleeve' | 'tank' | 'crewneck' | 'hoodie' | 'ziphoodie' | 'buttonup' | 'bowling' | 'polo' | 'trucker' | 'bomber' | 'puffer' | 'coat' | 'dress'
  | 'jeans' | 'baggy' | 'cargos' | 'sweats' | 'shorts' | 'skirt'
  | 'lowtop' | 'hightop' | 'runner' | 'boot' | 'loafer'
  | 'tote' | 'duffel' | 'flapbag' | 'backpack' | 'cap' | 'beanie' | 'bucket';
export type Fabric = 'jersey' | 'fleece' | 'knit' | 'cable' | 'denim' | 'twill' | 'flannel' | 'nylon' | 'leather' | 'suede' | 'canvas' | 'cord' | 'mesh' | 'satin' | 'wool';

export interface Brand {
  id: string;
  name: string;
  tier: Tier;
  /** woven neck label */
  label: { bg: string; fg: string; font: FontKey; text?: string; sub?: string };
  made: string[];
}
/** a = main cloth colour; b, c, d are accents the artwork picks up */
export interface Colorway { name: string; a: string; b: string; c: string; d: string }
export interface Slots { cord?: string; button?: string; metal?: string; sole?: string; outsole?: string; lace?: string; inner?: string; trim?: string }
export interface Design {
  id: string;
  /** one brand, or several for generic pieces any discount label might have made */
  brands: string[];
  tier: Tier;
  name: string;
  model: Model;
  /** typical resale price in good condition */
  value: number;
  /** relative odds within its tier */
  weight: number;
  fabric: Fabric;
  content: string;
  colors: Colorway[];
  art: (p: Painter, c: Colorway) => void;
  slots?: (c: Colorway) => Slots;
  /** ribbed trims: colour picker and stripes. false turns them off */
  ribs?: false | ((c: Colorway) => [string, string[]?]);
  stitch?: string;
  era?: string;
  /** worth reading on the item card */
  note?: string;
}
