import { BRANDED } from './branded';
import { FILLER } from './filler';
import type { Design, Model, Section } from './types';

export const CATALOG: Design[] = [...FILLER, ...BRANDED];
export const DESIGN: Record<string, Design> = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

/** Which part of the shop a shape hangs in. */
export const SECTION: Record<Model, Section> = {
  tee: 'tees', longsleeve: 'tees', tank: 'womens', babytee: 'womens', dress: 'womens',
  hoodie: 'hoodies', ziphoodie: 'hoodies', crewneck: 'sweats',
  buttonup: 'shirts', polo: 'shirts2', bowling: 'shirts2',
  trucker: 'jackets', bomber: 'jackets', puffer: 'jackets', coat: 'jackets',
  jeans: 'denim', baggy: 'denim', cargos: 'pants', sweats: 'pants', shorts: 'shorts', skirt: 'shorts',
  lowtop: 'shoes', hightop: 'shoes', runner: 'shoes', boot: 'shoes', loafer: 'shoes',
  tote: 'bags', duffel: 'bags', flapbag: 'bags', backpack: 'bags', cap: 'hats', beanie: 'hats', bucket: 'hats',
};
/** What the sorting table writes on the sticker when nobody looks twice. */
export const BASE_PRICE: Record<Section, [number, number]> = {
  jackets: [10, 20], hoodies: [7, 13], tees: [3, 7], sweats: [6, 11], shirts: [5, 9], shirts2: [4, 8], denim: [7, 13], womens: [4, 9], pants: [6, 10], shorts: [4, 7], shoes: [7, 18], bags: [6, 16], hats: [2, 5],
};
