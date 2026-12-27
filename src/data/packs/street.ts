/** Streetwear and sneakers: the hype rack, plus a handful of pairs people queue overnight for. */
import { shade } from '../../art/color';
import * as m from '../../art/marks';
import * as s from '../../art/marks-street';
import { cw, def, type Def } from '../def';
import type { Design, Tier } from '../types';

const OUT: Design[] = [];
let tier: Tier = 'hype';
const add = (brand: string, name: string, model: Def['model'], value: number, fabric: Def['fabric'], colors: Def['colors'], art: Def['art'], o: Partial<Def> = {}) =>
  void OUT.push(def(tier, { brands: [brand], name, model, value, fabric, colors, art, ...o }));
type P = Parameters<Def['art']>[0];
const SUP = '#d8101e';
const steel = () => ({ metal: '#c3c6ca' });
const copper = () => ({ metal: '#c98e4b' });

/** Frayed hole with the white weft still hanging on. */
const rip = (p: P, x: number, y: number, w: number, h: number, under = '#3a3230') => {
  p.poly([[x - w / 2, y - h * 0.2], [x - w * 0.2, y - h / 2], [x + w * 0.3, y - h * 0.42], [x + w / 2, y + h * 0.1], [x + w * 0.15, y + h / 2], [x - w * 0.35, y + h * 0.4]], under);
  for (let i = 0; i < h / 0.42; i++) {
    const v = y - h * 0.46 + i * 0.42 + p.rng.range(-0.1, 0.1), k = 0.5 - Math.abs((v - y) / h) * 0.3;
    p.poly([[x - w * k, v], [x + w * p.rng.range(-0.1, 0.1), v + 0.35], [x + w * k, v + p.rng.range(-0.2, 0.2)]], undefined, i % 3 ? '#e9e6dc' : '#b9b5aa', 0.22, false);
  }
};
/** Studio-floor paint: specks, drips and the odd loaded brush. */
const splatter = (p: P, cols: string[], n: number) => {
  const r = p.rng;
  for (let i = 0; i < n; i++) {
    const x = r.range(-0.5, 0.5) * p.w, y = p.top + r.next() * p.h, k = r.range(0.12, 0.5), col = r.pick(cols);
    p.circle(x, y, k, col);
    if (r.chance(0.12)) for (let j = 0; j < 9; j++) p.circle(x + r.gauss() * 2.4, y + r.gauss() * 2.4, r.range(0.1, 0.45), col);
    if (r.chance(0.05)) p.rect(x - k * 0.3, y, k * 0.6, r.range(1.5, 5), col);
  }
};

// =====================================================================  Stüssy
add('stussy', 'Tribe Varsity Jacket', 'bomber', 190, 'wool', cw('Black/Cream #1c1c1f #e9e0c9 #c8202e|Forest/Cream #23452f #e9e0c9 #e0ab35|Burgundy/Black #5e1c26 #1c1c1f #e9e0c9'), (p, c) => {
  p.fill(c.a);
  p.sleeves(c.b);
  p.front(() => {
    p.text('S', 13, 22, { font: 'college', size: 11, color: c.c, stroke: c.b, sw: 0.45 });
    m.stussy(p, -13, 22, 3.8, c.b);
  }).back(() => {
    m.stussy(p, 0, 17, 9, c.b);
    p.circle(0, 34, 11.4, c.c, c.b, 0.7).circle(0, 34, 8, c.a, c.b, 0.4);
    p.text('INTERNATIONAL', 0, 27.6, { font: 'college', size: 1.9, color: c.b, arc: 9.6 });
    p.text('SS', 0, 34.3, { font: 'college', size: 9, color: c.b });
    p.text('STUSSY TRIBE', 0, 51, { font: 'college', size: 4, color: c.b });
  }).onSleeves((k, L) => { if (k > 0) p.text('IST', -2, L * 0.4, { font: 'college', size: 4.2, color: c.b === '#1c1c1f' ? c.c : c.a }); });
}, { ribs: (c) => [c.a, [c.b, c.c]], slots: () => ({ button: '#e9e0c9' }), era: 'early 90s', content: 'Wool body, leather sleeves', weight: 0.8, note: 'The first ones were handed out to friends, not sold.' });
add('stussy', '8 Ball Sherpa Jacket', 'trackjacket', 260, 'wool', cw('Black #252528 #efe9da|Natural #e4d8bd #1b1b1d|Brown #6b4a33 #efe9da'), (p, c) => {
  p.fill(c.a);
  p.mottle(0.16);
  p.front(() => m.stussy(p, 12.5, 20, 4.6, c.b)).back(() => {
    s.eightBall(p, 0, 28, 14);
    m.stussy(p, 0, 50, 10, c.b);
  });
}, { ribs: false, slots: (c) => ({ metal: '#c3c6ca', cord: c.a }), era: 'FW20', content: '100% polyester sherpa', weight: 0.7 });

// =====================================================================  Supreme
add('supreme', 'NBA Teams Jersey', 'hoops', 220, 'mesh', cw('White #f1efe9 #1b1b1d|Black #1b1b1d #f1efe9|Denim #3f618f #f1efe9'), (p, c) => {
  p.fill(c.a);
  s.nbaPatches(p, 8.4);
  p.front(() => { p.text('Supreme', 0, 25, { font: 'futuraIt', size: 8, color: SUP, stroke: '#fff', sw: 0.8, max: 30 }).text('94', 0, 37.5, { font: 'heavy', size: 14, color: SUP, stroke: '#fff', sw: 0.8 }); });
  p.back(() => { p.text('SUPREME', 0, 20, { font: 'heavy', size: 5, color: SUP, stroke: '#fff', sw: 0.6, max: 24 }).text('94', 0, 35, { font: 'heavy', size: 20, color: SUP, stroke: '#fff', sw: 1 }); });
}, { era: 'SS18, with Nike', weight: 0.8, note: 'All thirty teams and nobody has to pick a side.' });
add('supreme', 'Waist Bag', 'beltbag', 65, 'nylon', cw('Red #c4121e #ffffff|Black #1b1b1d #ffffff|Woodland #5d6b3c #ffffff #2f3a22 #8a7a4e'), (p, c) => {
  if (c.name === 'Woodland') m.camo(p, [c.a, c.c, c.d, '#1c1f18'], 2.6); else p.fill(c.a);
  p.front(() => {
    p.poly([[-12, 5], [12, 5]], undefined, shade(c.a, -0.45), 0.35, false);
    p.text('Supreme', 0, 9.3, { font: 'futuraIt', size: 4.6, color: c.b });
  });
}, { slots: () => ({ trim: '#1b1b1d', metal: '#1b1b1d' }), content: 'Cordura nylon', weight: 1.3 });
add('supreme', 'Shearling Trooper', 'trapper', 130, 'suede', cw('Natural #b98b57 #f1e8d6|Light Blue #9dbbd4 #f4f0e6|Black #232326 #d8d2c4'), (p, c) => {
  p.fill(c.a);
  p.front(() => m.boxLogo(p, 'Supreme', 0, 5, 7.2, SUP, '#fff'));
}, { slots: (c) => ({ trim: c.b, inner: c.b, metal: '#8f8f93' }), content: 'Suede, sheepskin lining', era: 'FW23' });
add('supreme', 'Royce Sunglasses', 'shades', 150, 'leather', cw('Zebra #f1eee6 #17171a|Black #17171a #17171a|Tortoise #7a4a26 #2a1810'), (p, c) => {
  p.fill(c.a);
  p.both(() => {
    if (c.name === 'Zebra') for (let i = 0; i < 26; i++) p.path('M0 0C18 14 8 30 26 44C40 56 30 80 44 100C30 96 14 80 14 60C14 44 -6 26 0 0Z', -8 + i * 0.66, 2.75, 0.62, [44, 100], c.b, c.b, 2, i % 2 ? 0.2 : -0.1).rect(-8 + i * 0.66, -1, 0.2, 8, c.b);
    if (c.name === 'Tortoise') s.cowSpots(p, -7.5, 0, 15, 5.5, 60, 0.35, c.b);
  });
}, { slots: (c) => ({ inner: '#1a1a1d', trim: c.name === 'Zebra' ? '#17171a' : c.a, metal: '#d9b65a' }), content: 'Acetate, made in Italy', era: 'SS20' });
add('supreme', 'Lacoste Track Jacket', 'trackjacket', 180, 'nylon', cw('Red #b81622 #f1efe9|Black #1b1b1d #f1efe9|Royal #1f4fa0 #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.sideStripes([c.b], 2.6, 0);
  p.sideStripes(['', c.a], 0.5, 0.2);
  p.front(() => { m.croc(p, 12, 19, 7, c.b); p.text('Supreme', 12, 24, { font: 'futuraIt', size: 2.3, color: c.b }); });
  p.back(() => { m.croc(p, 0, 24, 19, c.b); p.text('Supreme', 0, 36, { font: 'futuraIt', size: 6.4, color: c.b }); });
}, { ribs: (c) => [c.a, [c.b]], era: 'SS17', slots: () => ({ metal: '#dfe2e6' }) });

// =====================================================================  A Bathing Ape, Palace
add('bape', '1st Camo Down Vest', 'vest', 290, 'nylon', cw('Green #a3a06a #5d6b3c #6b4a2e #d8cda0|Yellow #d9b65a #a8762f #5a4326 #efe0ae|Blue #7fa6cc #2b4c7a #1d2c4a #c9dcea'), (p, c) => {
  m.bapeCamo(p, [c.a, c.b, c.c, c.d], 6);
  p.front(() => s.patchLabel(p, 13, 22, 5.4, 4, '#1b1b1d', '#ead7a8', ['BATHING', 'APE'], 'heavy'));
}, { slots: () => ({ metal: '#c9a04a' }), content: 'Nylon shell, goose down', era: 'Nigo era', weight: 0.7, note: 'The 1st Camo came first. Everything else copied it, including Bape.' });
add('bape', 'Baby Milo Tee', 'tee', 70, 'jersey', cw('White #ece9e1 #1b1b1d|Pink #efb9c8 #fff|Sky #a9cbe2 #1d2c4a'), (p, c) => {
  p.fill(c.a);
  p.front(() => { s.babyMilo(p, 0, 22, 19); p.text('BABY MILO', 0, 39.6, { font: 'bubbly', size: 4.2, color: c.b }); });
}, { weight: 1.3 });
add('palace', 'Juventus Fourth Jersey', 'jersey', 240, 'mesh', cw('White/Neon #f3f2ee #17171a #c8f03c #ff5fa2'), (p, c) => {
  p.fill(c.a);
  const r = p.rng, neon = [c.c, c.d, '#ff8a2a'];
  p.both(() => {
    for (let i = -4; i <= 4; i++) {
      const x = i * 7.4;
      if (i % 2) for (let y = -2; y < 76; y += 0.9) {
        // the stripes come apart as they fall
        const k = Math.max(0, (y - 26) / 46), dx = r.gauss() * k * 2.6;
        p.rect(x - 3.7 + dx, y, 7.4 + r.gauss() * k * 2, 0.95, r.next() < k * 0.62 ? r.pick(neon) : c.b);
      }
    }
  });
  p.sleeves(c.a);
  p.onSleeves((_, L) => { for (let i = 0; i < 3; i++) p.rect(-2.6 + i * 2, -2, 1, L * 0.8, c.b); for (let i = 0; i < 26; i++) p.rect(r.range(-12, 8), L * r.range(0.74, 1), r.range(2, 6), 0.5, r.pick(neon)); });
  p.front(() => {
    p.rect(-9, 23.4, 18, 6.8, c.a).text('Jeep', 0, 26.9, { font: 'sansBold', size: 7, color: c.b });
    p.rect(8.4, 12, 6, 6.6, c.a).text('J', 11.4, 15.3, { font: 'didone', size: 6.4, color: c.b });
    p.rect(-14.6, 12.6, 6.4, 5, c.a);
    for (let i = 0; i < 3; i++) p.poly([[-14 + i * 1.9, 17], [-12.6 + i * 1.9, 17], [-12.6 + i * 1.9, 15.4 - i * 0.9], [-14 + i * 1.9, 16 - i * 0.9]], c.b);
  }).back(() => {
    p.rect(-10, 9, 20, 5, c.a).text('PALACE', 0, 11.6, { font: 'heavy', size: 4.4, color: c.b });
    p.rect(-9, 17.4, 18, 19, c.a).text('10', 0, 27.2, { font: 'heavy', size: 17, color: c.b });
  });
}, { era: '2019 fourth kit, with adidas', weight: 0.6 });

// =====================================================================  Off-White, Gallery Dept., Denim Tears
add('offwhite', 'Diag Arrows Hoodie', 'hoodie', 185, 'fleece', cw('Black #1b1b1d #f1efe9|White #ece9e1 #1b1b1d|Royal #1f4fa0 #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.front(() => { s.offStripes(p, 11.5, 19.6, 6.4, 3.6, c.b, 5); p.text('OFF', 11.5, 23.4, { font: 'sansBold', size: 2.3, color: c.b }).text('WHITE', 11.5, 25.5, { font: 'sansBold', size: 1.7, color: c.b }); });
  p.back(() => { s.offArrows(p, 0, 31, 30, c.b, 0.13); p.text('“HOODIE”', 0, 53, { font: 'sansBold', size: 3.4, color: c.b }); });
  p.onSleeves((_, L) => s.offStripes(p, 0, L * 0.62, 11, L * 0.5, c.b, 3, 0.42));
}, { era: 'FW16', weight: 1.2 });
add('offwhite', 'Industrial Belt', 'belt', 85, 'canvas', cw('Yellow #f2d400 #17171a|Black #1b1b1d #f1efe9|Red #d3202c #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.both(() => { for (let x = -13; x < 15; x += 10) p.text('OFF-WHITE™', x, 1.7, { font: 'sansBold', size: 1.35, color: c.b }).text('INDUSTRIAL BELT', x, 2.75, { font: 'sansBold', size: 0.55, color: c.b }); p.rect(-15, 0.25, 30, 0.16, c.b).rect(-15, 3.6, 30, 0.16, c.b); });
}, { slots: () => ({ metal: '#2a2b2e', trim: '#1b1b1d' }), content: 'Polyester webbing', weight: 1.4, note: 'Two metres long, so it always hangs down to the knee.' });
add('offwhite', 'Paperclip Necklace', 'chain', 170, 'leather', cw('Silver #d2d5da|Gold #d9b65a|Black #2a2b2e'), (p, c) => p.fill(c.a), { slots: (c) => ({ metal: c.a, trim: c.a }), content: 'Plated brass', era: '2020', weight: 0.8, note: 'Virgil saw an office drawer and priced it accordingly.' });
add('gallerydept', 'French Souvenir Tee', 'tee', 120, 'jersey', cw('Vintage White #e9e2d0 #28406f|Faded Black #2f2e31 #e6dcc4|Heather #b1afa9 #9c2730'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.text('GALLERY', 0, 16.6, { font: 'serif', size: 8.4, color: c.b }).text('DEPT.', 0, 24, { font: 'serif', size: 8.4, color: c.b });
    p.rect(-14, 29, 28, 0.35, c.b).text('DE LA GALERIE', 0, 31.6, { font: 'futura', size: 2.7, color: c.b, spacing: 0.12 }).rect(-14, 34, 28, 0.35, c.b);
    p.text('HOLLYWOOD, CA', 0, 37, { font: 'script', size: 4.4, color: c.b });
  }).back(() => p.text('ART THAT KILLS', 0, 18, { font: 'serif', size: 4.6, color: c.b }));
  p.both(() => splatter(p, ['#f1ead8', '#d3202c', '#2f6fc4', '#1b1b1d'], 46));
}, { note: 'The paint was put there on purpose. The price as well.' });
add('gallerydept', 'Painted La Flare', 'flares', 390, 'denim', cw('Light Wash #8fabc9 #e6eef6|Indigo #3a5178 #7f9cc0|Faded Black #37383d #6c6d73'), (p, c) => {
  p.fill(c.a);
  p.fade(c.b, 0.6);
  p.front(() => {
    p.poly([[7, 44], [20, 42.6], [21, 58], [8, 59]], shade(c.a, -0.3), '#e9e6dc', 0.2);
    for (let i = 0; i < 9; i++) p.poly([[8, 45.4 + i * 1.5], [20, 44.4 + i * 1.5]], undefined, '#e9e6dc', 0.16, false);
    rip(p, -13, 50, 10, 6);
    rip(p, -15, 29, 6, 3);
    for (const [x, y, w, col] of [[-19, 64, 5, '#f1ead8'], [15, 26, 7, '#f1ead8'], [-8, 80, 6, '#d3202c'], [17, 84, 6, '#2f6fc4']] as const) p.path('M0 20C24 4 60 0 100 12C74 18 60 26 70 34C40 30 20 40 0 20Z', x, y, w, [100, 40], col, undefined, 1, 0.5);
  }).back(() => {
    p.text('G', -11.5, 17, { font: 'didone', size: 10, color: '#f1ead8' });
    rip(p, 13, 48, 8, 4);
    p.text('GALLERY DEPT.', 13, 72, { font: 'serif', size: 4, color: '#f1ead8', rot: 1.57 });
  }).both(() => splatter(p, ['#f1ead8', '#f1ead8', '#d3202c', '#f2c81e', '#2f6fc4', '#ef9ab8'], 150));
}, { stitch: '#d9a352', slots: copper, content: 'Reworked vintage denim', weight: 0.6, note: 'Somebody in Los Angeles ruined these by hand, one at a time.' });
add('denimtears', 'Cotton Wreath Jeans', 'jeans', 230, 'denim', cw('Light Wash #7f9ec2 #dbe6f1|Indigo #2f456f #6885ad|Black #26272b #505258|Ecru #e4dcc6 #f3eee0'), (p, c) => {
  p.fill(c.a);
  p.fade(c.b, 0.5);
  p.front(() => { for (const [x, y] of [[-14, 27], [14, 27], [-14.4, 52], [14.4, 52], [-15, 77], [15, 77]]) s.wreath(p, x, y, 5.6); });
  p.back(() => { for (const [x, y] of [[-13, 40], [13, 40], [-14.4, 65], [14.4, 65], [-15, 88], [15, 88]]) s.wreath(p, x, y, 5.6); p.rect(9, 0.4, 8, 4.6, '#b5834a').text('DENIM TEARS', 13, 2.7, { font: 'sansBold', size: 1.1, color: '#3b2415' }); });
}, { stitch: '#d9a352', slots: copper, era: "with Levi's 501", weight: 0.9, note: 'The wreath is about where the cotton came from.' });
add('denimtears', 'Cotton Wreath Hoodie', 'hoodie', 220, 'fleece', cw('Black #1b1b1d|Grey #a9a9a6|Royal #1f4fa0|Red #b81622'), (p, c) => {
  p.fill(c.a);
  p.front(() => s.wreath(p, 0, 24.5, 11, '#4a8a45', 9)).back(() => p.text('DENIM TEARS', 0, 16, { font: 'serif', size: 4, color: '#f1efe9' }));
}, { weight: 0.9 });

// =====================================================================  Kith, ALD, Human Made, BBC
add('kith', 'Treats Cereal Tee', 'tee', 50, 'jersey', cw('White #ece9e1 #1b1b1d|Navy #22304f #f1efe9|Mint #b5d8c4 #22304f'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.text('KITH TREATS', 0, 15, { font: 'heavy', size: 4.8, color: c.b, arc: 34 }); s.cerealBowl(p, 0, 27, 21); p.text('CEREAL DAY', 0, 41, { font: 'script', size: 5.4, color: c.b }); });
}, { weight: 1.4, note: 'A cereal bar with a clothing problem.' });
add('aimeleondore', 'Unisphere Quarter Zip', 'quarterzip', 160, 'fleece', cw('Forest #23452f #efe3c4 #e0ab35|Oatmeal #d9ceb4 #23452f #8f1d24|Navy #22304f #efe3c4 #c8202e'), (p, c) => {
  p.fill(c.a);
  p.part('neckrib', c.b);
  p.front(() => { p.rect(-60, 26, 120, 1.6, c.b).rect(-60, 28.6, 120, 0.8, c.c); s.unisphere(p, 11.5, 17, 3.4, c.b); });
  p.back(() => { p.rect(-60, 26, 120, 1.6, c.a); s.unisphere(p, 0, 30, 10.5, c.b); p.text('AIMÉ LEON DORE', 0, 13, { font: 'serif', size: 4.2, color: c.b }).text('Queens, New York', 0, 49, { font: 'script', size: 5.6, color: c.b }); });
  p.onSleeves((_, L) => p.rect(-14, L * 0.36, 28, 1.6, c.b).rect(-14, L * 0.36 + 2.6, 28, 0.8, c.c));
}, { slots: () => ({ metal: '#d9b65a' }), ribs: (c) => [c.a] });
add('humanmade', 'Duck Graphic Tee', 'tee', 75, 'jersey', cw('White #ece9e1 #1b1b1d|Black #1b1b1d #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.text('HUMAN MADE', 0, 14.6, { font: 'heavy', size: 4.6, color: c.b }); s.mallard(p, 0, 27, 23); p.text('GEARS FOR FUTURISTIC TEENAGERS', 0, 39.4, { font: 'sansBold', size: 1.5, color: c.b }); });
  p.back(() => s.humanHeart(p, 0, 23, 14));
}, { weight: 1.2 });
add('bbc', 'Diamonds & Dollars Zip Hoodie', 'ziphoodie', 180, 'fleece', cw('White/Blue #f3f1ea #4aa3d8 #f2c81e #1b2c5a|Black/Gold #1b1b1d #e0ab35 #f1efe9 #000000|Yellow #f2d13b #ffffff #35b0a8 #22304f'), (p, c) => s.diamondsDollars(p, c.a, [c.b, c.c, c.b], c.d, 8.4), { ribs: (c) => [c.a], slots: () => ({ metal: '#d9b65a', cord: '#ffffff' }), era: '2005, with Ice Cream', weight: 0.8, note: 'Pharrell wore it with a chain that cost more than the shop.' });
add('bbc', 'Astronaut Hoodie', 'hoodie', 95, 'fleece', cw('Black #1b1b1d #f1efe9|Navy #22304f #f2d13b|Heather #a9a9a6 #22304f'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.text('BILLIONAIRE', 0, 14.4, { font: 'futuraIt', size: 4.2, color: c.b, arc: 60 }); s.astronaut(p, 0, 24.6, 13, c.b, c.a); p.text('BOYS CLUB', 0, 35.4, { font: 'futuraIt', size: 4.2, color: c.b }); });
}, { weight: 1.2 });

// =====================================================================  Japan: Neighborhood, WTAPS, Evisu, Kapital, CDG
add('neighborhood', 'Savage Denim', 'jeans', 210, 'denim', cw('Black #29292c #6f6f74|Indigo #3a5178 #a9c1dc'), (p, c) => {
  p.fill(c.a);
  p.fade(c.b, 0.75);
  p.front(() => {
    for (const [x, y, w, h] of [[-14, 47, 14, 7], [14, 54, 12, 5], [15, 30, 7, 3], [-17, 31, 5, 2.4], [13, 74, 7, 3]]) rip(p, x, y, w, h);
    p.poly([[-20, 60], [-8, 60.6], [-8, 72], [-20, 71]], shade(c.a, 0.12), c.b, 0.25);
    for (let i = 0; i < 6; i++) p.poly([[-19.4, 62 + i * 1.6], [-8.6, 62.4 + i * 1.6]], undefined, c.b, 0.16, false);
  }).back(() => {
    p.rect(9, 0.4, 8, 4.6, '#2a1c12').text('NEIGHBORHOOD', 13, 2.7, { font: 'narrow', size: 1.3, color: '#d9c79c' });
    for (const k of [-1, 1]) p.poly([[k * 11.5 - 6, 14], [k * 11.5 + 6, 17]], undefined, c.b, 0.3, false).poly([[k * 11.5 - 6, 17], [k * 11.5 + 6, 14]], undefined, c.b, 0.3, false);
    rip(p, 14, 70, 7, 3);
  });
}, { stitch: '#c9a060', slots: steel, content: '100% cotton selvedge', weight: 0.8, note: 'Pre-broken by experts so you do not have to ride the motorcycle.' });
add('wtaps', 'Jungle Shirt', 'buttonup', 170, 'canvas', cw('Olive Drab #5c5f40 #f1ead8|Black #232325 #f1ead8|Woodland #6b7048 #f1ead8 #3f4a2a #5a4630 #1c1f18'), (p, c) => {
  if (c.name === 'Woodland') m.camo(p, [c.a, c.c, c.d, '#1c1f18'], 5); else p.fill(c.a);
  p.front(() => {
    s.patchLabel(p, 12.6, 20.4, 11, 2.6, c.name === 'Black' ? '#3c3c3f' : '#2f3322', c.b, ['WTAPS'], 'narrow');
    s.patchLabel(p, -12.6, 20.4, 11, 2.6, c.name === 'Black' ? '#3c3c3f' : '#2f3322', c.b, ['GOOD ENOUGH'], 'narrow');
    p.poly([[-20, 23.5], [-6, 23.5], [-6, 37], [-20, 37]], undefined, shade(c.a, -0.45), 0.3).poly([[-20, 23.5], [-6, 23.5], [-6, 28], [-13, 29.6], [-20, 28]], shade(c.a, 0.04), shade(c.a, -0.45), 0.3);
  }).back(() => { for (const r of [0.785, -0.785]) s.at(p, 0, 28, r, () => p.rect(-11, -1.7, 22, 3.4, c.b)); p.text('PLACING THINGS WHERE THEY SHOULD BE', 0, 43, { font: 'narrow', size: 1.9, color: c.b }); });
  p.onSleeves((k, L) => { if (k > 0) { p.poly([[-4, L * 0.26], [4, L * 0.26], [4, L * 0.4], [0, L * 0.46], [-4, L * 0.4]], '#2f3322', c.b, 0.3); for (let i = 0; i < 3; i++) p.poly([[-2.6, L * 0.35 + i * 1.5], [0, L * 0.31 + i * 1.5], [2.6, L * 0.35 + i * 1.5]], undefined, c.b, 0.6, false); } });
}, { content: 'Cotton ripstop', slots: () => ({ button: '#3a3a30' }), era: '13SS' });
add('evisu', 'Daicock Denim Jacket', 'trucker', 260, 'denim', cw('Raw Indigo #202f4e #f1ead8|Washed #56749c #f1ead8|Black #232326 #d3202c'), (p, c) => {
  p.fill(c.a);
  p.mottle(0.1);
  p.back(() => {
    m.gull(p, 0, 34, 42, c.b);
    // dry-brush gaps where the paint ran out
    for (let i = 0; i < 90; i++) p.rect(p.rng.range(-21, 21), p.rng.range(20, 50), p.rng.range(0.6, 2.4), 0.13, c.a);
    p.text('EVISU', 0, 15, { font: 'serif', size: 4.4, color: c.b, spacing: 0.1 });
  }).front(() => { for (const k of [-1, 1]) m.gull(p, k * 12.5, 43, 9.5, c.b); });
}, { stitch: '#d9a352', slots: copper, weight: 0.8, note: 'Each gull is painted by hand, and no two agree on the wingspan.' });
add('kapital', 'Smilie Elbow Crewneck', 'crewneck', 210, 'fleece', cw('Heather #b1afa9 #f2c81e|Navy #22304f #f2c81e|Ecru #e4dcc6 #f2c81e'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.poly([[-3, 3.5], [3, 3.5], [0, 9]], shade(c.a, -0.1), shade(c.a, -0.4), 0.2); p.text('KAPITAL', 0, 22, { font: 'marker', size: 6.4, color: c.name === 'Navy' ? '#f1ead8' : '#22304f' }).text('KOUNTRY', 0, 28, { font: 'college', size: 3.2, color: c.name === 'Navy' ? '#f1ead8' : '#22304f' }); });
  p.back(() => { m.clipSquare(p, -9, 14, 18, 14, () => m.paisleyTile(p, '#22395f', '#f1ead8', 5)); p.poly([[-9, 14], [9, 14], [9, 28], [-9, 28]], undefined, '#f1ead8', 0.25); });
  p.onSleeves((_, L) => s.smiley(p, 0, L * 0.56, 8.4, c.b));
}, { weight: 0.8, note: 'The elbows are happier than you are.' });
add('kapital', 'Village Gabbeh Scarf', 'scarf', 220, 'wool', cw('Red #7a1f24 #d8622e #2c6f73 #efe3c4|Turquoise #1f5f6b #d8622e #e0ab35 #efe3c4|Black #1f1f22 #b5302c #2c6f73 #efe3c4'), (p, c) => s.gabbeh(p, c.a, c.b, c.c, c.d), { content: '100% fulled wool, made in Japan', weight: 0.8 });
add('cdg', 'Red Heart Cardigan', 'cardigan', 165, 'knit', cw('Navy #22304f|Grey #8f9194|Black #1f2023'), (p, c) => { p.fill(c.a); p.front(() => m.heartEyes(p, 11.5, 21, 7)); }, { slots: () => ({ button: '#1b1b1d' }), content: '100% lambswool' });

// =====================================================================  CPFM, Cactus Jack, ASSC, Vlone, Rhude, Hellstar
const PUFF = ['#ef4f8a', '#4aa3d8', '#f2c81e', '#4fb35f', '#e8702a', '#8a5fc0'];
add('cpfm', 'Smiley Puff Hoodie', 'hoodie', 210, 'fleece', cw('Green #3f8a4f|Lilac #b9a3d9|Black #1b1b1d|Orange #ea7a2e'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    s.cpfmFace(p, 0, 27, 15);
    s.letters(p, 'CACTUS', 0, 13.6, 5.4, 'bubbly', PUFF, { gap: 0.86, jig: 0.16, stroke: '#fff', sw: 0.5, bow: 0.5 });
    s.letters(p, 'PLANT', 0, 40.4, 4.6, 'bubbly', PUFF, { gap: 0.9, jig: 0.16, stroke: '#fff', sw: 0.5 });
  }).back(() => ['CACTUS', 'PLANT', 'FLEA', 'MARKET'].forEach((t, i) => s.letters(p, t, (i % 2 ? 1 : -1) * 1.4, 16 + i * 9, 8, 'bubbly', [...PUFF.slice(i), ...PUFF.slice(0, i)], { gap: 0.86, jig: 0.13, stroke: '#fff', sw: 0.7 })));
}, { era: '2019', weight: 0.8 });
add('cactusjack', 'Astroworld Long Sleeve', 'longsleeve', 95, 'jersey', cw('White #ece9e1 #1b1b1d|Black #1b1b1d #f1efe9|Brown #5a3a26 #f1e6cd'), (p, c) => {
  p.fill(c.a);
  const cols = ['#e8702a', '#f2c81e', '#4fb35f', '#4aa3d8', '#8a5fc0', '#ef4f8a'];
  p.front(() => { s.letters(p, 'ASTROWORLD', 0, 13.6, 4.8, 'heavy', cols, { gap: 0.84, bow: 0.55 }); s.astroHead(p, 0, 28, 18); p.text('TRAVIS SCOTT', 0, 41, { font: 'marker', size: 3.6, color: c.b }); });
  p.back(() => { ['WISH', 'YOU WERE', 'HERE'].forEach((t, i) => p.text(t, 0, 18 + i * 8.6, { font: 'heavy', size: 8, color: c.b, max: 36 })); s.unisphere(p, 0, 49, 5.6, c.b); });
  p.onSleeves((_, L) => p.text('CACTUS JACK', 0, L * 0.5, { font: 'marker', size: 4, color: c.b, rot: 1.571 }));
}, { era: '2018 tour', weight: 1.1, note: 'The park it is named after is a car park now.' });
add('assc', 'Mind Games Hoodie', 'hoodie', 70, 'fleece', cw('Black/Pink #1b1b1d #f08ab4|Pink/White #efa9c3 #ffffff|Grey/Black #a9a9a6 #1b1b1d'), (p, c) => {
  p.fill(c.a);
  p.front(() => s.antiSocial(p, 11.5, 21, 11, c.b)).back(() => s.antiSocial(p, 0, 29, 38, c.b));
}, { weight: 1.5, note: 'Shipping took eight months. That was part of the experience.' });
add('vlone', 'Friends Tee', 'tee', 110, 'jersey', cw('Black/Orange #1b1b1d #ef7a1f|White/Purple #ece9e1 #6a3fb0|Black/Red #1b1b1d #d3202c'), (p, c) => {
  p.fill(c.a);
  p.front(() => { s.vloneV(p, 11.5, 19, 6.4, c.b); p.text('VLONE', 11.5, 24.4, { font: 'heavy', size: 1.7, color: c.b }); });
  p.back(() => { s.vloneV(p, 0, 31, 32, c.b); p.rect(-20, 25.4, 40, 7.4, c.a).text('FRIENDS', 0, 29.3, { font: 'heavy', size: 7.8, color: c.b, max: 38 }); });
}, { weight: 1.2 });
add('rhude', 'Bandana Shorts', 'shorts', 150, 'twill', cw('Red #a3202a #f1ead8|Navy #22304f #f1ead8|Black #1f1f22 #e8dfc9'), (p, c) => {
  m.paisley(p, c.a, c.b, 7);
  p.both(() => { for (const y of [43, 46]) p.rect(-40, y, 80, 1, c.b); p.rect(-40, 47.8, 80, 6, c.a); for (let x = -36; x < 36; x += 2.4) p.poly([[x, 49.2], [x + 1.2, 48.2], [x + 2.4, 49.2], [x + 1.2, 50.2]], c.b); });
  p.sideStripes([c.b], 1.8, 0);
  p.front(() => p.text('RHUDE', 17, 39.6, { font: 'didone', size: 4.6, color: c.b, stroke: c.a, sw: 0.9 }));
}, { slots: (c) => ({ cord: c.b }), content: 'Cotton and silk' });
add('hellstar', 'Records Flame Tee', 'tee', 85, 'jersey', cw('Black #1b1b1d #f5a623|White #ece9e1 #d7301f|Washed Grey #6b6a6d #f5a623'), (p, c) => {
  p.fill(c.a);
  p.both(() => m.flames(p, 73, 17, ['#a3181c', '#e8602a', '#f9c23c']));
  p.front(() => { m.flames(p, 46, 26, ['#d7301f', '#f58220', '#fdd23a']); p.rect(-60, 45.8, 120, 12, c.a).rect(-60, 14, 40, 33, c.a).rect(20, 14, 40, 33, c.a); s.hellstar(p, 0, 27, 12.6, c.b, '#1b1b1d'); p.text('HELLSTAR', 0, 50.4, { font: 'heavy', size: 6.4, color: c.b, skew: -0.2, max: 38 }); });
  p.back(() => { s.hellstar(p, 0, 17, 5, c.b, '#1b1b1d'); ['NO GUTS', 'NO GALAXY'].forEach((t, i) => p.text(t, 0, 29 + i * 6.8, { font: 'heavy', size: 6, color: c.b, skew: -0.2 })); });
}, { weight: 1.2 });

// =====================================================================  Corteiz, Drew, Affliction, Carhartt WIP
add('corteiz', 'Guerillaz Cargos', 'cargos', 160, 'canvas', cw('Black #1f1f22 #f1efe9|Khaki #a8956c #1b1b1d|Woodland #6b7048 #f1efe9 #3f4a2a #5a4630'), (p, c) => {
  if (c.name === 'Woodland') m.camo(p, [c.a, c.c, c.d, '#1c1f18'], 5.5); else p.fill(c.a);
  p.front(() => { s.alcatraz(p, 14, 24, 9.6, c.b); p.poly([[-26, 78], [-8, 78]], undefined, shade(c.a, -0.4), 0.4, false).poly([[26, 78], [8, 78]], undefined, shade(c.a, -0.4), 0.4, false); });
  p.back(() => { s.alcatraz(p, -11, 15, 8, c.b, false); p.text('RULES THE WORLD', 15, 66, { font: 'heavy', size: 4, color: c.b, rot: 1.571 }); });
}, { content: 'Cotton ripstop', weight: 1.1, note: 'Sold out in the time it takes to type the password.' });
add('drewhouse', 'Mascot Crewneck', 'crewneck', 75, 'fleece', cw('Mustard #d9a13a|Lavender #c3b1dc|Chalk #e6e0d0|Black #1f1f22'), (p, c) => { p.fill(c.a); p.front(() => { if (c.name === 'Mustard') p.circle(0, 27, 10.6, '#fff6d8'); s.drewFace(p, 0, 27, 19); }); }, { weight: 1.3 });
add('affliction', 'Winged Skull Thermal', 'longsleeve', 52, 'knit', cw('Black #232325 #c9c4b6|Charcoal Wash #4a4a4d #d8d3c6|Brown #46342a #d9c79c'), (p, c) => {
  p.fill(c.a);
  p.mottle(0.12);
  p.front(() => { s.afflictionArt(p, 0, 28, 40, c.b, c.a); p.text('Affliction', 0, 47, { font: 'black', size: 9, color: c.b }); for (let i = 0; i < 70; i++) p.circle(p.rng.range(-19, 19), p.rng.range(14, 44), 0.15, '#ffffffbb'); });
  p.back(() => { p.text('Affliction', 0, 15, { font: 'black', size: 7, color: c.b }); for (const k of [-1, 1]) s.wing(p, k * 2, 32, 21, k, shade(c.b, -0.25), c.a); s.fleur(p, 0, 36, 13, c.b, c.a); });
  p.onSleeves((_, L) => { for (let i = 0; i < 3; i++) s.fleur(p, 0, L * (0.25 + i * 0.24), 6, shade(c.b, -0.3)); });
}, { era: 'Y2K', content: 'Cotton thermal', weight: 1.5, note: 'Comes pre-loaded with the smell of a 2008 steakhouse.' });
add('carharttwip', 'Essentials Messenger', 'messenger', 50, 'canvas', cw('Hamilton Brown #9a6a38|Black #232325|Cypress #4d5a43'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.poly([[-19, 17.5], [19, 17.5]], undefined, shade(c.a, -0.4), 0.3, false); m.carharttC(p, 12, 11, 4.4); });
}, { stitch: '#d9b070', slots: () => ({ trim: '#1b1b1d', metal: '#2a2b2e' }), weight: 1.4 });

export const STREET = OUT;
