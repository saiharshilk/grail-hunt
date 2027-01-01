/** Every 3D shape in the game and what kind of thing it is. Add a shape here first. */
export const TOPS = ['tee', 'babytee', 'longsleeve', 'tank', 'crewneck', 'hoodie', 'ziphoodie', 'buttonup', 'bowling', 'polo', 'trucker', 'bomber', 'puffer', 'coat', 'dress', 'vest', 'cardigan', 'turtleneck', 'moto', 'blazer', 'parka', 'quarterzip', 'trackjacket', 'jersey', 'hoops', 'sweatervest', 'cami', 'overalls', 'ma1', 'balmacaan'] as const;
export const BOTTOMS = ['jeans', 'baggy', 'cargos', 'sweats', 'shorts', 'skirt', 'flares', 'jorts', 'maxiskirt'] as const;
export const SHOES = ['lowtop', 'hightop', 'runner', 'boot', 'loafer', 'slide', 'clog', 'pump', 'cowboyboot', 'tabi',
  'airmax', 'shox', 'foamposite', 'pods', 'cushion', 'slim', 'platform', 'wallabee', 'sheepskin', 'chelsea', 'boatshoe', 'foamrunner', 'maryjane', 'sandal', 'trailsandal', 'ballet', 'toeshoe', 'kneeboot'] as const;
export const BAGS = ['tote', 'duffel', 'flapbag', 'backpack', 'saddle', 'messenger', 'beltbag', 'handbag', 'bucketbag'] as const;
export const HATS = ['cap', 'beanie', 'bucket', 'beret', 'cowboyhat', 'trapper'] as const;
export const ACCESSORIES = ['belt', 'scarf', 'shades', 'chain', 'watch'] as const;
export type Model = (typeof TOPS)[number] | (typeof BOTTOMS)[number] | (typeof SHOES)[number] | (typeof BAGS)[number] | (typeof HATS)[number] | (typeof ACCESSORIES)[number];
export const MODELS: Model[] = [...TOPS, ...BOTTOMS, ...SHOES, ...BAGS, ...HATS, ...ACCESSORIES];
const has = (l: readonly string[]) => { const s = new Set(l); return (m: string) => s.has(m); };
export const isTop = has(TOPS), isBottom = has(BOTTOMS), isShoe = has(SHOES);
export const isGarment = (m: string) => isTop(m) || isBottom(m);
/** Knitted hem, cuffs and neck unless a design says otherwise. */
export const isRibbed = has(['crewneck', 'hoodie', 'ziphoodie', 'bomber', 'ma1', 'sweats', 'cardigan', 'turtleneck', 'quarterzip', 'trackjacket', 'sweatervest']);
/** Hard goods: picture area in metres (width, height). Garments get theirs from garment-meta.json, shoes use their own space. */
export const PICTURE: Partial<Record<Model, [number, number]>> = {
  tote: [0.36, 0.3], duffel: [0.46, 0.25], flapbag: [0.26, 0.17], backpack: [0.3, 0.42], saddle: [0.26, 0.2], messenger: [0.38, 0.28], beltbag: [0.3, 0.14], handbag: [0.32, 0.23], bucketbag: [0.24, 0.27],
  cap: [0.176, 0.125], beanie: [0.189, 0.175], bucket: [0.3, 0.15], beret: [0.27, 0.09], cowboyhat: [0.38, 0.17], trapper: [0.24, 0.2],
  belt: [0.3, 0.04], scarf: [0.22, 0.3], shades: [0.15, 0.055], chain: [0.2, 0.22], watch: [0.036, 0.036],
};
