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
    p.poly([[-19.5, 23], [-7, 23], [-7, 35], [-13.2, 37.6], [-19.5, 35]], undefined, shade(c.a, -0.45), 0.3);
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
    s.cpfmFace(p, 0, 30, 15);
    s.letters(p, 'CACTUS', 0, 16.4, 6.8, 'bubbly', PUFF, { gap: 0.92, jig: 0.14, stroke: '#fff', sw: 0.24, bow: 0.4 });
  }).back(() => ['CACTUS', 'PLANT', 'FLEA', 'MARKET'].forEach((t, i) => s.letters(p, t, (i % 2 ? 1 : -1) * 1.4, 16 + i * 9, 8, 'bubbly', [...PUFF.slice(i), ...PUFF.slice(0, i)], { gap: 0.9, jig: 0.13, stroke: '#fff', sw: 0.3 })));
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
add('drewhouse', 'Mascot Crewneck', 'crewneck', 75, 'fleece', cw('Mustard #d9a13a|Lavender #c3b1dc|Chalk #e6e0d0|Black #1f1f22'), (p, c) => { p.fill(c.a); p.front(() => { if (c.name === 'Mustard') p.circle(0, 27, 11.6, '#fff6d8'); s.drewFace(p, 0, 27, 21); }); }, { weight: 1.3 });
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

// =====================================================================  Technical: Stone Island, Arc'teryx, Salomon
add('stoneisland', 'Compass Badge Cargos', 'cargos', 170, 'twill', cw('Olive #565a3e|Black #1f2023|Sand #b8a888|Navy #22304f'), (p, c) => {
  p.fill(c.a);
  p.mottle(0.12);
  p.front(() => m.stoneIsland(p, 22, 49, 6.6));
}, { content: 'Garment-dyed brushed cotton', slots: (c) => ({ button: shade(c.a, -0.4), metal: '#4a4b4e' }), weight: 1.1, note: 'Check that the badge buttons on. The fakes sew it down.' });
add('arcteryx', 'Mantis 2 Waist Pack', 'beltbag', 48, 'nylon', cw('Black #1a1b1d #e6e8ea|Forage #6d7152 #1a1b1d|Canvas #c9bca0 #1a1b1d'), (p, c) => {
  p.fill(c.a);
  p.front(() => { p.poly([[-13, 4.6], [13, 4.6]], undefined, shade(c.a, -0.4), 0.4, false).poly([[-11, 9.8], [11, 9.8]], undefined, shade(c.a, -0.3), 0.25, false); m.arcteryx(p, 9, 7.2, 3.6, c.b, false); });
}, { slots: () => ({ trim: '#1a1b1d', metal: '#1a1b1d' }), content: 'Recycled nylon', weight: 1.4 });
const WELD = 'M30 42C36 30 44 22 50 6M40 42C46 32 54 24 58 8M52 42C58 34 62 26 66 12M64 42C68 36 74 28 74 16M22 40C28 30 34 20 42 4';
add('salomon', 'XT-6', 'runner', 110, 'mesh', cw('Black/Phantom #232427 #101113 #6f7378 #e8e8ea|Vanilla/Almond #e9e0cc #cbb894 #9d8d6e #3b372f|Lunar Rock #b9bcb9 #6b7078 #e8702a #22262c'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    s.panel(p, 'M100 24C90 24 84 30 78 35C74 39 70 42 66 42H100Z', c.b);
    s.panel(p, 'M0 6C6 10 12 18 20 24C24 30 25 38 26 42H0Z', c.b);
    s.panel(p, 'M34 0H70V7C62 10 56 13 50 20L38 16C40 10 38 4 34 0Z', c.b);
    p.path(WELD, 50, 21, 100, [100, 42], undefined, c.c, 1.5);
    p.path('M26 34C44 28 66 32 84 26', 50, 21, 100, [100, 42], undefined, c.b, 1.2);
    s.salomonS(p, 34, 29, 13, c.d);
    p.text('XT-6', 11, 27, { font: 'futuraIt', size: 5, color: c.d, rot: 0.3 });
  });
}, { slots: (c) => ({ sole: c.name.startsWith('Black') ? '#1b1c1f' : '#ece7da', outsole: '#1b1c1f', lace: c.c }), weight: 1.4, note: 'Built for ultramarathons. Worn to buy oat milk.' });

// =====================================================================  Denim shorts, tattoo zip, web pants
add('truereligion', 'Super T Jorts', 'jorts', 60, 'denim', cw('Mid Wash #56749c #a9c1dc #f1ead8|Dark #28395a #4d6a92 #f1ead8|Black #26272b #505258 #d3202c'), (p, c) => {
  p.fill(c.a);
  p.fade(c.b, 0.55);
  p.sideStripes([c.c, c.c], 0.42, 1.1);
  p.both(() => { for (const y of [47.4, 49]) for (let x = -34; x < 34; x += 1.5) p.rect(x, y, 1, 0.4, c.c); });
  p.back(() => { for (const k of [-1, 1]) { p.poly([[k * 5.4, 9], [k * 18, 9], [k * 18, 23], [k * 11.7, 26], [k * 5.4, 23]], shade(c.a, 0.04), c.c, 0.36); m.trueHorseshoe(p, k * 11.7, 16.6, 8, c.c, 0.55); } p.rect(8, 0.5, 8, 4.4, '#e9ddc4').text('TRUE RELIGION', 12, 2.7, { font: 'western', size: 1.2, color: '#8f1d24', max: 7 }); });
  p.front(() => { for (const [x, y] of [[-15, 34], [16, 40]]) rip(p, x, y, 7, 3); });
}, { stitch: '#f1ead8', slots: copper, era: 'Y2K', weight: 1.5 });
add('edhardy', 'Koi Pond Zip Hoodie', 'ziphoodie', 75, 'fleece', cw('Black #1b1b1d #2f6fa8 #e8702a|White #ece9e1 #3f8fc4 #d3302c|Red #8f1d24 #22304f #f2b03a'), (p, c) => {
  p.fill(c.a);
  s.waves(p, 53, 20, [c.b, shade(c.b, -0.35)]);
  p.front(() => {
    s.koi(p, 14, 33, 32, c.c);
    s.koi(p, -14, 36, 32, c.name === 'Black' ? '#c8202e' : '#1b1b1d', true);
    m.rose(p, -13, 16, 2.4, '#b5202c');
  }).back(() => {
    s.koi(p, -7.5, 34, 40, c.c);
    s.koi(p, 9, 38, 34, c.name === 'Black' ? '#c8202e' : '#1b1b1d', true);
    p.text('Ed Hardy', 0, 12, { font: 'black', size: 9, color: '#e8b93a', stroke: '#7a1a1a', sw: 0.35 });
    for (const k of [-1, 1]) m.rose(p, k * 17, 24, 2.8, '#b5202c');
  });
  p.onSleeves((_, L) => { m.rose(p, 0, L * 0.3, 2.6, '#b5202c'); for (let j = 0; j < 7; j++) for (let i = -2; i < 3; i++) p.circle(i * 6 + (j % 2) * 3, L * 0.62 + j * 3, 3, j % 2 ? c.b : shade(c.b, -0.35), '#eef4f8', 0.3); });
}, { era: 'Y2K', ribs: (c) => [c.a], weight: 1.3, note: 'Twenty years in a drawer and suddenly tasteful.' });
add('sp5der', 'Web Sweatpants', 'sweats', 115, 'fleece', cw('Pink #e88bb4 #fff #b8323a|Black #1b1b1d #4fb35f #fff|Red #a3181c #1b1b1d #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.front(() => { m.web(p, 15, 30, 21, c.b, 0.3); m.web(p, -15, 80, 21, c.b, 0.3); p.text('SP5DER', -13.4, 44, { font: 'horror', size: 11, color: c.b, stroke: c.c, sw: 0.45, rot: 1.5 }); });
  p.back(() => { m.web(p, 14, 62, 24, c.b, 0.3); p.text('SP5DER', 0, 14, { font: 'horror', size: 8, color: c.b, stroke: c.c, sw: 0.4 }); });
}, { slots: (c) => ({ cord: c.b }) });

// =====================================================================  Sneakers
const HEEL = 'M0 0H9C8 12 12 22 20 28C22 34 22 40 22 42H0Z', TOE = 'M76 0H100V42H84C82 30 80 14 76 0Z', GUARD = 'M100 22C90 19 82 28 74 34C69 38 66 42 62 42H100Z', EYE = 'M36 0H70V7C62 11 54 17 47 27L38 25C40 17 38 11 36 7Z';
add('jordan', '11 Retro', 'hightop', 210, 'leather', cw('Concord #f1f0ec #141416 #8f8bd0 #f1f0ec|Bred #18181a #0e0e10 #b5121b #b5121b|Cool Grey #9a9da1 #75787d #cfd8dc #f1f0ec|Space Jam #18181a #0e0e10 #3a47a8 #f1f0ec'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    const rand = 'M0 27C14 25 28 31 46 33C62 34 74 27 84 20C92 16 98 18 100 21V42H0Z';
    s.panel(p, rand, c.b);
    // patent leather catches the light
    s.inPanel(p, rand, () => { p.path('M0 6C10 2 24 0 36 2', 84, 27, 20, [36, 8], undefined, '#ffffff77', 3).path('M0 4C8 2 14 2 22 6', 10, 33, 13, [22, 8], undefined, '#ffffff55', 3); });
    for (let i = 0; i < 4; i++) p.rect(40 + i * 5, 3 + i * 0.8, 3.4, 3, c.b === '#75787d' ? '#75787d' : '#141416');
    s.jumpman(p, 10, 19, 9, c.name === 'Concord' ? '#141416' : c.d);
    p.text('23', 23, 22, { font: 'college', size: 6, color: c.name === 'Concord' ? '#141416' : c.d });
  });
}, { slots: (c) => ({ sole: '#f4f3ef', outsole: c.c, lace: c.a, inner: '#1b1b1d' }), content: 'Patent leather, cordura', era: '1995 design', weight: 1.1, note: 'Tinker Hatfield drew it to go with a tuxedo.' });
add('jordan', '3 Retro', 'runner', 200, 'leather', cw('Black Cement #1c1c1e #8f9194 #37383b #c8202e|White Cement #f1f0ec #c3c5c7 #85888c #c8202e|True Blue #f1f0ec #c3c5c7 #85888c #2458a8'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    const guard = 'M100 14C92 12 86 20 80 27C75 33 70 38 64 42H100Z', back = 'M0 27C8 26 15 27 20 30C23 34 24 38 24 42H0Z';
    s.panel(p, EYE, c.name === 'Black Cement' ? '#141416' : c.a);
    for (const d of [guard, back]) { s.inPanel(p, d, () => s.elephant(p, 0, 8, 100, 34, c.b, c.c)); s.panel(p, d); }
    s.panel(p, 'M0 6H10C10 14 11 21 14 26L0 27Z', c.name === 'Black Cement' ? '#141416' : '#8f9194');
    for (let i = 0; i < 4; i++) p.circle(45 + i * 3.6, 21 - i * 2.4, 0.9, c.d, '#00000066', 0.3);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) p.circle(52 + i * 2.4 - j, 20 + j * 2.4 + i * 0.2, 0.34, '#00000055');
    s.jumpman(p, 6, 20.4, 7, c.d);
    p.text('AIR', 20, 22, { font: 'futuraIt', size: 3.6, color: c.d });
  });
}, { slots: (c) => ({ sole: '#f1f0ec', outsole: c.name === 'Black Cement' ? '#6f7276' : '#b9bbbe', lace: c.a, inner: c.d }), era: '1988 design', weight: 1.1 });
add('yeezy', '700 Wave Runner', 'runner', 230, 'suede', cw('Solid Grey #8aa0a6 #b3b0a6 #2c2d31 #e8702a|Mauve #8d8288 #5c5054 #2b282b #b9d14a|Salt #c9c8c0 #b4b2a8 #9fa09b #d8d6cc'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.tile(1.2, 1.2, (x, y) => { p.circle(x, y, 0.22, '#0000003a'); }, true);
    s.panel(p, 'M100 18C90 16 82 24 74 31C66 38 58 40 50 42H100Z', c.b);
    s.panel(p, 'M0 4C8 10 14 20 24 26C32 30 40 32 50 30C44 36 34 42 28 42H0Z', c.b);
    s.panel(p, 'M22 8C28 18 40 24 56 21C66 19 74 14 82 14C74 24 62 31 48 31C34 31 24 22 22 8Z', c.c);
    s.panel(p, 'M34 0H70V6C62 9 54 12 48 18L38 15C39 9 37 4 34 0Z', c.b);
    p.path('M24 14C34 26 54 28 74 18', 50, 21, 100, [100, 42], undefined, c.d, 0.9);
    p.path('M4 32C12 34 20 36 26 42', 50, 21, 100, [100, 42], undefined, c.d, 1);
    p.rect(3, 13, 3, 9, '#dfe6e8');
  });
}, { slots: (c) => ({ sole: c.name === 'Salt' ? '#d3d2ca' : '#dcdad2', outsole: '#2b2b2d', lace: c.name === 'Solid Grey' ? '#c9e04a' : c.b }), weight: 0.9, note: 'Everyone laughed in 2017. Everyone bought them in 2018.' });
add('yeezy', 'Slide', 'slide', 75, 'leather', cw('Bone #dcd3c0|Onyx #26272a|Pure #cdb79a|Glow Green #b9e08a'), (p, c) => {
  p.fill(c.a);
  p.front(() => { for (let i = 0; i < 5; i++) p.rect(0, 34 + i * 1.7, 100, 0.5, shade(c.a, -0.16)); });
}, { slots: (c) => ({ sole: c.a, outsole: shade(c.a, -0.08), trim: c.a, inner: shade(c.a, -0.06) }), content: 'Injected EVA foam', weight: 1.7, note: 'Order one size up. Nobody ever does.' });
add('aimeleondore', 'New Balance 550', 'lowtop', 125, 'leather', cw('White/Green #f1efe8 #1f6b45 #d8d5cb|White/Navy #f1efe8 #22304f #d8d5cb|Natural/Red #ece3cf #b5202c #d8cdb4'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    s.panel(p, TOE, c.a); s.panel(p, GUARD, c.a); s.panel(p, HEEL, c.c); s.panel(p, EYE, c.a);
    s.panel(p, 'M0 3H9C9 12 11 19 15 24L0 27Z', c.b);
    for (let i = 0; i < 14; i++) p.circle(80 + (i % 5) * 2.6, 3 + Math.floor(i / 5) * 2.7, 0.42, '#00000066');
    p.text('N', 44, 27, { font: 'futuraIt', size: 24, color: c.b });
    p.text('550', 86, 35, { font: 'futuraIt', size: 5, color: c.b }).text('ALD', 5.6, 21, { font: 'serif', size: 4, color: '#f1efe8' });
  });
}, { slots: (c) => ({ sole: '#f0ead9', outsole: c.b, lace: '#f1efe8', inner: c.c }), era: '2020', weight: 1.2 });
add('newbalance', '2002R Protection Pack', 'runner', 120, 'suede', cw('Rain Cloud #a9abab #7d8084 #c9cacb|Phantom #3a3b3f #232427 #6d6f74|Sea Salt #d8d2c2 #efe9da #b7ae98'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.tile(1.3, 1.3, (x, y) => { p.circle(x, y, 0.25, '#00000038'); }, true);
    // raw-cut suede, torn rather than trimmed
    s.panel(p, 'M100 16L95 18L93 16L88 22L84 22L80 28L75 29L71 35L65 36L60 42H100Z', c.b);
    s.panel(p, 'M0 2L6 5L8 10L13 13L14 18L20 21L24 28L23 33L28 42H0Z', c.b);
    s.panel(p, 'M34 0H72V6L66 7L62 11L57 11L52 17L47 18L45 23L37 21L39 14L36 8Z', c.b);
    s.panel(p, 'M28 25L36 22L40 26L58 22L63 26L56 34L48 33L42 38L30 36L31 30Z', c.c);
    p.text('N', 46, 29, { font: 'futuraIt', size: 18, color: '#efeeea', stroke: shade(c.b, -0.3), sw: 0.5 });
    p.text('2002R', 10, 32, { font: 'futuraIt', size: 3.6, color: c.c });
  });
}, { slots: (c) => ({ sole: c.name === 'Phantom' ? '#4a4b4f' : '#dedcd4', outsole: '#2a2a2c', lace: c.a }), weight: 1.3 });
add('corteiz', 'Air Max 95', 'runner', 290, 'suede', cw('Gutta Green #2b2f24 #4f5f38 #77875a #b9d24a|Pink Beam #2a2a2e #6d6f74 #a9abaf #f05a9a|Aegean Storm #1c2740 #2f5fa8 #7fb0d9 #cfe0ec'), (p, c) => {
  p.fill(shade(c.c, 0.25));
  p.front(() => {
    const L = [[2, shade(c.c, 0.25)], [9, c.c], [16, shade(c.b, 0.18)], [23, c.b], [30, shade(c.a, 0.12)]] as const;
    for (const [y, col] of L) s.panel(p, `M0 ${y - 2}C14 ${y - 1} 24 ${y + 6} 40 ${y + 7}C58 ${y + 8} 72 ${y - 2} 82 ${y - 4}C92 ${y - 6} 98 ${y - 2} 100 ${y}V42H0Z`, col);
    s.panel(p, 'M0 36C24 34 50 40 70 38C84 37 94 34 100 34V42H0Z', c.a);
    s.panel(p, 'M44 0H70V8C62 12 56 18 52 26L44 24C46 14 45 6 44 0Z', shade(c.c, 0.3));
    for (let i = 0; i < 5; i++) p.rect(45 + i * 1.6, 3 + i * 4.4, 5, 1.1, c.d);
    m.swoosh(p, 12, 30, 12, c.d);
  });
}, { slots: (c) => ({ sole: c.a, outsole: c.d, lace: c.d, metal: c.d }), era: '2023, with Nike', weight: 0.8, note: 'The queue in London needed its own policeman.' });

// =====================================================================  Clogs and slippers
add('birkenstock', 'Boston Clog', 'clog', 95, 'suede', cw('Taupe #a08d74|Black #252527|Mink #6b4f3a|Mocha #54402f'), (p, c) => {
  p.fill(c.a);
  p.front(() => s.stitches(p, 'M34 2C36 16 44 28 58 40M100 30C86 34 70 38 56 41', shade(c.a, -0.4)));
}, { slots: (c) => ({ sole: '#c39d6b', outsole: '#4a3626', metal: '#b7ab8c', trim: c.a, inner: '#cdb594', lace: c.a }), content: 'Suede, cork footbed', weight: 1.7, note: 'The cork already knows somebody else’s feet.' });
add('crocs', 'Lightning McQueen Clog', 'clog', 65, 'leather', cw('Rust-eze Red #c8161e'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.path('M0 30L34 8L30 20L62 4L100 0L66 16L70 6L38 22L42 12Z', 32, 27, 58, [100, 30], '#f7c81e', '#e8702a', 2);
    p.text('95', 30, 26, { font: 'futuraIt', size: 14, color: '#f7c81e', stroke: '#8f0f14', sw: 0.7 });
    s.panel(p, 'M62 2C72 -1 86 2 92 12C84 16 72 14 64 10Z', '#f4f3ee', '#1b1b1d', 0.6);
    p.circle(78, 8, 3.5, '#3f8fd0', '#1b1b1d', 0.4).circle(79, 8, 1.7, '#111');
    p.rect(62, 0.6, 26, 1.8, '#a30f16');
    p.path('M0 0C20 20 70 22 100 6', 90, 28, 16, [100, 24], undefined, '#1b1b1d', 7);
    p.text('Rust-eze', 58, 20, { font: 'script', size: 5, color: '#fff' });
    for (const [x, y] of [[70, 20], [76, 22], [82, 20]]) p.circle(x, y, 1.1, '#5e080c');
  });
}, { slots: () => ({ sole: '#c8161e', outsole: '#8f0f14', trim: '#1b1b1d', metal: '#f7c81e', inner: '#8f0f14' }), content: 'Croslite foam', era: '2019', weight: 1.3, note: 'The soles light up. Strap back is sport mode, everyone knows that.' });
add('ugg', 'Tazz Slipper', 'clog', 75, 'suede', cw('Chestnut #a8692f #f1e2c4 #3f6fa0|Black #232325 #6d6f74 #b9babd|Sand #cdb38c #f4ead4 #8a6a48'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    // the embroidered braid around the opening
    p.rect(0, 1.2, 100, 6, c.b).rect(0, 1.2, 100, 0.7, c.c).rect(0, 6.6, 100, 0.7, c.c);
    for (let x = 0; x < 100; x += 4) p.poly([[x, 4.2], [x + 2, 2.4], [x + 4, 4.2], [x + 2, 6]], c.c).poly([[x + 1.2, 4.2], [x + 2, 3.4], [x + 2.8, 4.2], [x + 2, 5]], c.b);
    s.stitches(p, 'M52 8C58 20 64 32 66 42', shade(c.a, -0.4));
  });
}, { slots: (c) => ({ sole: '#e2cba2', outsole: '#c9a877', trim: c.b, inner: '#efe2c8', metal: '#b7ab8c', lace: c.a }), content: 'Suede, sheepskin lining', weight: 1.6 });

// =====================================================================  GRAIL
tier = 'grail';
add('supreme', 'North Face Leopard Nuptse', 'puffer', 1600, 'nylon', cw('Yellow Leopard #d9a84a #1a1a1c|Red Leopard #b5392c #1a1a1c'), (p, c) => {
  s.rosettes(p, c.a, '#1c1310', shade(c.a, -0.38));
  p.both(() => p.rect(-70, -10, 140, 25, c.b));
  p.sleeves(c.b, 0, 0.17);
  p.front(() => { m.northFace(p, 13, 11.6, 5.6, '#fff'); m.boxLogo(p, 'Supreme', -13, 11.6, 9, SUP, '#fff'); }).back(() => { m.northFace(p, 13, 9, 5.6, '#fff'); m.boxLogo(p, 'Supreme', -12, 9, 9, SUP, '#fff'); });
}, { era: 'FW11', content: 'Nylon shell, 700-fill goose down', weight: 0.2, note: 'Loud enough to be seen from the F train.' });
add('supreme', 'Vanson Bones Leather Jacket', 'moto', 1900, 'leather', cw('Black #17171a #ece8dc|Red #a3141c #ece8dc'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    s.ribcage(p, 0, 26, 38, c.b, 1.1, 2.4);
    s.patchLabel(p, 14, 54, 8, 2.6, SUP, '#fff', ['Supreme'], 'futuraIt');
  }).back(() => {
    s.ribcage(p, 0, 27, 38, c.b, 1.2);
    s.pelvis(p, 0, 52, 24, c.b);
  });
  p.onSleeves((_, L) => {
    s.bone(p, 0, L * 0.26, L * 0.38, 3.6, c.b);
    s.bone(p, -2, L * 0.7, L * 0.36, 2.4, c.b, 0.05);
    s.bone(p, 2, L * 0.7, L * 0.36, 2.4, c.b, -0.05);
  });
}, { slots: steel, content: 'Vanson leather, made in USA', era: 'FW17', weight: 0.2, note: 'The leather is thicker than the plot of most films it looks like.' });
add('stoneisland', 'Ice Jacket', 'parka', 650, 'nylon', cw('Sky/Navy #7fa9c9 #22466e #14283f|Moss/Yellow #c9b84a #5a6a3a #2a3320|Pink/Plum #d98aa0 #7a2f5a #3a1830'), (p, c) => {
  m.camo(p, [c.a, c.b, c.c], 7);
  // where it has been warm the dye has gone pale
  p.both(() => { for (const [x, y, r] of [[-12, 24, 20], [14, 44, 22], [2, -14, 16], [-20, 60, 16]]) { const g = p.ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, shade(c.a, 0.55) + 'cc'); g.addColorStop(1, shade(c.a, 0.55) + '00'); p.ctx.fillStyle = g; p.ctx.fillRect(x - r, y - r, r * 2, r * 2); } });
  p.onSleeves((k, L) => { if (k > 0) m.stoneIsland(p, -1.5, L * 0.38, 6.4); });
}, { ribs: false, slots: (c) => ({ cord: c.c, metal: '#2a2b2e' }), content: 'Thermosensitive polyester, down lining', weight: 0.5, note: 'Changes colour in the cold. So does everyone wearing one.' });
add('offwhite', 'Air Jordan 1 “The Ten”', 'hightop', 2400, 'leather', cw('Chicago #f1efe9 #c8202e #17171a #2f6fc4|UNC #f1efe9 #7fb4dc #17395e #e8702a|White #f4f3ef #f4f3ef #e2e0da #2f6fc4'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    s.panel(p, TOE, c.b); s.panel(p, GUARD, c.b); s.panel(p, HEEL, c.b); s.panel(p, EYE, c.b);
    for (const d of [TOE, GUARD, HEEL, EYE]) s.stitches(p, d, c.name === 'White' ? '#a9a79f' : '#f1efe9');
    for (let i = 0; i < 9; i++) p.circle(82 + (i % 3) * 3.4, 3 + Math.floor(i / 3) * 3.4, 0.5, '#00000088');
    // the swoosh is only tacked on
    m.swoosh(p, 41, 27, 52, '#00000033', 0.02);
    m.swoosh(p, 42, 26, 52, c.c, 0.02);
    for (const [x, y] of [[20, 27], [27, 32], [60, 19]]) p.rect(x, y, 3, 0.6, c.d);
    p.rect(17.6, 24.6, 1.6, 4, '#ef7a1f');
    ['Off-White™ for NIKE', '“AIR JORDAN 1”', 'Beaverton, Oregon USA', '© 1985'].forEach((t, i) => p.text(t, 43, 31.6 + i * 2.4, { font: 'sansBold', size: 2, color: '#17171a', align: 'left' }));
    p.text('“AIR”', 11, 36, { font: 'sansBold', size: 4, color: c.name === 'White' ? '#17171a' : '#f1efe9' });
    p.poly([[33, 0], [35, 4], [31, 12], [29.6, 11.6], [33, 4]], '#d3202c').rect(28, 11, 4, 3, '#d3202c');
  });
}, { slots: (c) => ({ sole: '#f2f1ec', outsole: c.b, lace: c.name === 'UNC' ? '#f1efe9' : '#f1efe9', inner: '#e9e6dc' }), era: '2017, Virgil Abloh', weight: 0.08, note: 'Leave the zip tie on. The zip tie is the shoe.' });
add('cactusjack', 'Air Jordan 1 Low', 'lowtop', 950, 'suede', cw('Reverse Mocha #6b4a35 #ece4d2 #ece4d2|Black Phantom #1b1b1d #1b1b1d #1b1b1d|Fragment Blue #f1efe9 #2458a8 #17171a'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    for (const d of [GUARD, HEEL, EYE]) s.panel(p, d, c.b);
    if (c.name === 'Black Phantom') for (const d of [TOE, GUARD, HEEL, EYE]) s.stitches(p, d, '#f1efe9');
    for (let i = 0; i < 9; i++) p.circle(82 + (i % 3) * 3.2, 3 + Math.floor(i / 3) * 3.2, 0.5, '#00000088');
    // backwards on purpose
    s.at(p, 43, 25, 0, () => m.swoosh(p, 0, 0, 56, c.c, 0.02, shade(c.c, -0.3)), -1, 1);
    s.smiley(p, 10, 25, 9, c.name === 'Reverse Mocha' ? '#6b4a35' : c.b, '#d3202c');
    p.text('CACTUS JACK', 55, 5, { font: 'marker', size: 3, color: c.name === 'Fragment Blue' ? '#f1efe9' : '#d3202c', rot: -0.3 });
  });
}, { slots: (c) => ({ sole: c.name === 'Black Phantom' ? '#1b1b1d' : '#efe8d6', outsole: c.name === 'Reverse Mocha' ? '#6b4a35' : c.b, lace: c.name === 'Reverse Mocha' ? '#ece4d2' : c.name === 'Fragment Blue' ? '#f1efe9' : '#1b1b1d', inner: '#2a2320' }), era: '2022', weight: 0.3, note: 'The swoosh is on backwards. That is roughly eight hundred dollars of it.' });
add('humanmade', 'Heart Varsity Jacket', 'bomber', 480, 'wool', cw('Navy/Cream #1f2b4a #ece3cc #c8202e|Black/White #1b1b1d #f1efe9 #c8202e|Forest/Cream #23452f #ece3cc #e0ab35'), (p, c) => {
  p.fill(c.a);
  p.sleeves(c.b);
  p.front(() => {
    s.heart(p, 13, 23, 9.6, c.c, c.b, 6);
    p.text('H', 13, 22.2, { font: 'college', size: 5, color: c.b });
    p.text('Human Made', -13, 22, { font: 'script', size: 4.6, color: c.b, rot: -0.08 });
  }).back(() => {
    p.text('HUMAN MADE', 0, 14.6, { font: 'heavy', size: 5.6, color: c.b, arc: 48 });
    p.circle(0, 32, 12.6, c.b, c.c, 0.8);
    s.mallard(p, 0, 32, 19);
    p.text('THE FUTURE IS IN THE PAST', 0, 49.6, { font: 'heavy', size: 2.6, color: c.b });
  }).onSleeves((k, L) => { if (k > 0) s.heart(p, 0, L * 0.3, 6, c.c); else p.text('83', 0, L * 0.3, { font: 'college', size: 7, color: c.c }); });
}, { ribs: (c) => [c.a, [c.b, c.c]], slots: () => ({ button: '#ece3cc' }), content: 'Wool body, cowhide sleeves', weight: 0.8, note: 'Made by Nigo, who has forgotten more jackets than you will own.' });
add('kapital', 'Bone Denim', 'baggy', 450, 'denim', cw('Indigo #2f456f #f1ead8|Ecru #e4dcc6 #22304f|Black #26272b #e8e2d2'), (p, c) => {
  p.fill(c.a);
  p.mottle(0.1);
  p.both(() => {
    s.pelvis(p, 0, 16, 32, c.b);
    for (const k of [-1, 1]) {
      s.bone(p, k * 16, 45, 34, 4.6, c.b, k * -0.04);
      p.circle(k * 17, 67, 2.7, c.b);
      s.bone(p, k * 16.6, 86, 29, 4, c.b);
      s.bone(p, k * 21.6, 86.6, 27, 2, c.b, k * 0.03);
    }
  });
}, { stitch: '#d9a352', slots: copper, weight: 0.6, content: '14oz denim, boro patched', note: 'Anatomically about eighty percent correct.' });
add('nike', 'SB Dunk Low Chunky Dunky', 'lowtop', 850, 'suede', cw('Ben & Jerry’s #f4f2ea'), (p, c) => {
  p.fill(c.a);
  const sky = (d: string) => { s.panel(p, d, '#3f9fdc'); s.inPanel(p, d, () => { for (const [x, y, w] of [[56, 4, 12], [40, 12, 9], [74, 38, 12], [90, 28, 13], [96, 38, 9]]) s.cloud(p, x, y, w); }); s.panel(p, d); };
  p.front(() => {
    s.cowSpots(p, 20, 4, 78, 34, 15, 3.4);
    s.panel(p, HEEL, '#4fae4a');
    s.inPanel(p, HEEL, () => { p.rect(0, 0, 30, 27, '#3f9fdc'); s.cloud(p, 7, 21, 10); for (let i = 0; i < 40; i++) p.poly([[i * 0.7, 28], [i * 0.7 + 0.35, 25], [i * 0.7 + 0.7, 28]], '#4fae4a'); for (let i = 0; i < 12; i++) p.circle(p.rng.range(1, 20), p.rng.range(30, 40), 0.6, i % 2 ? '#fff' : '#f7c81e'); });
    s.panel(p, HEEL);
    sky(GUARD);
    sky(EYE);
    // melting ice cream swoosh
    m.swoosh(p, 40, 25, 54, '#f7c81e', 0.02, '#c98a12');
    for (const [x, y, h] of [[20, 31, 6], [27, 34, 5], [36, 32, 7], [46, 27, 6], [55, 22, 5]]) { p.rect(x - 1.1, y - 2, 2.2, h, '#f7c81e'); p.circle(x, y + h - 2, 1.35, '#f7c81e'); }
  });
}, { slots: () => ({ sole: '#f4f2ea', outsole: '#4fae4a', lace: '#3f9fdc', inner: '#ef6fa8' }), era: '2020', weight: 0.3, note: 'Contains cow, sky and grass. May contain nuts.' });
add('nike', 'Air Max 1/97 Wotherspoon', 'runner', 780, 'cord', cw('Multi #e8c23a'), (p, c) => {
  p.fill(c.a);
  p.front(() => {
    const bands = ['#e8c23a', '#e58fa0', '#7fbbe0', '#c23b34', '#3f8f5a', '#2f3f86'];
    bands.forEach((col, i) => { const y = -2 + i * 6.6; s.panel(p, `M0 ${y}C18 ${y + 2} 30 ${y + 8} 46 ${y + 7}C62 ${y + 6} 74 ${y - 1} 86 ${y - 1}C94 ${y - 1} 98 ${y + 2} 100 ${y + 4}V42H0Z`, col); });
    for (let x = 0; x < 100; x += 0.9) p.rect(x, 0, 0.32, 42, '#0000001c');
    s.panel(p, 'M42 0H70V6C62 10 56 14 52 20L43 17C45 11 44 5 42 0Z', '#e8c23a');
    m.swoosh(p, 66, 31, 11, '#f4f2ea');
    p.text('VA VA VA', 9, 7, { font: 'marker', size: 2.6, color: '#2f3f86' });
  });
}, { slots: () => ({ sole: '#f2ead6', outsole: '#7fbbe0', lace: '#f4f2ea', inner: '#7fbbe0', metal: '#7fbbe0' }), content: 'Corduroy', era: '2018, Sean Wotherspoon', weight: 0.3, note: 'Won a public vote. Democracy has had worse days.' });
add('nike', 'Air Yeezy 2 “Red October”', 'hightop', 6200, 'leather', cw('Red October #c4101a'), (p, c) => {
  p.fill(c.a);
  const D = shade(c.a, -0.45), H = shade(c.a, 0.2);
  p.front(() => {
    s.panel(p, 'M18 10C34 8 52 12 72 20C66 30 52 38 36 40C26 34 20 22 18 10Z', shade(c.a, -0.08), D);
    // anaconda-textured quarter
    s.inPanel(p, 'M18 10C34 8 52 12 72 20C66 30 52 38 36 40C26 34 20 22 18 10Z', () => p.tile(3.4, 2.6, (x, y) => { p.poly([[x, y + 1.3], [x + 1.7, y], [x + 3.4, y + 1.3], [x + 1.7, y + 2.6]], undefined, D, 0.26); }, true));
    s.panel(p, GUARD, H, D); s.panel(p, TOE, undefined, D);
    s.panel(p, 'M0 0H8C7 12 10 26 18 34V42H0Z', H, D);
    for (let i = 0; i < 7; i++) p.poly([[1, 6 + i * 4.4], [7.4, 8 + i * 4.4], [1.4, 9.6 + i * 4.4]], D);
    m.swoosh(p, 46, 32, 40, shade(c.a, -0.3), 0.03, D);
    s.panel(p, 'M6 12C22 11 36 13 52 19L48 27C34 21 20 19 6 20Z', H, D);
    p.text('YZY', 40, 19.4, { font: 'narrow', size: 5, color: D, rot: 0.3 });
    s.stitches(p, 'M7 13.2C22 12.4 36 14.4 50 19.8M7 18.8C20 18 34 20 47 25.4', D);
  });
}, { slots: () => ({ sole: '#c4101a', outsole: '#b00d16', lace: '#c4101a', inner: '#b00d16', metal: '#c9a04a' }), era: '2014', weight: 0.05, note: 'Released by a single tweet, sold out in eleven minutes, worn by almost nobody.' });

export const STREET = OUT;
