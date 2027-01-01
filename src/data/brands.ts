import { ASIA, brand } from './brand';
import { DESIGNER_BRANDS } from './packs/designer-brands';
import { EVERYDAY_BRANDS } from './packs/everyday-brands';
import { FASHION_BRANDS } from './packs/fashion-brands';
import { FRESH_BRANDS } from './packs/fresh-brands';
import { FINDS_BRANDS } from './packs/finds-brands';
import { ICONS_BRANDS } from './packs/icons-brands';
import { IMPORTS_BRANDS } from './packs/imports-brands';
import { RACKS_BRANDS } from './packs/racks-brands';
import { STREET_BRANDS } from './packs/street-brands';
import type { Brand } from './types';

const b = brand;
const list: Brand[] = [
  // ---- the stuff that fills every rack ----
  b('george', 'George', 'filler', '#1f3b5c', '#ffffff', 'futuraLight', ASIA, 'George'),
  b('fadedglory', 'Faded Glory', 'filler', '#ead9b5', '#7a2d22', 'serif'),
  b('athleticworks', 'Athletic Works', 'filler', '#d8dbe0', '#1c2a4a', 'sansBold'),
  b('timetru', 'Time and Tru', 'filler', '#ffffff', '#41505f', 'futuraLight'),
  b('merona', 'Merona', 'filler', '#ffffff', '#a02c3a', 'serif'),
  b('mossimo', 'Mossimo Supply Co.', 'filler', '#2c2c2c', '#f1ede4', 'narrow'),
  b('cherokee', 'Cherokee', 'filler', '#f3ecd9', '#2d5a43', 'serif'),
  b('oldnavy', 'Old Navy', 'filler', '#12294e', '#ffffff', 'sansBold'),
  b('gap', 'Gap', 'filler', '#14224a', '#ffffff', 'didone', ASIA, 'GAP'),
  b('hanes', 'Hanes', 'filler', '#ffffff', '#c22034', 'bubbly', ['Honduras', 'El Salvador', 'Haiti'], 'Hanes', 'Beefy-T'),
  b('gildan', 'Gildan', 'filler', '#ffffff', '#1a1a1a', 'sansBold', ['Honduras', 'Nicaragua'], 'GILDAN', 'Heavy Cotton'),
  b('fruit', 'Fruit of the Loom', 'filler', '#ffffff', '#7a2036', 'serif', ['Honduras', 'El Salvador']),
  b('croft', 'Croft & Barrow', 'filler', '#efe6d2', '#33422e', 'serif'),
  b('sonoma', 'Sonoma Life + Style', 'filler', '#e9dfc8', '#7a4a2a', 'serif'),
  b('stjohns', "St. John's Bay", 'filler', '#1d3a34', '#e9d9a9', 'serif'),
  b('arizona', 'Arizona Jean Co.', 'filler', '#d8b98a', '#3b2415', 'western'),
  b('route66', 'Route 66', 'filler', '#ffffff', '#111111', 'cond'),
  b('shein', 'SHEIN', 'filler', '#000000', '#ffffff', 'futuraLight', ['China']),
  b('forever21', 'Forever 21', 'filler', '#f5e94a', '#111111', 'narrow', ASIA, 'FOREVER 21'),
  b('hm', 'H&M', 'filler', '#ffffff', '#cc1f2f', 'script', ASIA, 'H&M', 'DIVIDED'),
  b('hollister', 'Hollister', 'filler', '#2b2f3a', '#e6dcc6', 'serif'),
  b('aero', 'Aéropostale', 'filler', '#22304e', '#ffffff', 'sansBold', ASIA, 'AÉROPOSTALE'),
  b('aeagle', 'American Eagle', 'filler', '#e8e0cf', '#22365c', 'serif'),
  b('charlotte', 'Charlotte Russe', 'filler', '#111111', '#e9b8c4', 'didone'),
  b('danskin', 'Danskin Now', 'filler', '#ffffff', '#b43b77', 'sansBold'),
  b('drscholls', "Dr. Scholl's", 'filler', '#f2c51d', '#1b3c8c', 'sansBold', ['China']),
  b('skechers', 'Skechers', 'filler', '#ffffff', '#1c3f8c', 'sansBold', ['China', 'Vietnam']),
  b('unbranded', 'No brand', 'filler', '#efe9dc', '#7d7568', 'sans', ['China'], 'ONE SIZE'),

  // ---- decent flips ----
  b('nike', 'Nike', 'mid', '#101010', '#ffffff', 'futuraIt', ['Vietnam', 'Indonesia', 'China'], 'NIKE'),
  b('adidas', 'adidas', 'mid', '#14357c', '#ffffff', 'futura', ['Indonesia', 'Vietnam', 'China'], 'adidas'),
  b('champion', 'Champion', 'mid', '#ffffff', '#1c3f94', 'script', ['Mexico', 'U.S.A.', 'Honduras'], 'Champion', 'REVERSE WEAVE'),
  b('levis', "Levi's", 'mid', '#c41230', '#ffffff', 'sansBold', ['Mexico', 'U.S.A.', 'Egypt'], "LEVI'S"),
  b('carhartt', 'Carhartt', 'mid', '#d08a2e', '#ffffff', 'sansBold', ['Mexico', 'U.S.A.'], 'carhartt'),
  b('dickies', 'Dickies', 'mid', '#c8232c', '#ffffff', 'sansBold', ['Mexico', 'Bangladesh']),
  b('wrangler', 'Wrangler', 'mid', '#e8d9b8', '#2a3f77', 'script', ['Mexico', 'U.S.A.']),
  b('polo', 'Polo Ralph Lauren', 'mid', '#14264a', '#ffffff', 'serif', ['China', 'Hong Kong', 'Peru'], 'POLO', 'by Ralph Lauren'),
  b('tommy', 'Tommy Hilfiger', 'mid', '#14213d', '#ffffff', 'narrow', ['Hong Kong', 'China']),
  b('nautica', 'Nautica', 'mid', '#0f2f66', '#f2d13b', 'sansBold', ['Hong Kong', 'China'], 'NAUTICA'),
  b('lacoste', 'Lacoste', 'mid', '#ffffff', '#1f6d3c', 'serif', ['Peru', 'France'], 'LACOSTE'),
  b('northface', 'The North Face', 'mid', '#141414', '#ffffff', 'heavy', ['Bangladesh', 'China'], 'THE NORTH FACE'),
  b('patagonia', 'Patagonia', 'mid', '#1b1b1f', '#ffffff', 'sansBold', ['U.S.A.', 'Vietnam', 'Portugal'], 'patagonia'),
  b('columbia', 'Columbia', 'mid', '#2b4c7a', '#ffffff', 'sansBold', ['Vietnam', 'China']),
  b('harley', 'Harley-Davidson', 'mid', '#111111', '#e8762b', 'cond', ['U.S.A.', 'Mexico'], 'HARLEY-DAVIDSON'),
  b('starter', 'Starter', 'mid', '#18233f', '#ffffff', 'futuraIt', ['Korea', 'U.S.A.'], 'STARTER'),
  b('newbalance', 'New Balance', 'mid', '#ffffff', '#c8102e', 'futuraIt', ['U.S.A.', 'Vietnam'], 'NB'),
  b('converse', 'Converse', 'mid', '#ffffff', '#1a1a1a', 'sansBold', ['U.S.A.', 'Vietnam'], 'CONVERSE', 'ALL★STAR'),
  b('vans', 'Vans', 'mid', '#c8202c', '#ffffff', 'heavy', ['Vietnam', 'China'], 'VANS', 'OFF THE WALL'),
  b('timberland', 'Timberland', 'mid', '#c98a3e', '#2b1c10', 'sansBold', ['Dominican Republic', 'Vietnam']),
  b('docmartens', 'Dr. Martens', 'mid', '#111111', '#f2c400', 'script', ['England', 'Thailand'], 'AirWair', 'WITH BOUNCING SOLES'),
  b('coach', 'Coach', 'mid', '#8a4a24', '#f1dcb8', 'serif', ['U.S.A.', 'China'], 'COACH'),
  b('jansport', 'JanSport', 'mid', '#16243f', '#ffffff', 'sansBold', ['U.S.A.', 'Vietnam']),
  b('vondutch', 'Von Dutch', 'mid', '#111111', '#e0262f', 'script', ['U.S.A.']),
  b('jnco', 'JNCO Jeans', 'mid', '#1a1a1a', '#f2c81e', 'horror', ['U.S.A.'], 'JNCO'),
  b('coogi', 'Coogi', 'mid', '#111111', '#e8c14a', 'serif', ['Australia'], 'COOGI', 'AUSTRALIA'),
  b('vintage', 'Vintage (tag faded)', 'mid', '#efe6cf', '#7e6f55', 'sans', ['U.S.A.'], 'SCREEN STARS', '50/50'),
  b('marcjacobs', 'Marc Jacobs', 'mid', '#111111', '#ffffff', 'heavy', ['China', 'Vietnam'], 'MARC JACOBS'),

  // ---- hype ----
  b('stussy', 'Stüssy', 'hype', '#ffffff', '#111111', 'hand', ['U.S.A.', 'Mexico'], 'Stussy'),
  b('supreme', 'Supreme', 'hype', '#d8101e', '#ffffff', 'futuraIt', ['Canada', 'U.S.A.']),
  b('bape', 'A Bathing Ape', 'hype', '#5d6b3c', '#ead7a8', 'heavy', ['Japan'], 'A BATHING APE'),
  b('palace', 'Palace', 'hype', '#ffffff', '#111111', 'heavy', ['Portugal', 'China'], 'PALACE'),
  b('stoneisland', 'Stone Island', 'hype', '#16181a', '#e0c23a', 'narrow', ['Italy', 'Turkey'], 'STONE ISLAND'),
  b('arcteryx', "Arc'teryx", 'hype', '#15171a', '#ffffff', 'sansBold', ['Canada', 'Vietnam'], "ARC'TERYX"),
  b('jordan', 'Air Jordan', 'hype', '#b5121b', '#ffffff', 'futuraIt', ['Taiwan', 'China'], 'JORDAN'),
  b('yeezy', 'Yeezy', 'hype', '#d9cdb9', '#2a2622', 'narrow', ['China'], 'YEEZY'),
  b('essentials', 'Fear of God Essentials', 'hype', '#e7dfd0', '#3b372f', 'sansBold', ['Vietnam', 'Mexico'], 'ESSENTIALS', 'FEAR OF GOD'),
  b('truereligion', 'True Religion', 'hype', '#e9ddc4', '#8f1d24', 'western', ['U.S.A.']),
  b('evisu', 'Evisu', 'hype', '#f2ead6', '#a8322a', 'serif', ['Japan'], 'EVISU'),
  b('edhardy', 'Ed Hardy', 'hype', '#111111', '#e8b93a', 'black', ['U.S.A.', 'Peru']),
  b('sp5der', 'Sp5der', 'hype', '#e2468f', '#ffffff', 'horror', ['U.S.A.', 'China'], 'SP5DER'),
  b('cdg', 'Comme des Garçons PLAY', 'hype', '#ffffff', '#c8102e', 'futuraLight', ['Japan'], 'PLAY', 'COMME des GARÇONS'),
  b('kapital', 'Kapital', 'hype', '#203a63', '#f4e9cd', 'marker', ['Japan'], 'KAPITAL', 'KOJIMA'),

  // ---- grails ----
  b('chromehearts', 'Chrome Hearts', 'grail', '#111111', '#e9e6de', 'black', ['U.S.A.']),
  b('louisvuitton', 'Louis Vuitton', 'grail', '#4a2e1e', '#d8b277', 'didone', ['France', 'Italy', 'Spain'], 'LOUIS VUITTON', 'PARIS'),
  b('dior', 'Dior', 'grail', '#f4f1ea', '#1b1b1b', 'didone', ['Italy', 'France'], 'DIOR', 'PARIS'),
  b('celine', 'Celine', 'grail', '#111111', '#ffffff', 'futura', ['Italy', 'France'], 'CELINE', 'PARIS'),
  b('gucci', 'Gucci', 'grail', '#efe8d8', '#1c1c1c', 'didone', ['Italy'], 'GUCCI', 'made in italy'),
  b('prada', 'Prada', 'grail', '#141414', '#ffffff', 'didone', ['Italy'], 'PRADA', 'MILANO'),
  b('balenciaga', 'Balenciaga', 'grail', '#ffffff', '#111111', 'narrow', ['Italy', 'Portugal'], 'BALENCIAGA'),
  b('burberry', 'Burberry', 'grail', '#f1e6cd', '#2a2321', 'serif', ['England'], 'BURBERRYS', 'OF LONDON'),
  b('raf', 'Raf Simons', 'grail', '#ffffff', '#111111', 'narrow', ['Belgium', 'Italy'], 'RAF SIMONS'),
  b('rick', 'Rick Owens', 'grail', '#1b1a18', '#cfc6b4', 'futuraLight', ['Italy'], 'RICK OWENS'),
  b('margiela', 'Maison Margiela', 'grail', '#ffffff', '#222222', 'sans', ['Italy'], '0 1 2 3 4 5 6', '10 11 12 13 (14) 22'),
  b('saintlaurent', 'Saint Laurent', 'grail', '#0d0d0d', '#ffffff', 'didone', ['Italy', 'France'], 'SAINT LAURENT', 'PARIS'),
  b('numbernine', 'Number (N)ine', 'grail', '#f0ece2', '#1a1a1a', 'serif', ['Japan'], 'NUMBER (N)INE'),
  b('undercover', 'Undercover', 'grail', '#ffffff', '#111111', 'sansBold', ['Japan'], 'UNDERCOVER', 'JUN TAKAHASHI'),
  b('westwood', 'Vivienne Westwood', 'grail', '#5a1f2c', '#e6c679', 'serif', ['Italy', 'England']),
  b('moncler', 'Moncler', 'grail', '#ffffff', '#1c2f5e', 'futura', ['Italy', 'Romania'], 'MONCLER', 'GRENOBLE'),
  b('fendi', 'Fendi', 'grail', '#f3c53a', '#1a1a1a', 'heavy', ['Italy'], 'FENDI', 'ROMA'),
  b('bottega', 'Bottega Veneta', 'grail', '#3b2a1e', '#e6dcc8', 'futuraLight', ['Italy'], 'BOTTEGA VENETA'),
  ...DESIGNER_BRANDS, ...STREET_BRANDS, ...EVERYDAY_BRANDS, ...FRESH_BRANDS, ...FASHION_BRANDS, ...IMPORTS_BRANDS, ...ICONS_BRANDS, ...FINDS_BRANDS, ...RACKS_BRANDS,
];
export const BRANDS: Record<string, Brand> = Object.fromEntries(list.map((x) => [x.id, x]));
export const BRAND_LIST = list;
