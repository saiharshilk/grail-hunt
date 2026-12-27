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
    e.reebokVector(p, 47, 27, 34, c.b);
    p.text('Reebok', 15, 24, { font: 'futuraIt', size: 4.6, color: c.a }).circle(27, 7.6, 5.4, shade(c.a, -0.2)).circle(27, 7.6, 4.4, c.c, shade(c.c, -0.4), 0.4);
    p.path('M10 6Q34 28 14 62M58 2Q40 30 64 60', 27, 7.6, 8, 70, undefined, '#f4f2ec', 4);
    p.text('THE PUMP', 27, 15.4, { font: 'heavy', size: 2.3, color: c.b === '#1f2b4a' ? '#e2682a' : c.c });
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
mid('nautica', 'Competition Quarter-Zip Fleece', 'quarterzip', 36, 'fleece', 'Navy/Yellow #1b2a52 #e8c22e #f1efe9|Red/Navy #b0202c #1b2a52 #f1efe9|Forest/Cream #2c4d3a #e6dcc2 #1b2a52', (p, c) => {
  p.fill(c.a);
  p.both(() => p.rect(-70, -10, 140, 27, c.b).rect(-70, 17, 140, 5, c.c));
  p.sleeves(c.a, 0.28, 1);
  p.front(() => p.text('NAUTICA', 0, 32, { font: 'sansBold', size: 6, color: c.c, spacing: 0.04 }).text('COMPETITION', 0, 37.6, { font: 'sansBold', size: 2.5, color: c.b, spacing: 0.24 }))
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

export const EVERYDAY: Design[] = OUT;
