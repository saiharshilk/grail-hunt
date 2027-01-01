import { BRANDED } from './branded';
import { DESIGNER } from './packs/designer';
import { EVERYDAY } from './packs/everyday';
import { FASHION } from './packs/fashion';
import { FINDS } from './packs/finds';
import { FRESH } from './packs/fresh';
import { ICONS } from './packs/icons';
import { IMPORTS } from './packs/imports';
import { RACKS } from './packs/racks';
import { STREET } from './packs/street';
import { FILLER } from './filler';
import type { Design, Model, Section } from './types';

export const CATALOG: Design[] = [...FILLER, ...BRANDED, ...DESIGNER, ...STREET, ...EVERYDAY, ...FRESH, ...FASHION, ...IMPORTS, ...ICONS, ...FINDS, ...RACKS];
export const DESIGN: Record<string, Design> = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

/** Which part of the shop a shape hangs in. */
export const SECTION: Record<Model, Section> = {
  tee: 'tees', longsleeve: 'tees', tank: 'womens', babytee: 'womens', dress: 'womens',
  hoodie: 'hoodies', ziphoodie: 'hoodies', crewneck: 'sweats',
  buttonup: 'shirts', polo: 'shirts2', bowling: 'shirts2',
  trucker: 'jackets', bomber: 'jackets', puffer: 'jackets', coat: 'jackets', ma1: 'jackets', balmacaan: 'jackets',
  jeans: 'denim', baggy: 'denim', cargos: 'pants', sweats: 'pants', shorts: 'shorts', skirt: 'shorts',
  lowtop: 'shoes', hightop: 'shoes', runner: 'shoes', boot: 'shoes', loafer: 'shoes',
  vest: 'jackets', moto: 'jackets', blazer: 'jackets', parka: 'jackets', trackjacket: 'jackets', quarterzip: 'sweats', cardigan: 'sweats', turtleneck: 'sweats', sweatervest: 'sweats',
  jersey: 'shirts2', hoops: 'shirts2', cami: 'womens', overalls: 'denim', flares: 'denim', jorts: 'shorts', maxiskirt: 'womens',
  slide: 'shoes', clog: 'shoes', pump: 'shoes', cowboyboot: 'shoes', tabi: 'shoes',
  airmax: 'shoes', shox: 'shoes', foamposite: 'shoes', pods: 'shoes', cushion: 'shoes', slim: 'shoes', platform: 'shoes', wallabee: 'shoes', sheepskin: 'shoes', chelsea: 'shoes', boatshoe: 'shoes', foamrunner: 'shoes', maryjane: 'shoes', sandal: 'shoes', trailsandal: 'shoes', ballet: 'shoes', toeshoe: 'shoes', kneeboot: 'shoes', watch: 'accessories',
  saddle: 'bags', messenger: 'bags', beltbag: 'bags', handbag: 'bags', bucketbag: 'bags', beret: 'hats', cowboyhat: 'hats', trapper: 'hats',
  belt: 'accessories', scarf: 'accessories', shades: 'accessories', chain: 'accessories',
  tote: 'bags', duffel: 'bags', flapbag: 'bags', backpack: 'bags', cap: 'hats', beanie: 'hats', bucket: 'hats',
};
/** What the sorting table writes on the sticker when nobody looks twice. */
export const BASE_PRICE: Record<Section, [number, number]> = {
  jackets: [10, 20], hoodies: [7, 13], tees: [3, 7], sweats: [6, 11], shirts: [5, 9], shirts2: [4, 8], denim: [7, 13], womens: [4, 9], pants: [6, 10], shorts: [4, 7], shoes: [7, 18], bags: [6, 16], hats: [2, 5], accessories: [2, 7],
};
