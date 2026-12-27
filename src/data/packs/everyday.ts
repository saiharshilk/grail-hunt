/** The everyday pack: mall brands, heritage labels, team gear and the genuinely odd donations. */
import { shade } from '../../art/color';
import * as m from '../../art/marks';
import * as e from '../../art/marks-everyday';
import { cw, def, type Def } from '../def';
import type { Design } from '../types';

const OUT: Design[] = [];
type Art = Def['art'];
/** A name brand worth flipping. */
const mid = (brand: string, name: string, model: Def['model'], value: number, fabric: Def['fabric'], colors: string, art: Art, o: Partial<Def> = {}) =>
  void OUT.push(def('mid', { brands: [brand], name, model, value, fabric, colors: cw(colors), art, ...o }));
/** Something a dozen labels could have made. */
const junk = (brands: string[], name: string, model: Def['model'], value: number, fabric: Def['fabric'], colors: string, art: Art, o: Partial<Def> = {}) =>
  void OUT.push(def('filler', { brands, name, model, value, fabric, colors: cw(colors), art, ...o }));
const brass = () => ({ metal: '#c98e4b' });
const GOLD = '#c9a04a', STEEL = '#b9bcc2';

// =====================================================================  MID: outdoors and wool
mid('pendleton', 'Shadow Plaid Board Shirt', 'buttonup', 75, 'flannel', 'Red/Navy #9c2a2e #1f2b4a #d9b36a|Blue/Grey #4a6a92 #22304f #c9c6ba|Green/Gold #3f5e46 #22301f #d9b13a|Brown/Teal #7a5334 #2c1d14 #4a9a9a', (p, c) => {
  p.fill(c.a);
  m.plaid(p, [[0, 6, c.b], [2.4, 1.2, c.a], [8.6, 0.6, c.c], [10, 2.6, shade(c.a, 0.16)]], 15);
  p.front(() => { for (const s of [-1, 1]) p.poly([[s * 6, 18.5], [s * 17, 18.5], [s * 17, 21.5], [s * 11.5, 24], [s * 6, 21.5]], undefined, shade(c.a, -0.55), 0.3); });
}, { era: '60s, loop collar', slots: () => ({ button: '#3a2a20' }), note: 'The loop at the collar is what the surfers were paying for.' });
mid('pendleton', '49er Wool Jacket', 'blazer', 62, 'wool', 'Turquoise #3f8f96 #1f3f52 #e8dcc0|Rust #a8542f #4a2418 #e0b36a|Grey/Red #8d8f92 #3b3c40 #b0303a', (p, c) => {
  p.fill(c.a);
  m.plaid(p, [[0, 5, c.b], [7, 0.8, c.c], [9.5, 3, shade(c.a, 0.18)]], 14);
  p.part('collar', shade(c.a, -0.12));
}, { era: '50s', slots: () => ({ button: '#e9dfc6' }), note: 'Named after a gold rush. Priced like the end of one.' });
mid('woolrich', 'Buffalo Check Vest', 'vest', 42, 'wool', 'Red/Black #a8262f #17171a|Green/Black #3a5a40 #17171a', (p, c) => {
  p.fill(c.a);
  m.plaid(p, [[0, 4, c.b]], 8);
  p.front(() => p.rect(8, 20, 5.4, 3, '#f3ead2').text('WOOLRICH', 10.7, 21.1, { font: 'serif', size: 0.95, color: '#8f1d24' }).text('1830', 10.7, 22.3, { font: 'serif', size: 0.7, color: '#8f1d24' }));
}, { era: '70s, made in Pennsylvania', slots: () => ({ metal: '#b9a06a', trim: '#17171a' }) });
mid('woolrich', 'Mountain Trapper Hat', 'trapper', 28, 'wool', 'Red/Black #a8262f #17171a #d9ccb2|Charcoal Plaid #4a4c50 #1b1b1d #cfc6b4', (p, c) => { p.fill(c.a); m.plaid(p, [[0, 2.2, c.b]], 4.4); }, { slots: (c) => ({ trim: c.c, inner: c.c, metal: '#b9a06a' }) });
mid('eddiebauer', 'Ridge Line Down Parka', 'parka', 78, 'nylon', 'Navy/Tan #22304f #b08850|Forest/Tan #2f4b38 #b08850|Burgundy/Navy #6b2430 #22304f', (p, c) => {
  p.fill(c.a);
  p.both(() => p.poly([[-70, -5], [70, -5], [70, 19], [0, 24], [-70, 19]], c.b).poly([[-70, 19], [0, 24], [70, 19]], undefined, shade(c.b, -0.5), 0.3, false));
  p.front(() => p.rect(8.6, 25.5, 6.6, 3.2, '#e9dfc4').text('Eddie Bauer', 11.9, 27.1, { font: 'script', size: 1.7, color: '#3a2a1c' }));
}, { era: '80s goose down', slots: () => ({ metal: '#b9a06a', cord: '#d9ccb2' }), weight: 0.9 });
mid('eddiebauer', 'Goose Down Liner Vest', 'vest', 38, 'nylon', 'Hunter #3a5a3c #c58a3a|Navy #22304f #b0303a|Tan #b0905f #3a2a1c', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.rect(-70, -10, 140, 21, shade(c.a, -0.2)).rect(-70, 11, 140, 0.5, c.b); });
  p.front(() => p.rect(8.8, 14, 5.6, 2.6, '#e9dfc4').text('Eddie Bauer', 11.6, 15.3, { font: 'script', size: 1.4, color: '#3a2a1c' }));
}, { era: '80s, made in USA', slots: () => ({ metal: '#c9a04a' }) });
mid('llbean', 'Norwegian Birdseye Sweater', 'crewneck', 78, 'wool', 'Navy/Natural #22304f #e6dec8|Red/Natural #9c2a2e #e6dec8|Grey/Navy #a9a9a4 #22304f', (p, c) => { p.fill(c.a); m.dots(p, c.b, 1.7, 0.34); }, { era: 'Made in Norway', ribs: (c) => [c.a], note: 'Twenty percent rayon, one hundred percent somebody’s dad.' });
mid('llbean', 'Boat and Tote', 'tote', 30, 'canvas', 'Natural/Navy #e6dcc2 #22304f|Natural/Red #e6dcc2 #a8262f|Natural/Green #e6dcc2 #2f5a40', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-30, 20.5, 60, 20, c.b).rect(-7.8, 0, 2.6, 21, c.b).rect(5.2, 0, 2.6, 21, c.b));
  p.front(() => p.text(p.rng.pick(['BLT', 'KMS', 'JEB', 'ACK', 'PTA']), 0, 11.5, { font: 'serif', size: 5, color: c.b, spacing: 0.04, max: 9.6 }));
}, { slots: (c) => ({ trim: c.b }), note: 'Somebody else’s initials knock off about ten dollars.' });
mid('dale', 'Setesdal Clasp Cardigan', 'cardigan', 72, 'knit', 'Black/White #1f2024 #efeae0 #a8202c|Navy/Cream #22304f #efe6d0 #a8202c|Red/Cream #9c2028 #efe6d0 #22304f', (p, c) => {
  p.fill(c.a);
  e.fairIsle(p, e.ROSE.map((r) => '.' + r + '.'), 3, 1.15, { w: c.b });
  e.fairIsle(p, ['w.w.', '.w.w', 'cccc'], 17, 1.15, { w: c.b, c: c.c });
  p.both(() => { for (let y = 24; y < 63; y += 2.3) for (let x = -59.8; x < 60; x += 2.3) p.rect(x + (Math.round((y - 24) / 2.3) % 2) * 1.15, y, 0.62, 0.62, c.b); });
  p.onSleeves((_, L) => { for (let i = 0; i < 9; i++) { p.rect(-14 + i * 3.4, L * 0.72, 1.7, 1.7, c.b).rect(-12.3 + i * 3.4, L * 0.72 + 1.7, 1.7, 1.7, c.b); } p.rect(-14, L * 0.72 - 1.6, 30, 0.8, c.c); });
}, { era: '80s, pewter clasps', ribs: (c) => [c.a, [c.c]], slots: () => ({ button: '#b9bcc2', metal: '#b9bcc2' }) });

// =====================================================================  MID: boots, hats, eyewear
mid('redwing', '875 Moc Toe Boots', 'boot', 110, 'leather', 'Oro Legacy #a8622c|Black Prairie #26221f', (p, c) => {
  m.shoePanels(p, { base: c.a, eye: shade(c.a, -0.08) });
  p.front(() => {
    p.path('M100 24C92 14 80 12 70 14C64 16 62 22 66 26C78 30 90 32 100 32', 50, 21, 100, [100, 42], shade(c.a, 0.05), shade(c.a, -0.5), 0.6);
    for (let i = 0; i < 13; i++) p.poly([[68 + i * 2.5, 13.2 + Math.abs(i - 3) * 0.55], [68.4 + i * 2.5, 16 + Math.abs(i - 3) * 0.55]], undefined, '#efe6d0', 0.5, false);
    p.path('M22 42C24 32 34 26 44 24M20 42C22 30 32 24 43 22', 50, 21, 100, [100, 42], undefined, '#efe6d0', 0.4);
  });
}, { slots: () => ({ sole: '#efe9da', outsole: '#efe9da', lace: '#c9a45a', trim: '#7a4420', metal: GOLD }), stitch: '#efe6d0', note: 'Resoled once. Good for another twenty years.' });
mid('frye', 'Campus Boots', 'cowboyboot', 72, 'leather', 'Banana #c08a4a|Walnut #5e3820|Oxblood #5e1f20', (p, c) => {
  p.fill(c.a); p.mottle(0.1);
  p.front(() => {
    p.path('M46 0V18C48 26 56 28 64 24M44 0V19C46 29 56 31 66 26M2 26C14 28 30 28 40 24M22 0V26', 50, 21, 100, [100, 42], undefined, shade(c.a, -0.45), 0.5);
    p.rect(0, 0, 46, 1.6, shade(c.a, -0.25));
  });
}, { era: '70s', slots: () => ({ sole: '#4a2f1c', outsole: '#2a1a10', trim: '#7a4a24', metal: GOLD }), stitch: '#e0c08a' });
mid('tonylama', 'Stitched Western Boots', 'cowboyboot', 62, 'leather', 'Chestnut #7a4524 #e6c88a #5a2f18|Black #1f1d1e #d8d4c8 #111112|Bone #dccdae #8a5a34 #b08a5a', (p, c) => {
  p.fill(c.a);
  p.front(() => { e.wingtip(p, c.c, shade(c.c, -0.4)); e.bootStitch(p, [c.b, shade(c.b, -0.2), c.b]); p.path('M0 10C10 0 20 0 30 10C20 8 10 8 0 10ZM15 2V14', 82, 25, 12, [30, 14], undefined, c.b, 1.6); });
}, { slots: (c) => ({ sole: '#6b4226', outsole: '#2a1a10', trim: c.c, metal: GOLD }), stitch: '#e6c88a' });
mid('ariat', 'Fatbaby Boots', 'cowboyboot', 40, 'leather', 'Brown/Pink #5b3a24 #d98aa2|Tan/Turquoise #a8764a #3f9aa0', (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.path('M0 0H44V16C36 26 16 28 0 24Z', 50, 21, 100, [100, 42], c.b, shade(c.b, -0.45), 0.4);
    e.bootStitch(p, ['#fbf6ea', c.a]);
    p.path('M4 60L50 4L96 60H76L50 28L24 60Z', 30, 31, 6, [100, 60], '#e9dfc4');
  });
}, { slots: () => ({ sole: '#7a5a3a', outsole: '#3a2a1c', trim: '#3a2a1c', metal: STEEL }), stitch: '#efe6d0', note: 'Rounder toe, thicker sole, barn-aisle famous.' });
mid('stetson', '4X Beaver Felt Hat', 'cowboyhat', 90, 'wool', 'Silverbelly #d3c6ae #6b4a2e|Black #1c1b1d #1c1b1d|Chocolate #4a2f20 #2a1a10', (p, c) => { p.fill(c.a); p.mottle(0.08); }, { slots: (c) => ({ trim: c.b, metal: '#d9b65a', inner: '#7a4a2a', cord: c.b }), era: '1980s', note: 'The more Xs in the sweatband, the better the conversation.' });
mid('rayban', 'Wayfarer', 'shades', 95, 'leather', 'Ebony #17171a|Tortoise #5e3a1e|Red #a31c26', (p, c) => {
  p.fill(c.a);
  if (c.name === 'Tortoise') p.both(() => { for (let i = 0; i < 90; i++) p.circle(p.rng.range(-8, 8), p.rng.range(0, 6), p.rng.range(0.15, 0.5), i % 3 ? '#2a180c' : '#a8682c'); });
  p.front(() => { for (const s of [-1, 1]) for (const dy of [0, 0.35]) p.rect(s * 6.7 - 0.3, 1 + dy, 0.6, 0.2, '#d8dade'); p.text('Ray-Ban', 5.2, 0.9, { font: 'script', size: 0.6, color: '#f1efe9' }); });
}, { era: 'B&L, U.S.A.', slots: () => ({ inner: '#22302a', metal: '#d8dade' }), note: 'Tiny BL etched at the hinge. That is the whole appraisal.' });
mid('oakley', 'Frogskins', 'shades', 88, 'leather', 'Acid Tortoise #b9862e #4a2c12|Clear #dfe6ea #e06a2c|Seafoam #8fd3bd #5b3d86|Neon Pink #f0508c #17171a', (p, c) => {
  p.fill(c.a);
  if (c.name === 'Acid Tortoise') p.both(() => { for (let i = 0; i < 70; i++) p.circle(p.rng.range(-8, 8), p.rng.range(0, 6), p.rng.range(0.15, 0.55), '#3a2210'); });
  p.front(() => p.text('OAKLEY', 5, 1, { font: 'futuraIt', size: 0.7, color: c.b })).back(() => p.text('OAKLEY', 0, 2, { font: 'futuraIt', size: 1.2, color: c.b }));
}, { era: '1987', slots: (c) => ({ inner: { 'Acid Tortoise': '#6a4a8a', Clear: '#c8482c', Seafoam: '#4a6ab0' }[c.name] ?? '#2a2a30', metal: c.a }), weight: 0.8 });
mid('dansko', 'Professional Clogs', 'clog', 34, 'leather', 'Black Cabrio #1c1b1d|Cordovan #54201f|Night Shift Floral #1c1b1d #d9628f #4a9ac0', (p, c) => {
  p.fill(c.a);
  if (c.name.startsWith('Night')) p.front(() => { for (let i = 0; i < 60; i++) e.daisy(p, p.rng.range(0, 100), p.rng.range(0, 42), p.rng.range(2, 4.4), i % 2 ? c.b : c.c, '#f2d13b', 6); });
  else p.front(() => p.path('M44 0C46 14 56 26 66 42', 50, 21, 100, [100, 42], undefined, shade(c.a, 0.28), 0.6));
}, { slots: () => ({ sole: '#2a2320', outsole: '#17150f', inner: '#8a6a4a', metal: '#b9a06a', trim: '#1c1b1d' }), note: 'Survived eleven years of twelve-hour shifts. So did she.' });

// =====================================================================  MID: the mall, 2003
mid('juicy', 'Velour Track Jacket', 'trackjacket', 48, 'fleece', 'Hot Pink #d8447c #f2dbe6|Black #1f1d20 #e6eaf0|Chocolate #54341f #e8c98a|Aqua #57b0b8 #f0f4f4', (p, c) => {
  p.fill(c.a); p.mottle(0.1);
  p.front(() => { e.crown(p, 11, 17.4, 4.4, c.b); p.text('J', 11, 21.4, { font: 'didone', size: 4.6, color: c.b }); })
    .back(() => { e.crown(p, 0, 17, 9, c.b); e.bling(p, 'Juicy', 0, 28, 15, 'black', c.b, 0.55); p.text('COUTURE', 0, 38.4, { font: 'didone', size: 4, color: c.b, spacing: 0.12 }); });
}, { era: '2004', slots: (c) => ({ metal: GOLD, cord: shade(c.a, 0.15) }), weight: 1.3, note: 'J-shaped zip pull still attached, which is most of the value.' });
mid('missme', 'Rhinestone Cross Bootcuts', 'flares', 36, 'denim', 'Mid Wash #5b7ba3 #b4cbe2|Dark Rinse #28395a #587aa3', (p, c) => {
  p.fill(c.a); p.fade(c.b, 0.65);
  p.back(() => { for (const s of [-1, 1]) {
    const x = s * 11.5;
    e.gemLine(p, [[x - 5.6, 10], [x + 5.6, 10], [x + 5.6, 15.4], [x, 17.8], [x - 5.6, 15.4]], 0.34, '#dfe5ec', true);
    p.path('M42 0H58L56 34H100L96 50L100 62H56L60 100H40L44 62H0L4 50L0 34H44Z', x, 18.8, 8, 100, '#f0ece2', '#6b4a2e', 5);
    for (const [dx, dy] of [[0, -3], [0, 0], [0, 3], [-2.6, -0.2], [2.6, -0.2]]) e.gem(p, x + dx, 18.6 + dy, 0.56, '#e6eaf0');
    p.path('M0 30C30 0 70 0 100 30C70 22 40 22 0 30Z', x, 24.4, 10, [100, 30], '#f0ece2', '#6b4a2e', 3);
  } });
}, { era: '2010', stitch: '#efe6d0', slots: () => ({ metal: '#cfd4da' }), weight: 1.2, note: 'You will hear these jeans sit down.' });
mid('bebe', 'Rhinestone Logo Cami', 'cami', 22, 'jersey', 'Black #1a1a1c #e6eaf0|White #efece6 #aab2bd|Red #a31c2c #f0e6ea', (p, c) => { p.fill(c.a); p.front(() => { e.bling(p, 'bebe', 0, 25, 10, 'futura', c.b, 0.5); e.gemLine(p, [[-9, 32], [9, 32]], 0.32, c.b); }); }, { era: '2005' });
mid('freepeople', 'Festival Maxi Skirt', 'maxiskirt', 34, 'satin', 'Rust #a4502c #f0dfb8 #2f5a5c|Midnight #26304a #d98a5a #e8d3a0|Cream #ece0c6 #b8482f #5a7a5a', (p, c) => {
  p.fill(c.a); m.floral(p, [c.b, c.c], shade(c.a, -0.4), 4.6);
  p.both(() => { for (const k of [0.36, 0.7]) { const y = p.top + p.h * k; p.rect(-60, y, 120, 2.4, c.b); for (let x = -60; x < 60; x += 2) p.circle(x, y + 1.2, 0.55, c.c); } });
}, { slots: (c) => ({ cord: c.b }) });
mid('katespade', 'Nylon Sam Bag', 'handbag', 38, 'nylon', 'Black #1a1a1d #f3f1ea|Lime #a9c23a #17171a|Navy #22304f #f3f1ea', (p, c) => {
  p.fill(c.a);
  p.front(() => p.rect(-3.6, 5.6, 7.2, 3.4, '#17171a').text('kate spade', 0, 6.8, { font: 'futuraLight', size: 1.5, color: '#fff' }).text('NEW YORK', 0, 8.2, { font: 'futuraLight', size: 0.66, color: '#fff', spacing: 0.1 }));
}, { era: '1998', slots: (c) => ({ trim: shade(c.a, -0.25), metal: '#b9bcc2', inner: '#5a3a5a' }), note: 'Everyone’s first real purse, including the person who donated it.' });
mid('michaelkors', 'Signature Belt Bag', 'beltbag', 45, 'canvas', 'Brown #5a3a26 #b98f5c|Vanilla #e3d3b4 #a8764a', (p, c) => {
  e.ringMono(p, 'MK', c.a, c.b, 3);
  p.front(() => p.circle(0, 9.6, 1.5, '#d9b65a', '#8a6a2a', 0.2).text('MK', 0, 9.65, { font: 'futura', size: 1.3, color: '#5a3a16' }));
}, { slots: () => ({ trim: '#6b4024', metal: '#d9b65a' }) });
mid('dooney', 'All-Weather Bucket Bag', 'bucketbag', 64, 'leather', 'Taupe/Tan #b8ab95 #a8662e|Navy/Tan #26324f #a8662e|Forest/Tan #2f4b38 #a8662e|Red/Tan #a32e35 #a8662e', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.rect(-20, 0, 40, 4.2, c.b).rect(-20, 23, 40, 6, c.b); for (const y of [3.7, 23.5]) for (let x = -14; x < 14; x += 0.8) p.rect(x, y, 0.5, 0.16, '#efdcb0'); });
  p.front(() => e.dooneyPatch(p, 0, 13.4, 9));
}, { era: '80s, made in USA', slots: (c) => ({ trim: c.b, metal: GOLD, cord: c.b, inner: '#c9a878' }), note: 'Pebbled, waterproof and heavier than the groceries.' });
mid('longchamp', 'Le Pliage Tote', 'tote', 48, 'nylon', 'Navy #26324f|Black #1f1f22|Bilberry #4a2f5a|Paprika #c8502c', (p, c) => {
  p.fill(c.a);
  const t = '#6b4326';
  p.front(() => {
    p.rect(-20, 0, 40, 1.5, t).poly([[-3.8, 0], [3.8, 0], [3.8, 8], [2.6, 9.6], [-2.6, 9.6], [-3.8, 8]], t, shade(t, -0.45), 0.2);
    p.circle(0, 7.7, 0.75, '#d9b65a', '#8a6a2a', 0.15); m.pony(p, 0, 4, 3.2, shade(t, -0.4)); p.text('LONGCHAMP', 0, 6.3, { font: 'serif', size: 0.8, color: shade(t, -0.45) });
  });
}, { slots: () => ({ trim: '#6b4326', metal: '#d9b65a' }), weight: 1.1 });
mid('verabradley', 'Quilted Weekender', 'duffel', 26, 'canvas', 'Raspberry Paisley #7a1f42 #f0b8c8 #7fae5a|Blue Bandana #26406f #cfe0f0 #e8c86a|Java Floral #3a2a22 #8fc0c4 #d98aa2', (p, c) => {
  m.paisley(p, c.a, c.b, 4.6);
  e.sprinkle(p, 4.6, (x, y, _r, i) => { if (i % 2) e.daisy(p, x, y, 1.5, c.c, c.b, 7); });
  e.quilt(p, 3, shade(c.a, -0.4), 0.13);
  p.both(() => p.rect(-40, 0, 80, 1.4, c.c).rect(-40, 23.4, 80, 1.6, c.c));
}, { slots: (c) => ({ trim: c.b, metal: '#b9bcc2' }), weight: 1.2, note: 'There is a matching lunch bag out there somewhere.' });
mid('timbuk2', 'Classic Messenger', 'messenger', 36, 'nylon', 'Black/Red #1c1c1f #b0202c #f1efe9|Navy/Sky #22304f #6fa8cc #f1efe9|Olive/Orange #575a3c #e0702a #1c1c1f', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-6.4, 0, 12.8, 30, c.b).rect(-6.5, 0, 0.25, 30, shade(c.a, -0.5)).rect(6.25, 0, 0.25, 30, shade(c.a, -0.5)));
  p.front(() => e.swirl(p, 12.6, 14.5, 4.6, c.c));
}, { era: 'SF, bike courier issue', slots: (c) => ({ trim: '#1c1c1f', metal: '#3a3b40', inner: c.b }) });

// =====================================================================  MID: sportswear
mid('reebok', 'The Pump Court Highs', 'hightop', 82, 'leather', 'White/Navy #efeeea #1f2b4a #e2682a|Black/Volt #1b1b1d #e9e8e2 #c8d832', (p, c) => {
  m.shoePanels(p, { base: c.a, toe: c.a, heel: c.b, eye: c.b, guard: shade(c.a, -0.08) });
  p.front(() => {
    e.reebokVector(p, 52, 29, 30, c.b);
    p.circle(27, 13, 5.6, shade(c.a, -0.2)).circle(27, 13, 4.6, c.c, shade(c.c, -0.4), 0.4);
    p.path('M10 6Q34 28 14 62M58 2Q40 30 64 60', 27, 13, 8.4, 70, undefined, '#f4f2ec', 4);
    p.text('PUMP', 27, 21.6, { font: 'heavy', size: 3.2, color: c.c }).text('Reebok', 10, 33, { font: 'futuraIt', size: 4.2, color: c.a });
  });
}, { era: '1990', slots: (c) => ({ sole: '#efeeea', outsole: c.c, lace: c.a, trim: c.b }), note: 'It still pumps. Whether it holds air is a separate listing.' });
mid('fila', 'Settanta Track Jacket', 'trackjacket', 46, 'jersey', 'White/Navy #ece9e0 #14264a #c8202c|Navy/White #14264a #ece9e0 #c8202c|Red/White #b0202c #ece9e0 #14264a', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-70, -40, 140, 55, c.b).rect(-70, 15, 140, 1.8, c.c));
  p.sleeves(c.a, 0.3, 1);
  p.onSleeves((_, L) => p.rect(-14, L * 0.3, 28, 1.5, c.c));
  const [n, r] = c.name.startsWith('White') ? ['#14264a', '#c8202c'] : [c.b, '#c8202c'];
  p.front(() => e.fBox(p, 11, 22.5, 4.6)).back(() => c.name.startsWith('White') ? e.fila(p, 2, 29, 9, n, r) : e.fila(p, 2, 29, 9, n, c.name.startsWith('Red') ? '#14264a' : r));
}, { era: '80s tennis', ribs: (c) => [c.b, [c.c]], slots: () => ({ metal: STEEL }) });
mid('puma', 'Suede Classic', 'lowtop', 36, 'suede', 'Black/White #1c1c1f #f1efe9|Red/White #a8262f #f1efe9|Royal/White #2b4f9e #f1efe9|Green/Gold #2f5f46 #d9b36a', (p, c) => {
  m.shoePanels(p, { base: c.a, toe: c.a, heel: c.a, eye: c.a });
  e.formstrip(p, c.b);
  p.front(() => p.text('SUEDE', 32, 13, { font: 'narrow', size: 2.6, color: '#d9b65a' }).text('PUMA', 8, 9, { font: 'heavy', size: 2.8, color: c.b }));
}, { slots: () => ({ sole: '#f1efe9', outsole: '#e4e0d4', lace: '#f1efe9' }), weight: 1.2 });
mid('dcshoes', 'Court Graffik', 'lowtop', 42, 'suede', 'Black/Red #1c1c1f #b0202c #e9e8e4|White/Navy #efeeea #26324f #a9adb4|Brown/Sky #54402f #7fb4cc #e9e2d0', (p, c) => {
  m.shoePanels(p, { base: c.a, toe: shade(c.a, 0.07), heel: c.b, eye: shade(c.a, -0.18), guard: shade(c.a, -0.12) });
  p.front(() => {
    for (const k of [0, 1, 2]) p.path('M0 8Q20 0 44 6', 82, 20 + k * 2.6, 14, [44, 10], undefined, shade(c.a, -0.4), 3);
    e.dcShoes(p, 45, 27, 22, c.c); p.text('DC', 9, 14, { font: 'heavy', size: 5, color: c.c });
  });
}, { era: '2003', slots: (c) => ({ sole: '#e9e8e4', outsole: c.b, lace: c.c }), note: 'Laces were never tied. Not once.' });
mid('adidas', 'Adilette Slides', 'slide', 22, 'leather', 'Navy/White #1c2c5a #f1efe9|Black/White #1b1b1d #f1efe9|White/Red #efeeea #b0202c', (p, c) => {
  p.fill(c.a);
  p.front(() => [49, 60, 71].forEach((x) => p.poly([[x, 0], [x + 6, 0], [x + 7.5, 42], [x + 1.5, 42]], c.b)));
}, { slots: (c) => ({ sole: c.a, outsole: shade(c.a, 0.12), inner: c.a, trim: c.a }), weight: 1.2, note: 'Locker-room footwear with four decades of seniority.' });
mid('umbro', 'Checkered Soccer Shorts', 'shorts', 34, 'nylon', 'Royal #2450a8 #1a3c84|Purple/Teal #5b3d8a #1f8288|Black #26262a #141416|Kelly #1f8a4a #146a36', (p, c) => {
  p.fill(c.a);
  p.both(() => p.tile(5, 5, (x, y, i, j) => { if ((i + j) % 2) p.rect(x, y, 5, 5, c.b); }));
  p.front(() => { e.umbro(p, 17, 38, 9, '#f4f2ec'); p.text('UMBRO', 17, 43.6, { font: 'futura', size: 2.6, color: '#f4f2ec' }); });
}, { era: '1993', slots: () => ({ cord: '#f4f2ec' }) });
mid('nautica', 'Competition Quarter-Zip Fleece', 'quarterzip', 36, 'fleece', 'Navy/Yellow #1b2a52 #e8c22e #f1efe9|Red/Navy #b0202c #1b2a52 #f1efe9|Forest/Navy #2c4d3a #1b2a52 #e6dcc2', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-70, -10, 140, 27, c.b).rect(-70, 17, 140, 5, c.c));
  p.sleeves(c.a, 0.28, 1);
  p.front(() => p.text('NAUTICA', 0, 32, { font: 'sansBold', size: 6, color: c.c, spacing: 0.04 }).text('COMPETITION', 0, 37.6, { font: 'sansBold', size: 2.5, color: c.name.startsWith('Navy') ? c.b : c.c, spacing: 0.24 }))
    .back(() => p.text('NAUTICA', 0, 32, { font: 'sansBold', size: 6, color: c.c, spacing: 0.04 }));
}, { era: '90s', slots: (c) => ({ metal: STEEL, trim: c.a }), ribs: (c) => [c.a] });
mid('fubu', '05 Football Jersey', 'jersey', 46, 'mesh', 'Navy/Gold #18284e #e8b92e #f1efe9|Red/White #b0202c #f1efe9 #1b1b1d|Black/Red #1b1b1d #b0202c #f1efe9', (p, c) => {
  p.fill(c.a);
  p.onSleeves((_, L) => p.rect(-20, L * 0.42, 40, 1.4, c.c).rect(-20, L * 0.42 + 1.4, 40, 3.4, c.b).rect(-20, L * 0.42 + 4.8, 40, 1.4, c.c));
  p.front(() => p.text('FUBU', 0, 17, { font: 'heavy', size: 8, color: c.b, stroke: c.c, sw: 0.4 }).text('05', 0, 34, { font: 'college', size: 22, color: c.b, stroke: c.c, sw: 0.7 }))
    .back(() => p.text('FOR US BY US', 0, 14, { font: 'college', size: 4, color: c.b, arc: 60 }).text('05', 0, 33, { font: 'college', size: 26, color: c.b, stroke: c.c, sw: 0.7 }));
}, { era: '1999', weight: 1.1 });
mid('ccm', 'Anaheim Hockey Jersey', 'jersey', 115, 'mesh', 'White/Jade #eeece6 #0f7f80 #4b2a6b|Eggplant/Jade #4b2a6b #0f7f80 #eeece6', (p, c) => {
  p.fill(c.a);
  const [lo, hi] = [c.c, c.b];
  p.both(() => p.poly([[-70, 60], [70, 48], [70, 110], [-70, 110]], hi).poly([[-70, 58.6], [70, 46.6], [70, 49], [-70, 61]], '#b9bcc2').poly([[-70, 66], [70, 54], [70, 57], [-70, 69]], lo));
  p.onSleeves((_, L) => p.rect(-20, L * 0.5, 40, L, hi).rect(-20, L * 0.5, 40, 1.2, '#b9bcc2').rect(-20, L * 0.72, 40, 2.4, lo));
  const [who, no] = p.rng.pick([['KARIYA', '9'], ['SELANNE', '8']]);
  p.front(() => e.duckMask(p, 0, 28, 27)).back(() => p.text(who, 0, 14, { font: 'college', size: 5.4, color: c.name.startsWith('W') ? '#4b2a6b' : '#fff' }).text(no, 0, 34, { font: 'college', size: 26, color: c.name.startsWith('W') ? '#0f7f80' : '#fff', stroke: '#1b1b1f', sw: 0.6 }));
}, { era: '1996', weight: 0.5, note: 'Quack.' });
mid('mitchellness', 'Skyline Throwback Jersey', 'hoops', 80, 'mesh', 'White #efece2 #22305e|Navy #1c2a56 #f1efe9', (p, c) => {
  p.fill(c.a);
  p.front(() => { e.skyline(p, 0, 33, 27, c.name === 'White' ? '#22305e' : '#0e1734'); p.text('DENVER', 0, 37.6, { font: 'futura', size: 4.6, color: c.b, spacing: 0.06 }).text('55', 0, 47.4, { font: 'college', size: 12, color: c.b, stroke: '#e0a02e', sw: 0.3 }); })
    .back(() => p.text('MUTOMBO', 0, 18, { font: 'college', size: 4.4, color: c.b, max: 23 }).text('55', 0, 34, { font: 'college', size: 21, color: c.b, stroke: '#e0a02e', sw: 0.5 }));
}, { era: '1991-92 reissue', weight: 0.8, note: 'No, no, no. Yes.' });
mid('majestic', 'Teal Alternate Baseball Jersey', 'bowling', 52, 'mesh', 'Seattle Teal #0f6f72 #e9e8e2 #1b2a4a|Seattle Grey #b9bab8 #1b2a4a #0f6f72', (p, c) => {
  p.fill(c.a);
  p.onSleeves((_, L) => p.rect(-24, L * 0.8, 48, 1, c.b).rect(-24, L * 0.86, 48, 1, c.b));
  p.front(() => {
    for (const s of [-1, 1]) p.rect(s * 2.7 - 0.25, -5, 0.5, 90, c.b);
    p.text('SEATTLE', 0, 22, { font: 'serif', size: 7, color: c.b, stroke: c.c, sw: 0.45, sx: 0.96 });
  }).back(() => p.text('GRIFFEY JR.', 0, 13, { font: 'serif', size: 4.6, color: c.b, stroke: c.c, sw: 0.25 }).text('24', 0, 31, { font: 'serif', size: 21, color: c.b, stroke: c.c, sw: 0.7 }));
}, { era: '1995', slots: (c) => ({ button: c.b }), note: 'Hat worn backwards sold separately.' });
mid('hardrock', 'City Souvenir Tee', 'tee', 18, 'jersey', 'White #efece4 #2a2320|Black #1c1c1f #e7a23a|Grey #a9a9a6 #2a2320', (p, c) => { p.fill(c.a); p.front(() => e.hardRock(p, 0, 22, 21, p.rng.pick(['ORLANDO', 'MYRTLE BEACH', 'NASHVILLE', 'CANCUN', 'LONDON', 'NIAGARA FALLS']), c.b)); }, { era: '90s', weight: 1.3, note: 'Somebody waited fifty minutes for a table and has the shirt to prove it.' });

// =====================================================================  MID: street of the 2000s, leather and work
mid('phatfarm', 'Argyle Sweater Vest', 'sweatervest', 28, 'knit', 'Navy/Pink #22304f #d98aa2 #6fa8cc #f1ede2|Brown/Sky #54402f #7fb4cc #d9c39a #f1ede2|Grey/Red #8d8f92 #a8262f #22304f #f1ede2', (p, c) => {
  p.fill(c.a);
  m.argyle(p, c.b, c.c, c.d, 10);
  p.front(() => p.rect(7.2, 16.6, 6.6, 4.4, c.a).text('Phat', 10.5, 17.9, { font: 'serif', size: 1.9, color: c.d }).text('Farm', 10.5, 19.7, { font: 'serif', size: 1.9, color: c.d }));
}, { era: '2002', ribs: (c) => [c.a, [c.b]] });
mid('rocawear', 'Embroidered Jorts', 'jorts', 28, 'denim', 'Dark Rinse #26365a #4d6a92 #e8dcc0|Light Wash #8fabc9 #dfe9f2 #a8262f|Black #232327 #4b4d52 #c9ccd0', (p, c) => {
  p.fill(c.a); p.fade(c.b, 0.4);
  p.front(() => p.text('R', -17, 38, { font: 'college', size: 13, color: c.c, stroke: shade(c.a, -0.5), sw: 0.3 }).text('ROCAWEAR', 17, 47, { font: 'futuraIt', size: 2.6, color: c.c }))
    .back(() => { for (const s of [-1, 1]) p.text('R', s * 11.5, 16, { font: 'college', size: 8, color: c.c }); p.text('ROC', 15, 42, { font: 'futuraIt', size: 9, color: c.c, stroke: shade(c.a, -0.5), sw: 0.3 }); });
}, { era: '2001', stitch: '#d9a352', slots: brass, note: 'Technically shorts. Practically capris.' });
mid('ecko', 'Rhino Full-Zip Hoodie', 'ziphoodie', 38, 'fleece', 'Red/White #a8202c #f1efe9 #1b1b1d|Black/Grey #1c1c1f #c9ccd0 #a8202c|Olive/Cream #575a3c #e9e2cc #1c1c1f', (p, c) => {
  p.fill(c.a);
  p.sleeves(c.c, 0.32, 1);
  p.front(() => e.rhino(p, 11.5, 20, 7, c.b)).back(() => {
    e.rhino(p, 0, 25, 31, c.b);
    p.text('ECKO UNLTD.', 0, 38.6, { font: 'heavy', size: 4.6, color: c.b }).text('WORLD FAMOUS RHINO BRAND', 0, 42.6, { font: 'narrow', size: 2, color: c.b, spacing: 0.1 });
  });
}, { era: '2002', ribs: (c) => [c.c], slots: (c) => ({ cord: c.b, metal: STEEL }) });
mid('volcom', 'Pyramid Stud Belt', 'belt', 20, 'leather', 'Black/Silver #1b1b1d #c3c7cd|White/Black #ecebe6 #26262a|Red/Silver #a8202c #c3c7cd', (p, c) => {
  p.fill(c.a);
  p.both(() => { for (let x = -15; x < 15; x += 1.25) for (let j = 0; j < 3; j++) {
    const y = 0.25 + j * 1.2, q = 1.02;
    p.rect(x, y, q, q, c.b).poly([[x, y], [x + q, y], [x + q / 2, y + q / 2]], shade(c.b, 0.55)).poly([[x, y + q], [x + q, y + q], [x + q / 2, y + q / 2]], shade(c.b, -0.45)).poly([[x + q, y], [x + q, y + q], [x + q / 2, y + q / 2]], shade(c.b, -0.2));
  } });
  p.front(() => { p.rect(10.4, 0, 3.8, 4, c.a); e.volcom(p, 12.3, 2, 3, c.b, c.a); });
}, { era: '2004', slots: () => ({ metal: STEEL }), note: 'Sets off airport security and most dads.' });
mid('schott', 'Perfecto Riding Jacket', 'moto', 190, 'leather', 'Black #1b1a1b #b9bcc2|Oxblood #4a181b #b9bcc2', (p, c) => {
  p.fill(c.a); p.mottle(0.13);
  p.front(() => p.text('PERFECTO', -11, 23, { font: 'serif', size: 1.2, color: shade(c.a, 0.3) }));
}, { era: '80s steerhide, U.S.A.', slots: () => ({ metal: '#c9ccd2', button: '#c9ccd2' }), weight: 0.35, note: 'Weighs six pounds and stands up without you.' });
mid('wilsons', 'Colour Block Moto Jacket', 'moto', 58, 'leather', 'Black/Red #1c1b1d #a31c26 #ecebe6|Black/Teal #1c1b1d #1f8288 #e8b92e|White/Black #e9e7e0 #1c1b1d #a31c26', (p, c) => {
  p.fill(c.a);
  p.both(() => p.poly([[-70, 16], [0, 27], [70, 16], [70, 24], [0, 35], [-70, 24]], c.b).poly([[-70, 24], [0, 35], [70, 24], [70, 26.4], [0, 37.4], [-70, 26.4]], c.c));
  p.onSleeves((_, L) => p.rect(-20, L * 0.32, 40, 6, c.b).rect(-20, L * 0.32 + 6, 40, 1.8, c.c));
}, { era: '90s', slots: () => ({ metal: '#c9ccd2', button: '#c9ccd2' }) });
mid('oshkosh', 'Hickory Stripe Overalls', 'overalls', 48, 'denim', 'Hickory #e6e1d2 #3b4e75|Reverse Hickory #2f4168 #dcd8ca', (p, c) => {
  p.fill(c.a);
  m.stripesV(p, [c.b, '', ''], 0.36);
  p.front(() => e.oshkosh(p, 0, 23, 6.6));
}, { era: '70s, union made', stitch: '#d9a352', slots: () => ({ metal: GOLD, button: GOLD }), note: 'Built for railroad men, donated by a preschool aide.' });
mid('carhartt', 'Duck Bib Overalls', 'overalls', 80, 'canvas', 'Brown Duck #9a6a38|Black #232325|Moss #5c5f40', (p, c) => { p.fill(c.a); p.mottle(0.13); p.front(() => m.carharttC(p, 0, 23.4, 4.8)); }, { era: '90s, quilt lined', stitch: '#d9b070', slots: () => ({ metal: GOLD, button: GOLD }), weight: 0.9 });

// =====================================================================  FILLER: printed tees and tops
const TEE = ['jerzees', 'hanes', 'gildan', 'fruit'];
const print = (name: string, value: number, colors: string, art: Art, o: Partial<Def> = {}) => junk(TEE, name, 'tee', value, 'jersey', colors, (p, c) => { p.fill(c.a); art(p, c); }, o);
print("Gary's Gallbladder 5K Tee", 5, 'White #f0ede6 #2f5a40|Safety Yellow #e6e04a #2f5a40|Ash #cfcdc6 #2f5a40', (p, c) => p.front(() => {
  p.text("GARY'S GALLBLADDER", 0, 13.5, { font: 'cond', size: 4.4, color: c.b }); e.gallbladder(p, 0, 25, 17);
  p.text('GALLOP 5K', 0, 38.4, { font: 'futuraIt', size: 6.4, color: '#e0503f' }).text('PINE HOLLOW · 2011', 0, 42.8, { font: 'narrow', size: 2.2, color: c.b });
}).back(() => { p.text('HE’S FINE NOW', 0, 18, { font: 'cond', size: 6, color: '#e0503f' }); ['Pine Hollow Surgical', 'Gary’s Wife Denise', 'Duncan’s Donut Hut', 'Bed Warehouse II'].forEach((t, i) => p.text(t, 0, 26 + i * 4.4, { font: 'sansBold', size: 2.8, color: c.b })); }), { era: '2011', note: 'One hundred and forty runners. One organ.' });
print('Y2K Readiness Team Tee', 9, 'Royal #2b4c9b #f2d13b|Heather Grey #a9a9a6 #22304f|Black #1e1e20 #7fd07a', (p, c) => p.front(() => {
  p.poly([[-12, 13], [12, 13], [12, 27], [-12, 27]], '#101418', c.b, 0.6).text('01-01-00', 0, 18.2, { font: 'cond', size: 4.6, color: '#7fd07a', spacing: 0.06 }).text('C:\\> ALL IS WELL_', 0, 23.4, { font: 'narrow', size: 2.2, color: '#7fd07a' }).rect(-3, 27.4, 6, 1.8, c.b).rect(-6, 29, 12, 0.9, c.b);
  p.text('Y2K READINESS TEAM', 0, 34, { font: 'sansBold', size: 2.9, color: c.b }).text('DEPT. OF PARKS & BILLING', 0, 37.4, { font: 'narrow', size: 2, color: c.b });
}).back(() => p.text('WE WERE READY.', 0, 18, { font: 'heavy', size: 4.4, color: c.b }).text('(nothing happened)', 0, 23.4, { font: 'script', size: 4.4, color: c.b })), { era: '1999', note: 'Eighteen months of meetings, one shirt.' });
print('Boardwalk Airbrush Tee', 9, 'White #f2efe8 #d8447c #3f9ac0|Black #1c1c1f #f0508c #4ab8d8', (p, c) => p.front(() => {
  const g = p.ctx.createLinearGradient(0, 10, 0, 36);
  g.addColorStop(0, c.c + '00'); g.addColorStop(0.35, c.c); g.addColorStop(0.65, c.b); g.addColorStop(1, '#f2a83a00');
  p.ctx.fillStyle = g; p.ctx.fillRect(-15, 10, 30, 26);
  m.palm(p, 11, 21, 17, '#1a1a22');
  e.heart(p, 0, 24.6, 15, c.b, '#ffffff', 4);
  const [a, b] = p.rng.pick([['Kevin', 'Tina'], ['Randy', 'Jolene'], ['Todd', 'Crystal']]);
  p.text(a, 0, 21.4, { font: 'script', size: 6.6, color: '#fff', stroke: '#1a1a22', sw: 0.35, rot: -0.1 }).text(b, 0, 27.4, { font: 'script', size: 6.6, color: '#fff', stroke: '#1a1a22', sw: 0.35, rot: -0.1 }).text('forever', 0, 37.6, { font: 'bubbly', size: 5.4, color: c.c, stroke: '#1a1a22', sw: 0.3 });
}), { era: '1996', note: 'They are both doing well, separately.' });
print('Casual Friday Necktie Tee', 5, 'Heather Grey #b0afaa #8f2f37 #e0b36a|White #f0ede6 #26406f #e0503f|Mustard #c99634 #2f5a40 #f0e6cf', (p, c) => p.front(() => {
  for (const s of [-1, 1]) p.poly([[s * 7.4, 7], [s * 1.2, 11.4], [s * 6, 17.6], [s * 10.4, 9]], '#f7f4ec', '#33363c', 0.35);
  p.poly([[-2.4, 11], [2.4, 11], [1.7, 15], [-1.7, 15]], c.b, '#1c1c1f', 0.35);
  const tie: [number, number][] = [[-1.7, 15], [1.7, 15], [4.6, 43], [0, 48.6], [-4.6, 43]];
  p.poly(tie, c.b);
  p.clip(tie, () => { for (let i = 0; i < 8; i++) e.duck(p, i % 2 ? 1.3 : -1.3, 18 + i * 3.7, 3.2, c.c, c.c, i % 2 > 0); });
  p.poly(tie, undefined, '#1c1c1f', 0.4);
  p.rect(-4, 31, 8, 0.9, '#d9b65a');
}), { note: 'Dress code met on a technicality.' });
print('Chili Cook-Off Judge Tee', 5, 'Red #a8262f #f7ead0|Black #1e1e20 #f2b63c|Sand #dccdb0 #8f2018', (p, c) => p.front(() => {
  p.path('M10 36H90V44C90 74 74 88 50 88C26 88 10 74 10 44ZM2 40H12V50H6ZM98 40H88V50H94Z', 0, 23, 21, 100, '#3a3b40', '#17171a', 2);
  e.oval(p, 0, 20.6, 8.4, 1.5, '#8f2f1c'); for (const [x, y] of [[-4, 20.4], [0, 20.9], [4, 20.3]]) e.oval(p, x, y, 0.9, 0.45, '#d8763a');
  p.path('M20 0Q32 14 20 28T20 56', -4, 14, 3.4, [40, 56], undefined, c.b, 6).path('M20 0Q32 14 20 28T20 56', 3, 14, 3.4, [40, 56], undefined, c.b, 6);
  p.text('OFFICIAL JUDGE', 0, 37, { font: 'western', size: 3.7, color: c.b }).text('ST. BRENDAN’S CHILI COOK-OFF', 0, 41.4, { font: 'narrow', size: 2.1, color: c.b });
}).back(() => p.text('NO BEANS', 0, 17, { font: 'western', size: 6, color: c.b }).text('(under review)', 0, 23, { font: 'script', size: 4.4, color: c.b })), { era: '2008' });
junk(TEE, 'Glacier Cruise Crewneck', 'crewneck', 9, 'fleece', 'Teal #2c6f73 #f1ede2|Ash #cfcdc6 #26406f|Navy #26324f #f1ede2', (p, c) => {
  p.fill(c.a);
  p.front(() => {
    m.mountains(p, 0, 21.5, 31, '#8fb8cc', '#ffffff'); p.rect(-15.5, 30.6, 31, 2.4, '#dcebf0'); e.moose(p, 0, 24.6, 17, '#4a2c18');
    p.text('ALASKA', 0, 38, { font: 'western', size: 6.2, color: c.b }).text('INSIDE PASSAGE · DECK 9 BUFFET', 0, 42.6, { font: 'narrow', size: 2, color: c.b });
  });
}, { era: '1998', note: 'Bought on day one, when it turned out to be cold.' });
junk(['jerzees', 'izod', 'george'], 'Video Barn Staff Polo', 'polo', 10, 'jersey', 'Royal #2b4c9b #f2d13b|Red #a8262f #f7f0dc|Black #1e1e20 #f2d13b', (p, c) => {
  p.fill(c.a);
  p.front(() => { e.barn(p, 11, 20, 5.6, '#b8323a', '#f7f0dc'); p.text('VIDEO BARN', 11, 24.6, { font: 'heavy', size: 1.6, color: c.b }); })
    .back(() => { e.vhs(p, 0, 21, 21); p.text('BE KIND, REWIND', 0, 31, { font: 'heavy', size: 3.8, color: c.b }).text('STAFF · STORE No. 1 OF 1', 0, 35.6, { font: 'narrow', size: 2.4, color: c.b }); });
}, { era: '1997', note: 'Late fees still technically outstanding.' });
junk(['basiced', 'apt9', 'george'], 'Backyard Flame Shirt', 'bowling', 14, 'satin', 'Black #1a1a1c #d7301f|Navy #1c2745 #2f7ac0', (p, c) => {
  p.fill(c.a);
  const blue = c.name === 'Navy' ? ['#1f5aa8', '#4a9ad8', '#cfeaf8'] : undefined;
  p.both(() => m.flames(p, 74, 34, blue)).onSleeves((_, L) => { for (let i = -10; i < 12; i += 4) p.poly([[i, L + 2], [i + 2, L - 7 - (i % 3)], [i + 4, L + 2]], blue ? blue[0] : c.b).poly([[i + 1, L + 2], [i + 2, L - 3.4], [i + 3, L + 2]], blue ? blue[1] : '#f58220'); });
}, { era: '2001', slots: () => ({ button: '#f1ede2' }), note: 'Comes with strong opinions about propane.' });
junk(['apt9', 'worthington', 'hm', 'george'], 'Going-Out Shirt', 'buttonup', 8, 'satin', 'Burgundy #5e1828 #a8425a #1c1014|Electric Blue #1f2f6e #5a8ad8 #101830|Plum #3f2450 #8a6ab0 #1c1024', (p, c) => { p.fill(c.a); m.stripesV(p, [c.a, c.b, c.a, c.c, c.c, shade(c.a, 0.12)], 0.8); }, { era: '2006', note: 'Smells faintly of cologne and a cover charge.' });
junk(['quacker'], 'Pumpkin Patch Cardigan', 'cardigan', 15, 'knit', 'Midnight #1f2338|Oatmeal #dccfb4|Moss #59603a', (p, c) => {
  p.fill(c.a);
  const dark = c.a !== '#dccfb4';
  p.both(() => { p.rect(-60, 55, 120, 5.6, '#4a6b2f'); for (let x = -58; x < 60; x += 4) p.poly([[x, 55.4], [x + 1, 52.6], [x + 2, 55.4]], '#4a6b2f'); });
  p.front(() => {
    for (const [x, y, w, f] of [[-16, 48, 12, 1], [15.5, 49, 11, 0], [-9, 51, 7.5, 0], [9, 51.4, 6.6, 1]]) e.pumpkin(p, x, y, w, !!f);
    for (const [x, y] of [[-15, 20], [-7, 32], [14, 34], [18, 20], [-18, 34]]) { m.star(p, x, y, 1.5, '#e8b93a'); e.gem(p, x, y, 0.4, '#f7e08a'); }
    p.circle(12, 23, 4.6, '#f2d98a').circle(14, 21.8, 4, c.a);
    p.path('M0 14C10 2 22 4 30 14C38 4 50 2 60 14C48 12 42 16 38 24L30 18L22 24C18 16 12 12 0 14Z', -13, 26, 8, [60, 26], dark ? '#0e0f16' : '#2a2430');
  }).back(() => { for (const [x, w] of [[-13, 11], [2, 14], [17, 10]]) e.pumpkin(p, x, 49, w); });
  p.onSleeves((_, L) => m.star(p, 0, L * 0.6, 1.8, '#e8b93a'));
}, { era: 'October only', slots: () => ({ button: '#e07a22' }), ribs: (c) => [c.a, ['#e07a22']], note: 'She has one of these for every holiday, including Arbor Day.' });
junk(['chaps', 'izod', 'croft', 'stjohns'], 'Grandpa Elbow Patch Cardigan', 'cardigan', 13, 'cable', 'Camel #b48a5a #5b3823|Heather Grey #8f9194 #3a3b40|Forest #3a5240 #6b4226', (p, c) => {
  p.fill(c.a);
  p.onSleeves((_, L) => e.oval(p, 0, L * 0.52, 4.6, 6.4, c.b));
  p.front(() => { for (const s of [-1, 1]) p.poly([[s * 7, 44], [s * 19, 44], [s * 19, 57], [s * 7, 57]], shade(c.a, -0.06), shade(c.a, -0.45), 0.25).rect(s > 0 ? 7 : -19, 44, 12, 1.6, c.b); });
}, { slots: (c) => ({ button: c.b }), note: 'Butterscotch in the left pocket. It is not negotiable.' });
junk(['whitestag', 'jaclyn', 'basiced', 'croft'], 'Tiny Print Turtleneck', 'turtleneck', 5, 'jersey', 'Candy Canes #f3f0e8 #c4262e|Little Apples #22304f #c4262e|Mallards #2f4b38 #b08850', (p, c) => {
  p.fill(c.a);
  e.sprinkle(p, 6.6, (x, y, r, i) => c.name === 'Candy Canes' ? e.candyCane(p, x, y, 5.2, r) : c.name === 'Mallards' ? e.duck(p, x, y, 5, c.b, '#7fae6a', i % 2 > 0) : e.apple(p, x, y, 3.8));
}, { ribs: (c) => [c.a], weight: 1.3, note: 'Always worn under something. Never alone.' });
junk(['worthington', 'apt9', 'hm', 'merona'], 'Keynote Turtleneck', 'turtleneck', 8, 'knit', 'Black #1b1b1d|Charcoal #45474c|Camel #b48a5a|Cream #e9e0ca', (p, c) => p.fill(c.a), { weight: 1.4, note: 'One more thing: it has a small moth hole.' });
junk(['izod', 'chaps', 'dockers'], 'Member-Guest Golf Quarter-Zip', 'quarterzip', 11, 'knit', 'Navy #22304f #f1ede2|Light Blue #9fbcd8 #22304f|Stone #cfc4ac #2f5a40|Coral #dd7a66 #ffffff', (p, c) => {
  p.fill(c.a);
  p.front(() => { p.path('M48 4V92M48 6L88 20L48 34', 11, 19.4, 4, 100, c.b, c.b, 7); p.text('WILLOW CREEK C.C.', 11, 23.6, { font: 'serif', size: 1.35, color: c.b, max: 10 }).text('Member-Guest 2016', 11, 25.4, { font: 'script', size: 1.7, color: c.b }); });
}, { slots: () => ({ metal: STEEL }), weight: 1.3, note: 'Third flight, second place, still brings it up.' });
junk(['jaclyn', 'whitestag', 'croft'], 'First Grade Teacher Sweater Vest', 'sweatervest', 10, 'knit', 'Navy #22304f #f0e6cf|Red #a32e35 #f0e6cf|Oatmeal #dccfb4 #22304f', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.rect(-40, 58.4, 80, 3.4, '#e9c65a'); for (let x = -40; x < 40; x += 1) p.rect(x, 58.4, 0.18, x % 4 ? 1 : 1.8, '#3a2a1c'); });
  p.front(() => {
    e.schoolhouse(p, 0, 45, 15.5); e.apple(p, -13, 50, 8.4); e.apple(p, 13.4, 50, 8.4, '#5a9a3a');
    for (const [t, x, y, k] of [['A', -9, 27, '#e0503f'], ['B', 0, 24.6, '#e9c65a'], ['C', 9, 27, '#5aa0c8']] as const) p.text(t, x, y, { font: 'college', size: 6.6, color: k, stroke: shade(c.a, -0.5), sw: 0.25 });
    e.pencil(p, 0, 31.8, 19, -0.05);
  }).back(() => p.text('1 + 1 = 2', 0, 26, { font: 'marker', size: 5, color: c.b }));
}, { era: 'Room 12', ribs: (c) => [c.a, ['#e9c65a']], note: 'Glue stick residue sold as is.' });
junk(['basiced', 'stjohns', 'croft', 'george'], 'Office Party Reindeer Vest', 'sweatervest', 12, 'knit', 'Forest #24513a #f3efe4 #a8262f|Red #a3242c #f3efe4 #24513a', (p, c) => {
  p.fill(c.a);
  const K = { h: '#d9b98a', b: '#8a5a34', k: '#17171a', l: '#e3c9a0', r: '#ff3b30', w: c.b, g: '#3f8a4a', t: '#5b3a20', c: c.c };
  e.fairIsle(p, ['w...w...', '.w.w.w.w', '..w...w.'], 11, 0.9, K);
  e.fairIsle(p, e.TREE.map((r) => '.' + r + '..'), 50, 1.05, c.a === '#24513a' ? { ...K, g: '#7fae6a' } : K);
  p.front(() => { e.stitches(p, e.REINDEER, 0, 32.5, 1.5, K); p.circle(0, 40.6, 2.3, '#e8342a', '#8f1a14', 0.2).circle(-0.7, 39.8, 0.6, '#ffb0a8'); for (const s of [-1, 1]) e.stitches(p, e.FLAKE, s * 17, 40, 0.62, K); });
}, { era: 'December', ribs: (c) => [c.c], note: 'The nose lit up for one party in 2009.' });
junk(['nobo', 'oldnavy', 'forever21', 'mossimo'], 'Lace Layering Cami', 'cami', 4, 'jersey', 'Hot Pink #d8447c #f6c4d6|White #f2efe8 #ffffff|Black #1b1b1d #55555e|Aqua #57b0b8 #cfe9ea', (p, c) => { p.fill(c.a); p.both(() => e.lace(p, -40, 40, 69.4, 1.1, c.b)).front(() => e.lace(p, -11, 11, 17.6, 0.9, c.b)); }, { era: '2005', weight: 1.4, note: 'You needed three, in three colors, at once.' });

// =====================================================================  FILLER: outerwear, bottoms and one-piece decisions
junk(['athleticworks', 'whitestag', 'danskin', 'basiced'], 'Mall Walkers Track Jacket', 'trackjacket', 9, 'nylon', 'Teal/Purple #1f8288 #6a4a9a #e9a0b8|Navy/Coral #26324f #dd6f5c #f0e6cf|Plum/Jade #5b2f5e #3f9a80 #f0d48a', (p, c) => {
  p.fill(c.a);
  p.both(() => p.poly([[-70, -40], [70, -40], [70, 12], [0, 26], [-70, 12]], c.b).poly([[-70, 12], [0, 26], [70, 12], [70, 14.6], [0, 28.6], [-70, 14.6]], c.c));
  p.onSleeves((_, L) => p.poly([[-20, L * 0.4], [20, L * 0.52], [20, L * 0.68], [-20, L * 0.56]], c.b));
  p.back(() => p.text('MALL WALKERS', 0, 36, { font: 'futuraIt', size: 5, color: '#fff' }).text('Eastgate Plaza · 7 AM sharp', 0, 41.6, { font: 'script', size: 3.4, color: c.c }));
}, { era: '1994', ribs: (c) => [c.b], slots: () => ({ metal: STEEL, cord: '#f1ede2' }), note: 'You can hear it coming from the food court.' });
junk(['unbranded', 'izod', 'george', 'whitestag'], 'Regional Bank Fleece Vest', 'vest', 9, 'wool', 'Charcoal #45484f #f1ede2|Navy #22304f #f1ede2|Heather Grey #9a9da2 #22304f', (p, c) => {
  p.fill(c.a);
  p.front(() => { p.poly([[6.6, 18], [9, 16.2], [11.4, 18]], c.b); for (let i = 0; i < 4; i++) p.rect(6.9 + i * 1.12, 18.3, 0.7, 2.2, c.b); p.rect(6.6, 20.7, 4.8, 0.5, c.b).text('First Prairie', 9.4, 22.8, { font: 'serif', size: 1.7, color: c.b }).text('BANK & TRUST', 9.4, 24.4, { font: 'narrow', size: 1, color: c.b, spacing: 0.08 }); });
}, { slots: (c) => ({ metal: '#2a2a2e', trim: shade(c.a, -0.3) }), weight: 1.4, note: 'Worn over a checked shirt by four different Bryans.' });
junk(['whitestag', 'basiced', 'stjohns', 'athleticworks'], 'Lift Ticket Ski Parka', 'parka', 17, 'nylon', 'Pink/Teal #d8447c #1f9a9a #f2d13b|Purple/Yellow #5b3d8a #f2d13b #f0508c|Red/Royal #b0202c #2450a8 #f1efe9', (p, c) => {
  p.fill(c.a);
  p.both(() => p.poly([[-70, -40], [70, -40], [70, 10], [20, 20], [0, 12], [-20, 20], [-70, 10]], c.b).poly([[-70, 36], [-10, 48], [30, 38], [70, 50], [70, 62], [30, 48], [-10, 58], [-70, 46]], c.c));
  p.onSleeves((_, L) => p.rect(-20, L * 0.4, 40, 5, c.c).rect(-20, L * 0.4 + 5, 40, L, c.b));
  p.front(() => { e.liftTicket(p, 7.6, 52, '#f4f2ec', 'PINE KNOB', '$14 KIDS', 0.12); e.liftTicket(p, 9.4, 55, '#f2e34a', 'MT. MODEST', 'FEB 12', -0.16); });
}, { era: '1994', slots: () => ({ cord: '#1b1b1d', metal: '#e9e6de', trim: '#1b1b1d' }), note: 'Two lift tickets still on the zip. She wanted people to know.' });
junk(['charlotte', 'nobo', 'candies'], 'Studded Pleather Moto Jacket', 'moto', 14, 'leather', 'Cherry #a31c2c #c3c7cd|Bubblegum #e08fb0 #e6eaf0|White #ebe8e1 #c3c7cd', (p, c) => {
  p.fill(c.a);
  const studs = () => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) p.circle(s * (7 + i * 1.5), 4.4 + i * 0.72 + j * 1.7, 0.5, c.b, shade(c.b, -0.5), 0.12); };
  p.both(studs).back(() => m.star(p, 0, 30, 10, 'rgba(0,0,0,0)', c.b, 5, 0.45, 0.9));
}, { era: '2009', slots: () => ({ metal: '#c9ccd2', button: '#c9ccd2' }), note: 'Peels a little more each time somebody hugs it.' });
junk(['worthington', 'jaclyn', 'whitestag'], 'Shoulder Pad Power Blazer', 'blazer', 13, 'wool', 'Fuchsia #b3246e #1b1b1d|Houndstooth #ece8de #1f2024|Teal #1f7478 #1b1b1d|Lipstick Red #b5202c #1b1b1d', (p, c) => {
  p.fill(c.a);
  if (c.name === 'Houndstooth') p.both(() => p.tile(2, 2, (x, y) => p.path('M0 0H50V25L75 0H100L50 50V100H0V75L25 50H0ZM50 50H75L100 25V50L75 75V100H50Z', x, y, 2, 100, c.b)));
  else p.part('collar', c.b).part('lapel', c.b).part('flap', c.b);
}, { era: '1988', slots: () => ({ button: '#d9b65a' }), weight: 1.2, note: 'The shoulders arrive about a minute before she does.' });
junk(['unbranded', 'worthington'], 'Gold Realtor Blazer', 'blazer', 14, 'wool', 'Gold #d0982e #54341f|Burgundy #6b2430 #e0b36a|Kelly #1f6d45 #f0d48a', (p, c) => {
  p.fill(c.a);
  p.front(() => { e.crest(p, 11, 19, 5.4, c.b, c.a, 'H H'); p.rect(-15.6, 17.4, 8.4, 2.9, '#f4f0e4').text(p.rng.pick(['Linda K.', 'Dennis', 'Barb', 'Skip']), -11.4, 18.4, { font: 'serif', size: 1.5, color: '#2a2320' }).text('Heartland Homes', -11.4, 19.7, { font: 'narrow', size: 0.85, color: '#2a2320' }); });
}, { era: '1983', slots: () => ({ button: '#e0c070' }), note: 'Million Dollar Club, back when that was several houses.' });
junk(['canyon', 'route66', 'arizona', 'fadedglory'], 'Art Room Overalls', 'overalls', 15, 'denim', 'Light Wash #8fabc9 #d8463a|Mid Wash #5b7ba3 #e9b93a|White #e9e6dc #2b57a5', (p, c) => {
  p.fill(c.a); p.mottle(0.1);
  const paint = [c.b, '#e9b93a', '#3f8a5a', '#d8447c', '#3d6fb5', '#f4f1e8'];
  p.both(() => { for (let i = 0; i < 150; i++) { const x = p.rng.range(-0.5, 0.5) * p.w, y = p.top + p.rng.next() * p.h, r = p.rng.range(0.25, 1.5), k = p.rng.pick(paint); p.circle(x, y, r, k); for (let j = 0; j < 3; j++) p.circle(x + p.rng.gauss() * r * 2, y + p.rng.gauss() * r * 2, r * 0.25, k); if (r > 1.2) p.rect(x - 0.18, y, 0.36, p.rng.range(2, 6), k); } })
    .front(() => e.daisy(p, 0, 23.5, 3.2));
}, { era: '90s', stitch: '#d9a352', slots: () => ({ metal: '#c98e4b', button: '#c98e4b' }), note: 'Every stain is a unit on primary colors.' });
junk(['nobo', 'arizona', 'mossimo', 'aeagle'], 'Embroidered Daisy Flares', 'flares', 12, 'denim', 'Mid Wash #5b7ba3 #b4cbe2|Dark Rinse #28395a #587aa3|Light Wash #9fb9d4 #eef3f7', (p, c) => {
  p.fill(c.a); p.fade(c.b, 0.55);
  p.both(() => { for (const [x, y, r] of [[19, 92, 4.2], [12, 84, 2.8], [21, 79, 3.2], [16, 71, 2.2], [22, 65, 1.8], [-20, 95, 3], [-14, 90, 2.2], [-22, 86, 1.8]]) {
    p.path('M0 0C10 16 4 34 14 50', x + 0.6, y + r * 1.6, 1.8, [14, 50], undefined, '#3f8a4a', 6);
    e.oval(p, x + 1.6, y + r * 1.5, 1.4, 0.55, '#3f8a4a', -0.5); e.daisy(p, x, y, r, y % 2 ? '#fbf8ee' : '#f0a8c0');
  } });
}, { era: '1999', stitch: '#d9a352', slots: brass, weight: 1.1, note: 'The hems have seen every puddle of tenth grade.' });
junk(['lee', 'canyon', 'route66', 'arizona'], 'Dad Jorts', 'jorts', 8, 'denim', 'Mid Wash #5b7ba3 #a9c1dc|Light Wash #9fb9d4 #eef3f7|Black #2a2b2f #55575c', (p, c) => {
  p.fill(c.a); p.fade(c.b, 0.6);
  p.back(() => p.rect(8, 0.4, 8.4, 3.4, '#b5834a').text('VERY RELAXED', 12.2, 1.9, { font: 'sansBold', size: 1.2, color: '#4a2c14', max: 7.4 }));
}, { stitch: '#d9a352', slots: brass, weight: 1.6, note: 'There is a phantom outline where the phone clip lived.' });
junk(['lularoe'], 'Extremely Printed Maxi Skirt', 'maxiskirt', 12, 'jersey', 'Donuts #57b0b8 #e58fb0 #f2e6d0|Pineapples #e58fa0 #eab038 #3f8a4a|Zigzag #1f2338 #e0503f #f2b63c #3f9a80', (p, c) => {
  p.fill(c.a);
  if (c.name === 'Donuts') e.sprinkle(p, 9, (x, y, _r, i) => e.donut(p, x, y, 3.6, ['#e58fb0', '#7a4a2a', '#f2e6d0'][i % 3], c.a));
  else if (c.name === 'Pineapples') e.sprinkle(p, 8.4, (x, y) => e.pineapple(p, x, y, 6));
  else p.both(() => { let i = 0; for (let y = p.top - 6; y < p.top + p.h + 6; y += 3, i++) { p.ctx.beginPath(); for (let x = -61, k = 0; x < 62; x += 3, k++) p.ctx.lineTo(x, y + (k % 2) * 3); p.ctx.lineWidth = 2.2; p.ctx.strokeStyle = [c.b, c.c, c.d, '#f1ede2', c.a][i % 5]; p.ctx.stroke(); } });
}, { era: '2016', slots: (c) => ({ cord: c.a }), weight: 1.6, note: 'One of four hundred from the same garage.' });
junk(['whitestag', 'cherokee', 'stjohns', 'jaclyn'], 'Tiered Prairie Skirt', 'maxiskirt', 10, 'canvas', 'Turquoise #3f8f96 #f0e6cf #b8482f|Brick #8f3a2a #f0dfb8 #2f5a5c|Denim Blue #4a6a94 #f0e6cf #a8323a', (p, c) => {
  p.fill(c.a);
  p.both(() => [0.3, 0.62].forEach((k, i) => {
    const y = p.top + p.h * k;
    p.rect(-60, y, 120, p.h, shade(c.a, i ? -0.18 : 0.12));
    e.lace(p, -60, 60, y + 1.2, 1.1, c.b);
    p.rect(-60, y + 3.6, 120, 0.9, c.c);
    for (let x = -60; x < 60; x += 2.2) p.poly([[x, y - 0.6], [x + 0.2, y - 6]], undefined, shade(c.a, -0.4) + '88', 0.2, false);
    for (let x = -58; x < 60; x += 6) m.star(p, x, y + 8, 1.6, c.b, undefined, 8, 0.4);
  }));
}, { era: '1991', slots: (c) => ({ cord: c.b }), note: 'Bought in Santa Fe. Worn in Santa Fe. Donated in Ohio.' });
junk(['athleticworks', 'danskin'], 'Rec League Bricklayers Jersey', 'hoops', 6, 'mesh', 'Red/White #a8262f #f1efe9|Royal/Gold #2450a8 #f2d13b|Forest/White #2c4d3a #f1efe9', (p, c) => {
  p.fill(c.a);
  p.both(() => { for (const s of [-1, 1]) p.poly([[s * 30, 22], [s * 20.6, 25], [s * 19.4, 80], [s * 30, 80]], c.b); })
    .front(() => p.text('BRICKLAYERS', 0, 23, { font: 'college', size: 4.2, color: c.b, max: 25, arc: 60 }).text('00', 0, 38, { font: 'college', size: 17, color: c.b }))
    .back(() => p.text('00', 0, 27, { font: 'college', size: 20, color: c.b }).text('LINDQVIST ORTHODONTICS', 0, 41, { font: 'sansBold', size: 2.2, color: c.b, max: 26 }).text('Straight teeth, crooked jumpers', 0, 44.6, { font: 'script', size: 2.6, color: c.b, max: 26 }));
}, { era: '2013', weight: 1.3, note: 'Season record available on request.' });
junk(['athleticworks', 'unbranded'], 'Fantasy League Last Place Jersey', 'jersey', 8, 'mesh', 'Pink #e08fb0 #f4f2ec #6b2430|Highlighter #d8e04a #22304f #f4f2ec|Brown #6b4a2e #f2d13b #f4f2ec', (p, c) => {
  p.fill(c.a);
  p.onSleeves((_, L) => [0.36, 0.54].forEach((k) => p.rect(-20, L * k, 40, 2.4, c.b)));
  const name = p.rng.pick(['KYLE', 'BRENT', 'COUSIN DOUG', 'TREVOR']);
  p.front(() => p.text('LAST PLACE', 0, 17, { font: 'college', size: 5, color: c.b, stroke: c.c, sw: 0.25 }).text('0', 0, 34, { font: 'college', size: 22, color: c.b, stroke: c.c, sw: 0.6 }))
    .back(() => p.text(name, 0, 14, { font: 'college', size: 5.6, color: c.b, max: 32 }).text('0', 0, 32, { font: 'college', size: 24, color: c.b, stroke: c.c, sw: 0.6 }).text('AUTODRAFTED', 0, 48, { font: 'sansBold', size: 3, color: c.b }));
}, { era: '2014 season', note: 'He wore it to work for a month. A deal is a deal.' });

// =====================================================================  FILLER: shoes
junk(['payless', 'athleticworks', 'basiced', 'oldnavy'], 'Dorm Shower Slides', 'slide', 4, 'leather', 'Navy #22304f #f1ede2|Black #1c1c1f #c9ccd0|Royal #2b4c9b #f2d13b', (p, c) => {
  p.fill(c.a);
  p.front(() => { p.rect(46, 0, 34, 42, shade(c.a, 0.08)); for (let i = 0; i < 4; i++) p.rect(48 + i * 8.6, 0, 3.6, 42, shade(c.a, i % 2 ? 0.2 : 0.14)); p.rect(54, 14, 18, 12, c.b).text('SPORT', 63, 20.4, { font: 'futuraIt', size: 5, color: c.a, max: 15 }); });
}, { slots: (c) => ({ sole: c.a, outsole: shade(c.a, -0.2), inner: shade(c.a, -0.15), trim: c.a }), weight: 1.5, note: 'Four years of communal tile, professionally ignored.' });
junk(['unbranded', 'payless', 'basiced', 'fadedglory'], 'Foam Garden Clogs', 'clog', 5, 'leather', 'Lime #a3c83a|Orange #e8782a|Purple #6a4a9a|Navy #26324f', (p, c) => {
  p.fill(c.a);
  p.front(() => {
    for (const [x, y] of [[74, 9], [82, 13], [66, 14], [75, 19], [90, 20], [84, 26]]) e.oval(p, x, y, 2, 1.6, shade(c.a, -0.55), 0, shade(c.a, -0.3), 0.4);
    m.star(p, 74, 9, 3.4, '#f2d13b', '#8a6a16'); e.daisy(p, 66, 15, 3.6, '#ffffff', '#e8782a', 7); p.circle(82, 14, 2.9, '#f5cf3a', '#222', 0.4).circle(81, 13.4, 0.5, '#222').circle(83.2, 13.4, 0.5, '#222').path('M0 0Q25 24 50 0', 82, 15.2, 2.8, [50, 24], undefined, '#222', 8);
  });
}, { slots: (c) => ({ sole: c.a, outsole: shade(c.a, -0.25), inner: shade(c.a, -0.12), trim: c.a, metal: shade(c.a, -0.4) }), weight: 1.4, note: 'Three charms remaining. The missing one was the good one.' });
junk(['candies'], 'Wooden Platform Mules', 'clog', 18, 'leather', 'Red #a8262f #d9b36a|White #ece9e1 #d9b36a|Black #1c1c1f #d9b36a', (p, c) => {
  p.fill(c.a);
  p.front(() => { for (let i = 0; i < 22; i++) p.circle(30 + i * 3.3, 38.6, 1.05, c.b, shade(c.b, -0.5), 0.3); p.path('M42 0C46 14 58 26 72 40', 50, 21, 100, [100, 42], undefined, shade(c.a, -0.4), 0.5); });
}, { era: '1979', slots: (c) => ({ sole: '#c08a4a', outsole: '#8a5a2c', inner: '#c9a06a', metal: c.b, trim: '#a8743c' }), weight: 0.8, note: 'Audible on hardwood from two rooms away.' });
junk(['payless'], 'Dyed-to-Match Bridesmaid Pumps', 'pump', 5, 'satin', 'Seafoam #8fcdb8|Periwinkle #8a94cc|Peach #efb08f|Teal #1f7f82', (p, c) => {
  p.fill(c.a);
  p.front(() => { for (const s of [-1, 1]) p.poly([[84, 6], [84 + s * 7, 1.5], [84 + s * 7, 10.5]], shade(c.a, -0.08), shade(c.a, -0.4), 0.35); e.gem(p, 84, 6, 1.5, '#e6eaf0'); });
}, { era: '1997', slots: (c) => ({ sole: c.a, outsole: '#d9c9a8', inner: '#efe6d6', metal: '#d9dde2', trim: c.a }), weight: 1.3, note: 'Worn once, at Deborah’s. She said they could be worn again.' });
junk(['ninewest', 'worthington', 'apt9'], 'Third Interview Pumps', 'pump', 13, 'leather', 'Black #1b1b1d|Nude #cda385|Cordovan #54201f|Leopard #c99a5b', (p, c) => { if (c.name === 'Leopard') { m.leopard(p); p.front(() => { for (let i = 0; i < 90; i++) { const x = p.rng.range(0, 100), y = p.rng.range(0, 42), r = p.rng.range(1.2, 2); e.oval(p, x, y, r * 1.3, r, '#241812', p.rng.next() * 3); e.oval(p, x, y, r * 0.7, r * 0.5, '#8f5a2c', 0.4); } }); } else p.fill(c.a); }, { slots: (c) => ({ sole: '#1b1b1d', outsole: '#8a6a4a', inner: '#d9c3a4', trim: c.name === 'Leopard' ? '#1b1b1d' : c.a, metal: '#c9a04a' }), weight: 1.3, note: 'She got the job. The shoes stayed in the drawer.' });
junk(['payless', 'candies', 'charlotte'], 'Line Dancing Boots', 'cowboyboot', 15, 'leather', 'White/Pink #eeebe4 #e08fb0 #c9ccd2|Red/White #a8262f #f1efe9 #c9ccd2|Turquoise #3f9aa0 #f1ede2 #c9ccd2', (p, c) => {
  p.fill(c.a);
  p.front(() => {
    e.wingtip(p, c.b, shade(c.b, -0.35));
    m.star(p, 21, 11, 7.4, c.b, shade(c.b, -0.4), 5, 0.42, 0.4); for (const [x, y] of [[7, 5], [35, 5], [7, 18], [35, 18]]) m.star(p, x, y, 2.6, c.b);
    p.rect(0, 0, 44, 1.6, c.b); for (let i = 0; i < 22; i++) p.rect(i * 2, 1.4, 0.7, 4.6 + (i % 2), c.b);
  });
}, { era: '1993', slots: (c) => ({ sole: '#7a5a3a', outsole: '#2a1a10', trim: c.b, metal: c.c }), note: 'Knows the first half of every dance.' });
junk(['bass'], 'Weejuns Penny Loafers', 'loafer', 19, 'leather', 'Burgundy #561c1e|Black #1b1a1b|Tan #9a6232', (p, c) => {
  p.fill(c.a);
  p.front(() => {
    p.path('M58 0C66 4 80 8 92 12C100 16 100 24 92 26C82 26 70 20 60 14', 50, 21, 100, [100, 42], shade(c.a, 0.05), shade(c.a, -0.55), 0.5);
    p.poly([[44, 0], [60, 0], [64, 20], [60, 34], [52, 34], [46, 16]], shade(c.a, 0.1), shade(c.a, -0.55), 0.4).poly([[49, 9], [57, 8], [58, 13], [50, 14]], shade(c.a, -0.6)); p.circle(53.6, 11, 2.1, '#b06a3a', '#5a3013', 0.3);
  });
}, { era: '80s, made in Maine', slots: () => ({ sole: '#2a1a10', outsole: '#1c120c', inner: '#c9a06a' }), note: 'The penny is from 1986 and not included in the price.' });

// =====================================================================  FILLER: bags
junk(['unbranded'], 'Partner Summit Laptop Bag', 'messenger', 6, 'nylon', 'Black #1e1e21 #f1ede2 #e0702a|Navy #22304f #f1ede2 #7fb4cc', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-22, 2.4, 44, 0.5, shade(c.a, 0.25)).rect(-22, 18.4, 44, 0.9, c.c));
  p.front(() => { p.circle(-8.6, 10.2, 1.7, undefined, c.b, 0.55); p.text('SynerTech', 1.6, 10.2, { font: 'sansBold', size: 2.7, color: c.b }).text('PARTNER SUMMIT ’08 · SCOTTSDALE', 0, 14, { font: 'narrow', size: 1.35, color: c.b, spacing: 0.04 }); });
}, { era: '2008', slots: () => ({ trim: '#17171a', metal: '#6a6c72', inner: '#3a3b40' }), weight: 1.5, note: 'Contains one lanyard, one mint and a business card for Craig.' });
junk(['unbranded', 'athleticworks'], 'Theme Park Fanny Pack', 'beltbag', 7, 'nylon', 'Neon Pink #f0508c #1fb0b0 #f2e34a|Purple #6a3fa0 #f2a02e #4ad0b8|Teal #1f9a9a #f0508c #f2e34a', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.poly([[-20, 9], [20, 5], [20, 16], [-20, 16]], c.b).poly([[-20, 8.2], [20, 4.2], [20, 5], [-20, 9]], '#1b1b1d'); for (let i = 0; i < 26; i++) { const x = p.rng.range(-15, 15), y = p.rng.range(0, 14), a = p.rng.next() * 6; i % 3 ? p.poly([[x, y], [x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6]], undefined, c.c, 0.35, false) : p.poly([[x, y], [x + 1.1, y + 0.3], [x + 0.4, y + 1.2]], '#1b1b1d'); } });
  p.front(() => { p.rect(-7.4, 4.6, 14.8, 5.6, '#fbf8ee').text('WONDER GULCH', 0, 6.4, { font: 'western', size: 1.7, color: '#6a3fa0', max: 13.4 }).text('I rode the Twister ’92', 0, 8.8, { font: 'script', size: 1.9, color: '#d8447c', max: 13 }); });
}, { era: '1992', slots: (c) => ({ trim: '#1b1b1d', metal: '#2a2a2e', cord: c.b }), weight: 1.2, note: 'Sunscreen in the front pocket, expired during a previous administration.' });
junk(['jaclyn', 'worthington', 'unbranded'], 'Sunday Best Handbag', 'handbag', 8, 'leather', 'White #ece8de|Navy #22304f|Bone #d3c3a4|Burgundy #6b2430', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.path('M4 6C30 14 70 14 96 6', 0, 5.4, 31, [100, 20], undefined, shade(c.a, -0.35), 0.8); for (let i = -7; i < 8; i++) p.path('M0 0C6 20 6 60 0 100', i * 2, 15.4, 1.1, [12, 100], undefined, shade(c.a, -0.22), 3); });
  p.front(() => p.circle(-0.9, 1.6, 0.85, '#d9b65a', '#8a6a2a', 0.15).circle(0.9, 1.6, 0.85, '#d9b65a', '#8a6a2a', 0.15));
}, { era: '1984', slots: (c) => ({ trim: shade(c.a, -0.12), metal: '#d9b65a', inner: '#b9a48a' }), weight: 1.3, note: 'There is still a peppermint in it.' });
junk(['cherokee', 'candies', 'unbranded'], 'Crochet Beach Bucket Bag', 'bucketbag', 7, 'knit', 'Natural/Coral #e6d9b8 #dd6f5c #2c7f82|Natural/Navy #e6d9b8 #26324f #c99634|Rainbow #e6d9b8 #6a4a9a #e9b93a', (p, c) => {
  p.fill(c.a);
  const row = (y: number, k: string) => { for (let x = -14; x < 14; x += 1.5) { p.circle(x + (Math.round(y) % 2) * 0.75, y, 0.72, k, shade(k, -0.35), 0.12); } };
  p.both(() => { for (let j = 0; j < 19; j++) row(0.7 + j * 1.45, c.name === 'Rainbow' ? ['#e0503f', '#e8893a', '#e9b93a', '#5aa65a', '#3d8ac0', '#6a4a9a'][Math.floor(j / 1.6) % 6] : j % 6 === 2 || j % 6 === 3 ? c.b : j % 6 === 5 ? c.c : c.a); });
}, { slots: (c) => ({ trim: '#b08850', cord: c.b, metal: '#b9a06a', inner: '#cdbd98' }), note: 'Holds a towel, a paperback and most of a beach.' });

// =====================================================================  FILLER: hats and accessories
junk(['unbranded'], 'French Club Beret', 'beret', 5, 'wool', 'Black #1b1b1d #f1ede2|Red #a31c26 #f1ede2|Navy #22304f #f1ede2', (p, c) => { p.fill(c.a); p.front(() => { e.eiffel(p, -5, 4.8, 5, c.b); p.text('Bonjour', 2.4, 4.6, { font: 'script', size: 3.4, color: c.b }).text('MR. PELLETIER’S 3RD PERIOD', 2.4, 7, { font: 'narrow', size: 0.9, color: c.b }); }); }, { era: '2004', slots: (c) => ({ trim: shade(c.a, -0.2) }), note: 'The trip to Montreal was cancelled. The hats were not.' });
junk(['unbranded'], 'Nana’s Crocheted Beret', 'beret', 6, 'knit', 'Harvest #8a5a34 #e08a2e #e9c65a #5a7a4a|Berry #6b2f5a #d98aa2 #f0e0c8 #4a6a9a', (p, c) => {
  p.fill(c.a);
  p.both(() => { [c.b, c.c, c.d, c.a, c.b, c.c, c.d].forEach((k, j) => { for (let x = -14; x < 14; x += 1.3) p.circle(x + (j % 2) * 0.65, 0.6 + j * 1.3, 0.72, k, shade(k, -0.35), 0.12); }); }).front(() => { for (const x of [-8, 0, 8]) e.granny(p, x, 4.6, 2.5, [c.a, c.c, c.b, c.d]); });
}, { era: '1977', slots: (c) => ({ trim: c.a }), note: 'Tag reads: Made especially for you by Nana. It was not made for you.' });
junk(['unbranded', 'charlotte'], 'Bride Squad Cowboy Hat', 'cowboyhat', 6, 'suede', 'Hot Pink #e2468f #ffffff|White #f0ede6 #e2468f|Holographic Lilac #b9a0dc #ffffff', (p, c) => {
  p.fill(c.a);
  p.both(() => { for (let i = 0; i < 90; i++) e.gem(p, p.rng.range(-19, 19), p.rng.range(0, 17), 0.17, c.b); });
  p.front(() => { e.crown(p, 0, 3.6, 5.4, '#e6eaf0'); p.text('Bride Squad', 0, 7.6, { font: 'bubbly', size: 2.6, color: c.b, max: 13 }); });
}, { era: 'Nashville', slots: (c) => ({ trim: c.b, metal: '#e6eaf0', cord: c.b, inner: c.a }), weight: 1.2, note: 'One of eleven. The other ten are in this same store.' });
junk(['unbranded', 'route66'], 'County Fair Straw Hat', 'cowboyhat', 8, 'canvas', 'Natural Straw #d9bd84 #a8262f|Bleached Straw #ebdfc0 #22304f', (p, c) => {
  p.fill(c.a);
  p.both(() => { for (let x = -20; x < 20; x += 0.9) for (let y = 0; y < 18; y += 0.9) if ((Math.round(x / 0.9) + Math.round(y / 0.9)) % 2) p.rect(x, y, 0.88, 0.4, shade(c.a, -0.18)); else p.rect(x, y, 0.4, 0.88, shade(c.a, 0.22)); });
}, { era: '2002', slots: (c) => ({ trim: c.b, cord: '#5b3823', metal: '#c9ccd2', inner: c.a }), note: 'Won at a ring toss for roughly forty dollars.' });
junk(['unbranded', 'basiced', 'george'], 'Ice Fishing Derby Trapper Hat', 'trapper', 9, 'canvas', 'Blaze Orange #e8681e #1b1b1d #8a5a34|Loden #4a5238 #f1ede2 #6b4a30', (p, c) => {
  p.fill(c.a);
  p.front(() => { p.rect(-4.6, 4, 9.2, 5.8, '#f4f0e4').poly([[-4.6, 4], [4.6, 4], [4.6, 9.8], [-4.6, 9.8]], undefined, '#26406f', 0.35); m.fish(p, 0, 6.2, 5, '#4a7a94'); p.text('LAKE MINNOW DERBY', 0, 8.9, { font: 'cond', size: 1.05, color: '#26406f', max: 8.2 }); });
}, { era: '1988', slots: (c) => ({ trim: c.c, inner: c.c, metal: '#c9ccd2', cord: '#1b1b1d' }), note: 'Second place, perch division.' });
junk(['route66', 'lee', 'canyon'], 'Tooled Rodeo Buckle Belt', 'belt', 13, 'leather', 'Saddle #9a5f32 #5b3218|Black #1f1e20 #55555c', (p, c) => {
  p.fill(c.a);
  p.both(() => { p.rect(-20, 0.3, 40, 0.18, c.b).rect(-20, 3.5, 40, 0.18, c.b); for (let x = -15; x < 15; x += 2.6) { for (let k = 0; k < 5; k++) p.circle(x + Math.cos(k * 1.257) * 0.62, 2 + Math.sin(k * 1.257) * 0.62, 0.46, shade(c.a, 0.12), c.b, 0.12); p.circle(x, 2, 0.32, c.b); e.oval(p, x + 1.3, 1.3, 0.62, 0.24, shade(c.a, 0.06), 0.6, c.b, 0.1); e.oval(p, x + 1.3, 2.7, 0.62, 0.24, shade(c.a, 0.06), -0.6, c.b, 0.1); } });
  p.back(() => p.rect(-5, 0.6, 10, 2.8, c.a).text(p.rng.pick(['DARRELL', 'WADE', 'BIG JIM', 'PATSY']), 0, 2.1, { font: 'western', size: 2.3, color: c.b, max: 9 }));
}, { era: '1980s', slots: () => ({ metal: '#d9b65a' }), note: 'His name is on the back, so nobody could borrow it.' });
junk(['izod', 'dockers', 'chaps', 'gap'], 'Striped Web Belt', 'belt', 4, 'canvas', 'Navy/Green #22304f #3f8a5a #f1ede2|Khaki/Red #bfa77d #a8262f #22304f|Pink/Green #e3a9b8 #4a9a5a #f1ede2', (p, c) => { p.fill(c.a); p.both(() => p.rect(-20, 1.05, 40, 1.9, c.b).rect(-20, 1.65, 40, 0.7, c.c)); }, { slots: () => ({ metal: '#c9a04a', trim: '#8a5a34' }), weight: 1.3, note: 'Holds up shorts. Implies a boat.' });
junk(['unbranded'], 'Piano Key Scarf', 'scarf', 6, 'knit', 'Ivory/Ebony #f0ebdd #17171a|Ebony/Red #f0ebdd #8f1d24', (p, c) => {
  p.fill(c.a);
  p.both(() => { for (let i = 0; i < 16; i++) { const y = i * 2.1; p.rect(-12, y, 24, 0.16, '#6a655a'); if (![2, 6].includes(i % 7)) p.rect(-12, y + 1.45, 14.5, 1.3, c.b); } });
}, { era: '1986', slots: (c) => ({ trim: c.b, cord: c.b }), note: 'Owned by a middle school band director, and you can tell.' });
junk(['unbranded'], 'Every Leftover Yarn Scarf', 'scarf', 5, 'knit', 'All of Them #8a5a34|Mostly Browns #6b4a30', (p, c) => {
  p.fill(c.a);
  const yarn = c.name.startsWith('All') ? ['#c2452f', '#e0a33a', '#2c6f73', '#6a4a9a', '#7a9a4a', '#e8dcc0', '#d98aa2', '#26324f', '#e2682a'] : ['#6b4a30', '#a8764a', '#d9c39a', '#8a5a34', '#3a2a1c', '#b5461f', '#7a7a4a'];
  const rows: [number, string][] = [];
  for (let y = -1; y < 32;) { const h = p.rng.range(0.6, 3.4); rows.push([y, p.rng.pick(yarn)]); y += h; }
  p.both(() => { rows.forEach(([y, k]) => p.rect(-12, y, 24, 5, k)); for (let y = 0; y < 31; y += 0.7) p.rect(-12, y, 24, 0.14, 'rgba(0,0,0,.16)'); });
}, { slots: () => ({ trim: '#c2452f', cord: '#e0a33a' }), note: 'Starts at a normal width. Does not end at one.' });
junk(['unbranded'], 'Credit Union Giveaway Shades', 'shades', 3, 'leather', 'Neon Green #8fdc3a #14264a|Neon Orange #f2782a #ffffff|Hot Pink #f0508c #ffffff|Sky #4ab0e0 #ffffff', (p, c) => { p.fill(c.a); p.both(() => p.text('TRI-COUNTY CREDIT UNION', 0, 1.6, { font: 'sansBold', size: 0.75, color: c.b, max: 12 })); }, { slots: (c) => ({ inner: '#2a2a30', metal: c.a }), weight: 1.4, note: 'Free with any new checking account. Three dollars here.' });
junk(['unbranded'], 'Mardi Gras Bead Strands', 'chain', 3, 'leather', 'Purple #6a2f9a #d9a83a|Green #1f8a4a #d9a83a|Gold #d9a83a #6a2f9a', (p, c) => { p.fill(c.a); p.both(() => { for (let y = 0; y < 23; y += 1.1) for (let x = -10; x < 11; x += 1.1) p.circle(x, y, 0.5, [c.a, c.b, '#1f8a4a'][Math.abs(Math.round(x / 1.1) + Math.round(y / 1.1)) % 3], undefined); }); }, { slots: (c) => ({ trim: c.a, metal: c.b }), note: 'There are always more of these. Nobody knows how.' });
junk(['unbranded', 'forever21', 'nobo'], 'Best Friends Half-Heart Necklace', 'chain', 4, 'leather', 'Silver Tone #c3c7cd #d8447c|Gold Tone #d9b65a #6a4a9a', (p, c) => { p.fill(c.a); p.front(() => { e.heart(p, 0, 17, 5, c.a, shade(c.a, -0.5)); p.poly([[0, 14.4], [0.8, 15.8], [-0.7, 17], [0.7, 18.2], [0, 19.6]], undefined, shade(c.a, -0.6), 0.25, false).text('BE FRI', 0, 16.6, { font: 'sansBold', size: 1.1, color: c.b }); }); }, { era: '1998', slots: (c) => ({ trim: c.a, metal: c.a }), note: 'If found, please return to the other half.' });

export const EVERYDAY: Design[] = OUT;
