import { brand as b } from '../brand';
import type { Brand } from '../types';

const IMPORT = ['China', 'Korea', 'Pakistan'], USA = ['U.S.A.', 'Mexico'];
/** Odd shoes, 2000s hip-hop labels, nineties mall sportswear and a few quiet European names. */
export const FINDS_BRANDS: Brand[] = [
  b('vibram', 'Vibram FiveFingers', 'mid', '#f2c81e', '#1b1b1d', 'sansBold', ['China', 'Vietnam'], 'vibram', 'FIVEFINGERS'),
  b('repetto', 'Repetto', 'hype', '#f1efe8', '#1b1b1d', 'script', ['France'], 'Repetto', 'PARIS'),
  b('camper', 'Camper', 'mid', '#c8202e', '#ffffff', 'sansBold', ['Spain', 'Vietnam'], 'CAMPER'),
  b('osiris', 'Osiris', 'hype', '#1b1b1d', '#ffffff', 'futuraIt', ['China'], 'OSIRIS', 'SAN DIEGO'),
  b('heelys', 'Heelys', 'mid', '#1b1b1d', '#f0842a', 'futuraIt', ['China'], 'HEELYS'),
  b('etnies', 'etnies', 'mid', '#1b1b1d', '#ffffff', 'futura', ['China', 'Vietnam'], 'etnies'),
  b('minustwo', 'Minus Two', 'hype', '#1b1b1d', '#ffffff', 'narrow', ['China'], 'MINUS TWO', 'NYC'),
  b('ourlegacy', 'Our Legacy', 'hype', '#f1efe8', '#1b1b1d', 'futuraLight', ['Portugal', 'Italy'], 'OUR LEGACY', 'STOCKHOLM'),
  b('cpcompany', 'C.P. Company', 'hype', '#1d2540', '#ffffff', 'sansBold', ['Italy', 'Turkey'], 'C.P. COMPANY', 'BOLOGNA 1971'),
  b('lemaire', 'Lemaire', 'grail', '#ece6d8', '#1b1b1d', 'didone', ['Spain', 'Italy'], 'LEMAIRE', 'PARIS'),
  b('avirex', 'Avirex', 'hype', '#1b1b1d', '#cda64a', 'college', ['U.S.A.', 'Pakistan'], 'AVIREX', 'SPORTSWEAR U.S.A.'),
  b('pellepelle', 'Pelle Pelle', 'hype', '#5a1c26', '#e3c27a', 'script', IMPORT, 'Pelle Pelle', 'MARC BUCHANAN'),
  b('seanjohn', 'Sean John', 'mid', '#1b1b1d', '#ffffff', 'script', IMPORT, 'Sean John'),
  b('southpole', 'Southpole', 'mid', '#1b1b1d', '#ffffff', 'heavy', IMPORT, 'SOUTHPOLE'),
  b('nofear', 'No Fear', 'mid', '#1b1b1d', '#ffffff', 'narrow', USA, 'NO FEAR'),
  b('bigdogs', 'Big Dogs', 'mid', '#1d3f94', '#ffffff', 'heavy', USA, 'BIG DOGS', 'SANTA BARBARA'),
  b('russell', 'Russell Athletic', 'mid', '#1d2c55', '#ffffff', 'sansBold', ['U.S.A.'], 'RUSSELL', 'ATHLETIC'),
  b('nutmeg', 'Nutmeg Mills', 'mid', '#1f5a44', '#ffffff', 'serif', ['U.S.A.'], 'NUTMEG', 'TAMPA, FLORIDA'),
  b('disney', 'The Disney Store', 'mid', '#1d3f94', '#ffffff', 'script', USA, 'Disney', 'THE DISNEY STORE'),
  b('looney', 'Looney Tunes', 'mid', '#d8502a', '#ffffff', 'bubbly', USA, 'LOONEY TUNES', 'WARNER BROS. 1993'),
  b('telfar', 'Telfar', 'hype', '#1b1b1d', '#ffffff', 'futuraLight', ['China'], 'TELFAR', 'NOT FOR YOU, FOR EVERYONE'),
  b('baggu', 'Baggu', 'mid', '#f1efe8', '#1b1b1d', 'futura', ['China', 'Vietnam'], 'BAGGU', 'SAN FRANCISCO'),
  b('skims', 'Skims', 'mid', '#cdb8a4', '#3a2c22', 'sansBold', ['Turkey', 'China'], 'SKIMS'),
  b('kangol', 'Kangol', 'mid', '#1b1b1d', '#ffffff', 'futura', ['England', 'China'], 'KANGOL', 'DESIGN'),
  b('gentlemonster', 'Gentle Monster', 'hype', '#1b1b1d', '#ffffff', 'narrow', ['China', 'Korea'], 'GENTLE MONSTER', 'SEOUL'),
  b('pleasures', 'Pleasures', 'hype', '#1b1b1d', '#f1efe8', 'black', ['U.S.A.', 'China'], 'PLEASURES', 'LOS ANGELES'),
];
