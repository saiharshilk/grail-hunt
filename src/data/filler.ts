/** Everything your aunt donated. Generic designs any discount label could have made. */
import { shade } from '../art/color';
import * as m from '../art/marks';
import { cw, def, type Def } from './def';

const TEE = ['hanes', 'gildan', 'fruit'];
const MENS = ['george', 'fadedglory', 'merona', 'croft', 'sonoma', 'stjohns', 'oldnavy', 'gap', 'arizona', 'route66', 'hm'];
const YOUNG = ['hollister', 'aero', 'aeagle', 'hm', 'forever21', 'mossimo', 'oldnavy'];
const WOMENS = ['timetru', 'shein', 'forever21', 'hm', 'charlotte', 'merona', 'cherokee', 'mossimo'];
const BASIC = cw('Navy #22304f|Heather Grey #a9a9a6|Black #1e1e20|Forest #2f4b38|Burgundy #6b2430|Khaki #bfa77d|White #ece9e1|Royal #2b4c9b|Teal #2c6f73');
const LIGHT = cw('White #f0ede6|Ash #cfcdc6|Light Blue #b4cbe0|Yellow #ecd06a|Pink #eab8c0|Sand #dccdb0');

const F: Def[] = [];
const add = (brands: string[], name: string, model: Def['model'], value: number, fabric: Def['fabric'], colors: Def['colors'], art: Def['art'], o: Partial<Def> = {}) =>
  F.push({ brands, name, model, value, fabric, colors, art, ...o });

// ---- printed tees ----
const print = (name: string, value: number, colors: Def['colors'], art: Def['art'], o: Partial<Def> = {}) => add(TEE, name, 'tee', value, 'jersey', colors, (p, c) => { p.fill(c.a); art(p, c); }, o);
const DARK = cw('Navy #22304f|Black #1e1e20|Forest #2f4b38|Maroon #6b2430|Royal #2b4c9b');
print('Family Reunion 2009 Tee', 4, cw('Teal #2c8a8f|Orange #df7a2c|Purple #5b3d86|Lime #8fb83c'), (p) => p.front(() => {
  p.text('JOHNSON FAMILY', 0, 12.5, { font: 'college', size: 4.2, color: '#fff', arc: 44 }).text('REUNION', 0, 21.5, { font: 'cond', size: 6, color: '#fff' }).text('2009', 0, 28.5, { font: 'cond', size: 7, color: '#ffe27a' });
  m.palm(p, 0, 39, 15, '#ffffff');
}).back(() => ['Grandma Ruth', 'Uncle Dave', 'Aunt Carol', 'Big Mike', 'Tiffany & Kyle', 'The Twins', 'Cousin Randy', 'Baby Emma'].forEach((t, i) => p.text(t, 0, 16 + i * 4, { font: 'script', size: 3.4, color: '#fff' }))));
print('Turkey Trot 5K Tee', 4, LIGHT, (p) => p.front(() => p.text('TURKEY TROT', 0, 16, { font: 'cond', size: 6.4, color: '#b5461f' }).text('5K', 0, 26, { font: 'futuraIt', size: 14, color: '#3c2a1c' }).text('FUN RUN & WALK · 2014', 0, 36, { font: 'narrow', size: 3, color: '#b5461f' }))
  .back(() => ['Miller Dental', 'Joe’s Auto Body', 'First Federal Bank', 'Pizza Barn', 'State Farm — Linda K.'].forEach((t, i) => p.text(t, 0, 18 + i * 5, { font: 'sansBold', size: 3, color: '#3c2a1c' }))));
print("World's Okayest Dad Tee", 5, BASIC, (p) => p.front(() => p.text("WORLD'S", 0, 17, { font: 'cond', size: 6.6, color: '#f1ede2' }).text('OKAYEST', 0, 25, { font: 'cond', size: 9, color: '#f2c14e' }).text('DAD', 0, 34, { font: 'cond', size: 9, color: '#f1ede2' })));
print('Bass Fishing Tee', 6, cw('Sage #7f8f73|Tan #c9b48c|Navy #22304f'), (p) => p.front(() => { m.fish(p, 0, 22, 27); p.text('WOMEN WANT ME', 0, 35, { font: 'western', size: 3.2, color: '#22281f' }).text('FISH FEAR ME', 0, 39.5, { font: 'western', size: 3.6, color: '#22281f' }); }));
print('Wolf Moon Tee', 9, cw('Black #17181c|Midnight #1b2338'), (p) => p.front(() => m.wolfMoon(p, 0, 27, 32)), { note: 'Three wolves would be worth more.' });
print('Cat Lady Tee', 5, LIGHT, (p) => p.front(() => { m.cat(p, 0, 23, 20); p.text('I WORK HARD SO MY CAT', 0, 37, { font: 'bubbly', size: 2.5, color: '#444' }).text('CAN HAVE A BETTER LIFE', 0, 41, { font: 'bubbly', size: 2.5, color: '#444' }); }));
print('Dog Mom Tee', 5, cw('Pink #e7a7b6|Mint #a9d4c2|Ash #cfcdc6'), (p) => p.front(() => { m.dog(p, 0, 22, 18); p.text('dog mom', 0, 36, { font: 'script', size: 7, color: '#4a2d2d' }); }));
print('Bowling League Tee', 7, DARK, (p) => p.front(() => { m.pin(p, 0, 22, 22); p.text('GUTTER GANG', 0, 37, { font: 'college', size: 4, color: '#f2c14e' }); }));
print('Cancun Souvenir Tee', 5, LIGHT, (p) => p.front(() => { m.sunset(p, 0, 23, 22); p.text('CANCÚN', 0, 38, { font: 'bubbly', size: 6.5, color: '#d6483c' }).text('MEXICO', 0, 43, { font: 'narrow', size: 2.6, color: '#2c6f73', spacing: 0.5 }); }));
print('Grand Canyon Tee', 8, cw('Rust #a4532f|Tan #c9b48c|Brown #5d4130'), (p) => p.front(() => { m.mountains(p, 0, 24, 28, '#7a3420', '#f1c27a'); p.text('GRAND CANYON', 0, 36, { font: 'western', size: 3.8, color: '#f7ead0' }); }));
print('Vote Tee', 3, LIGHT, (p) => p.front(() => p.text('VOTE', 0, 22, { font: 'heavy', size: 11, color: '#22304f' }).rect(-15, 29, 30, 1, '#c22034').text('DAN PELKEY FOR COUNTY CLERK', 0, 33, { font: 'narrow', size: 2.2, color: '#22304f' })));
print('Corporate Retreat Tee', 3, BASIC, (p) => p.front(() => p.circle(-11, 16, 2.3, undefined, '#f1ede2', 0.7).text('SynerTech', 2, 16, { font: 'sansBold', size: 3, color: '#f1ede2' })).back(() => p.text('TEAMWORK', 0, 17, { font: 'futuraIt', size: 6.4, color: '#f1ede2' }).text('makes the dream work', 0, 23, { font: 'script', size: 4, color: '#f1ede2' })));
print('Youth Soccer Coach Tee', 3, cw('Kelly #2c8a4a|Gold #e0ab35|Red #b8323a'), (p) => p.front(() => p.text('TIGERS', 0, 18, { font: 'college', size: 7.5, color: '#fff', stroke: '#111', sw: 0.35 }).text('SOCCER', 0, 26, { font: 'college', size: 4.4, color: '#fff' })).back(() => p.text('COACH', 0, 15, { font: 'college', size: 6, color: '#fff' }).text('07', 0, 29, { font: 'college', size: 18, color: '#fff' })));
print('Racing Flames Tee', 8, cw('Black #17181c'), (p) => p.both(() => m.flames(p, 73, 30)).front(() => p.text('SPEED SHOP', 0, 20, { font: 'futuraIt', size: 6, color: '#f7ead0' })));
print('Smiley Pocket Tee', 5, LIGHT, (p) => p.front(() => p.circle(10, 19, 3.6, '#f5cf3a', '#222', 0.4).circle(8.8, 18, 0.45, '#222').circle(11.2, 18, 0.45, '#222').path('M0 0Q25 26 50 0', 10, 20.4, 3.4, [50, 26], undefined, '#222', 6)));
print('Blank Tee', 3, BASIC, () => {}, { weight: 2 });
print('Peace Tie-Dye Tee', 6, cw('Rainbow #e9e4d8'), (p) => { m.tieDye(p, ['#e2574c', '#f2b63c', '#4aa564', '#3d6fb5', '#8650a0']); });
print('Vacation Bible School Tee', 3, cw('Lime #a6c63c|Orange #df7a2c'), (p) => p.front(() => p.text('ROCKY RAILWAY', 0, 18, { font: 'horror', size: 6, color: '#fff', stroke: '#224', sw: 0.35 }).text('VBS 2017', 0, 27, { font: 'cond', size: 7, color: '#224' })));

// ---- tops ----
add(YOUNG, 'Logo Graphic Tee', 'tee', 6, 'jersey', cw('Navy #26324f #f1ede2|Grey #a9a9a6 #22304f|Red #a83238 #f1ede2|White #ece9e1 #a83238'), (p, c) => { p.fill(c.a); p.front(() => p.text('CALIFORNIA', 0, 18, { font: 'college', size: 5.6, color: c.b, arc: 40 }).text('19', -8, 26, { font: 'college', size: 7, color: c.b }).text('22', 8, 26, { font: 'college', size: 7, color: c.b }).text('SURF CO.', 0, 33, { font: 'college', size: 3, color: c.b })); }, { weight: 2 });
add(MENS, 'Striped Tee', 'tee', 5, 'jersey', cw('Navy/White #e9e5da #22304f|Grey/Red #b5b3ad #8f2f37|Green/Cream #e8dfc4 #3c5a40'), (p, c) => { p.fill(c.a); m.stripesH(p, ['', c.b], 3); p.sleeves(c.a); p.onSleeves((_, L) => { for (let y = 0; y < L; y += 6) p.rect(-20, y, 40, 3, c.b); }); });
add(MENS, 'Henley Waffle Long Sleeve', 'longsleeve', 7, 'knit', BASIC, (p, c) => { p.fill(c.a); p.front(() => p.rect(-1.7, 8, 3.4, 16, shade(c.a, -0.1)).circle(0, 12, 0.5, '#ddd').circle(0, 16, 0.5, '#ddd').circle(0, 20, 0.5, '#ddd')); });
add(['athleticworks', 'danskin', 'oldnavy'], 'Dri-More Performance Tee', 'tee', 5, 'mesh', cw('Neon Yellow #cfe03a #333|Grey #8d9196 #222|Royal #2b4c9b #9ab|Red #b8323a #eee'), (p, c) => { p.fill(c.a); p.both(() => p.poly([[-30, 24], [-21, 26], [-19, 74], [-30, 74]], shade(c.a, -0.3)).poly([[30, 24], [21, 26], [19, 74], [30, 74]], shade(c.a, -0.3))); });
add(TEE.concat('george', 'oldnavy'), 'Long Sleeve Tee', 'longsleeve', 5, 'jersey', BASIC, (p, c) => p.fill(c.a));
add(['aero', 'hollister', 'aeagle', 'oldnavy'], 'Appliqué Logo Hoodie', 'hoodie', 12, 'fleece', cw('Navy #26324f #f1ede2|Maroon #6b2430 #f1ede2|Grey #a9a9a6 #26324f|Pink #dd9bab #fff'), (p, c) => { p.fill(c.a); p.front(() => p.text(p.rng.pick(['AÉRO 87', 'SO CAL', 'EST. 1977', 'VARSITY']), 0, 24, { font: 'college', size: 7, color: c.b, stroke: shade(c.a, -0.5), sw: 0.4 })); }, { weight: 2 });
add(['fruit', 'hanes', 'athleticworks', 'george'], 'Plain Pullover Hoodie', 'hoodie', 9, 'fleece', BASIC, (p, c) => p.fill(c.a), { weight: 2 });
add(['athleticworks', 'george', 'mossimo', 'oldnavy'], 'Basic Zip Hoodie', 'ziphoodie', 9, 'fleece', BASIC, (p, c) => p.fill(c.a), { weight: 2 });
add(TEE, 'State University Crewneck', 'crewneck', 10, 'fleece', cw('Grey #a9a9a6 #7a2130|Maroon #6b2430 #e9d9a9|Forest #2f4b38 #f1ede2|Navy #26324f #f0a63a'), (p, c) => { p.fill(c.a); p.front(() => p.text('STATE', 0, 18, { font: 'college', size: 9, color: c.b, arc: 40 }).text('UNIVERSITY', 0, 26, { font: 'college', size: 4.4, color: c.b })); }, { weight: 1.4 });
add(TEE, 'Grandma Holiday Sweatshirt', 'crewneck', 8, 'fleece', cw('Red #a8262f|Forest #2f5a40|White #ece9e1'), (p, c) => { p.fill(c.a); p.front(() => { for (const [x, y, r] of [[-9, 27, 4], [0, 24, 5.5], [9, 27, 4]]) { p.circle(x, y, r, '#fff', '#9ab', 0.2).circle(x, y - r * 1.45, r * 0.68, '#fff', '#9ab', 0.2).circle(x - r * 0.2, y - r * 1.55, 0.3, '#222').circle(x + r * 0.2, y - r * 1.55, 0.3, '#222').poly([[x, y - r * 1.4], [x + r * 0.6, y - r * 1.3], [x, y - r * 1.25]], '#e8762b'); } p.text('Let it Snow', 0, 37, { font: 'bubbly', size: 5, color: c.a === '#ece9e1' ? '#a8262f' : '#fff' }); }); });
add(['croft', 'stjohns', 'george', 'sonoma', 'merona'], 'Argyle Sweater', 'crewneck', 8, 'knit', cw('Grey #8d8f92 #22304f #8f2f37 #eee|Tan #b99f78 #5d4130 #2f4b38 #f0e6cf|Navy #26324f #6d7f9c #a9a9a6 #eee'), (p, c) => { p.fill(c.a); p.front(() => p.clip([[-19, 9], [19, 9], [24, 26], [24, 62], [-24, 62], [-24, 26]], () => m.argyle(p, c.b, c.c, c.d))); });
add(['croft', 'stjohns', 'sonoma', 'cherokee'], 'Cable Knit Sweater', 'crewneck', 11, 'cable', cw('Oatmeal #d9ccb2|Burgundy #6b2430|Navy #26324f|Moss #6d7350'), (p, c) => p.fill(c.a));
add(['merona', 'gap', 'hm', 'george'], 'Striped Knit Sweater', 'crewneck', 8, 'knit', cw('Navy/Cream #e8dfc9 #26324f|Black/Grey #8b8b8b #1e1e20|Mustard/Brown #c99634 #5d4130'), (p, c) => { p.fill(c.a); m.stripesH(p, ['', c.b], 4); });

// ---- shirts ----
add(MENS, 'Flannel Shirt', 'buttonup', 10, 'flannel', cw('Red/Black #9c2a2e #1b1719 #d9c9b0|Green/Navy #3f5e46 #1f2a44 #d9c36a|Blue/Grey #45658c #1f2a3a #d0d0c8|Brown/Rust #7a5334 #2c1d14 #d08a45'), (p, c) => { p.fill(c.a); m.plaid(p, [[0, 5, c.b], [7.5, 0.7, c.c], [9, 0.7, c.c]], 12); }, { weight: 2.4 });
add(MENS, 'Oxford Dress Shirt', 'buttonup', 7, 'twill', cw('White #eeeeea|Light Blue #a9c1dc|Pink #e3b9bf|Cream #ebe2c9'), (p, c) => p.fill(c.a), { weight: 1.6 });
add(['croft', 'george', 'merona', 'hm'], 'Pinstripe Work Shirt', 'buttonup', 7, 'twill', cw('Blue #c3d3e6 #3d5a8c|White/Red #efece6 #a8323a|Grey #c9c9c6 #444'), (p, c) => { p.fill(c.a); m.stripesV(p, ['', '', '', c.b], 0.32); });
add(['stjohns', 'arizona', 'route66', 'fadedglory'], 'Denim Work Shirt', 'buttonup', 10, 'denim', cw('Mid Wash #5b7ba3|Dark Wash #2f4464'), (p, c) => { p.fill(c.a); p.mottle(0.09); }, { stitch: '#d9a352' });
add(['croft', 'george', 'stjohns', 'route66'], 'Dad Hawaiian Shirt', 'bowling', 9, 'satin', cw('Navy #24365c #e2574c #f2b63c|Teal #1f6f73 #f3e6c8 #e8835a|Red #a32e35 #f3e6c8 #f2b63c|Black #1d1d20 #e58fa0 #f3e6c8'), (p, c) => { p.fill(c.a); m.floral(p, [c.b, c.c], '#3f7a50', 6); }, { weight: 1.6 });
add(['croft', 'george', 'stjohns', 'oldnavy'], 'Golf Polo', 'polo', 6, 'jersey', BASIC, (p, c) => p.fill(c.a), { weight: 2 });
add(['croft', 'george', 'merona', 'stjohns'], 'Striped Polo', 'polo', 6, 'jersey', cw('Navy/Green #26324f #4c8a5b #ddd|Maroon/Grey #6b2430 #b5b3ad #ddd|White/Blue #ece9e1 #3d6fb5 #26324f'), (p, c) => { p.fill(c.a); m.stripesH(p, ['', '', '', c.b, c.c, c.b, ''], 1.6); p.part('collar', c.a); });
add(['unbranded'], 'Auto Shop Uniform Shirt', 'bowling', 14, 'twill', cw('Navy Stripe #2a3a5a #8fa0bd|Grey Stripe #8d9196 #eee'), (p, c) => { p.fill(c.a); m.stripesV(p, ['', '', '', c.b], 0.5); p.front(() => p.poly([[6, 20], [17, 20], [17, 25], [6, 25]], '#fff', '#b8323a', 0.5).text(p.rng.pick(['Earl', 'Gary', 'Rick', 'Dale', 'Big Ron']), 11.5, 22.6, { font: 'script', size: 3.6, color: '#b8323a' })).back(() => p.text('VALLEY MUFFLER', 0, 22, { font: 'college', size: 4.6, color: '#fff', arc: 40 })); }, { note: 'Name patch still on. People like that.' });

// ---- jackets ----
add(['fadedglory', 'arizona', 'route66', 'oldnavy', 'gap'], 'Denim Jacket', 'trucker', 16, 'denim', cw('Mid Wash #5b7ba3|Light Wash #8fabc9|Dark Wash #2f4464|Black #26272b'), (p, c) => { p.fill(c.a); p.mottle(0.1); }, { stitch: '#d9a352', slots: () => ({ metal: '#c98e4b' }), weight: 1.5 });
add(['george', 'athleticworks', 'oldnavy', 'mossimo'], 'Puffer Jacket', 'puffer', 14, 'nylon', cw('Black #1f2023|Navy #26324f|Red #a32e35|Olive #575a3c'), (p, c) => p.fill(c.a), { weight: 1.3 });
add(['george', 'stjohns', 'croft'], 'Members Bomber', 'bomber', 13, 'nylon', cw('Tan #a88d64|Navy #26324f|Black #1f2023|Olive #575a3c'), (p, c) => p.fill(c.a));
add(['merona', 'hm', 'croft'], 'Wool Blend Peacoat', 'coat', 18, 'wool', cw('Charcoal #3b3c40|Camel #b48a5a|Black #1f2023|Navy #232c42'), (p, c) => p.fill(c.a), { slots: (c) => ({ button: shade(c.a, -0.4) }) });
add(['unbranded'], 'Company Windbreaker', 'bomber', 8, 'nylon', cw('Royal #2b4c9b|Maroon #6b2430|Forest #2f5a40'), (p, c) => { p.fill(c.a); p.back(() => p.text('MIDWEST TRUCKING', 0, 24, { font: 'futuraIt', size: 5, color: '#fff', max: 42 }).text('LOCAL 414', 0, 31, { font: 'futuraIt', size: 4, color: '#f2c14e' })); });
add(['charlotte', 'shein', 'forever21'], 'Pleather Moto Jacket', 'trucker', 13, 'leather', cw('Black #1d1c1e|Brown #4b2f20'), (p, c) => p.fill(c.a));
add(['charlotte', 'timetru', 'cherokee'], 'Fleece Zip Jacket', 'ziphoodie', 9, 'wool', cw('Lavender #a79ac2|Teal #3f8a8c|Red #a32e35|Cream #e7ddc6'), (p, c) => p.fill(c.a));

// ---- bottoms ----
add(['fadedglory', 'route66', 'arizona', 'oldnavy', 'gap', 'george', 'sonoma'], 'Regular Fit Jeans', 'jeans', 9, 'denim', cw('Mid Wash #5b7ba3 #a9c1dc|Dark Rinse #2c3f5e #5b7ba3|Light Wash #8fabc9 #dfe9f2|Black #2a2b2f #55575c'), (p, c) => { p.fill(c.a); p.fade(c.b, 0.55); }, { stitch: '#d9a352', slots: () => ({ metal: '#c98e4b' }), weight: 3.4 });
add(['hollister', 'aeagle', 'forever21', 'shein', 'charlotte'], 'Distressed Skinny Jeans', 'jeans', 8, 'denim', cw('Light Wash #9fb9d4 #eef3f7|Black #26272b #4b4d52'), (p, c) => { p.fill(c.a); p.fade(c.b, 0.7); p.front(() => { for (const [x, y] of [[-14, 52], [13, 44], [15, 60]]) for (let i = 0; i < 6; i++) p.rect(x - 3 + p.rng.next(), y + i * 0.7, 6, 0.3, '#f1f1ec'); }); }, { stitch: '#c99a55', weight: 1.6 });
add(['fadedglory', 'route66', 'cherokee'], 'Wide Leg Jeans', 'baggy', 10, 'denim', cw('Mid Wash #5b7ba3 #a9c1dc|Dark Rinse #2c3f5e #5b7ba3'), (p, c) => { p.fill(c.a); p.fade(c.b, 0.45); }, { stitch: '#d9a352', slots: () => ({ metal: '#c98e4b' }) });
add(['george', 'croft', 'stjohns', 'merona'], 'Pleated Khakis', 'jeans', 6, 'twill', cw('Khaki #bfa77d|Stone #cfc4ac|Olive #6a6748|Navy #26324f'), (p, c) => p.fill(c.a), { weight: 1.8 });
add(['fadedglory', 'route66', 'mossimo', 'oldnavy'], 'Cargo Pants', 'cargos', 11, 'twill', cw('Khaki #b39d72|Olive #5c5f40|Grey #6f7175'), (p, c) => p.fill(c.a), { weight: 1.3 });
add(['athleticworks', 'hanes', 'fruit', 'danskin'], 'Sweatpants', 'sweats', 6, 'fleece', cw('Heather Grey #a4a4a2|Black #1f2023|Navy #26324f'), (p, c) => p.fill(c.a), { weight: 1.8 });
add(['athleticworks', 'danskin'], 'Tear-Away Track Pants', 'sweats', 9, 'nylon', cw('Navy #1f2b4a #fff|Black #1b1c1f #c22034'), (p, c) => { p.fill(c.a); p.sideStripes([c.b], 2.4); });
add(['athleticworks', 'george', 'oldnavy'], 'Mesh Gym Shorts', 'shorts', 5, 'mesh', cw('Black #1f2023 #aaa|Royal #2b4c9b #eee|Red #a32e35 #eee|Grey #85888c #222'), (p, c) => { p.fill(c.a); p.sideStripes([c.b], 1.4); }, { weight: 1.6 });
add(['george', 'croft', 'stjohns', 'oldnavy'], 'Plaid Shorts', 'shorts', 5, 'twill', cw('Blue #7f9cc0 #22304f #fff|Tan #c9b48c #7a4a2a #fff|Green #7f9a78 #2f4b38 #fff'), (p, c) => { p.fill(c.a); m.plaid(p, [[0, 4, c.b], [6, 0.8, c.c], [9, 1.5, c.b]], 12); }, { weight: 1.5 });
add(['george', 'oldnavy', 'fadedglory'], 'Swim Trunks', 'shorts', 5, 'nylon', cw('Aqua #3aa6b0 #f3e6c8 #e8835a|Navy #26324f #e2574c #f2b63c'), (p, c) => { p.fill(c.a); m.floral(p, [c.b, c.c], '#ffffff55', 7); });

// ---- women's ----
add(WOMENS, 'Floral Sundress', 'dress', 10, 'satin', cw('Navy #26324f #e58fa0 #f3e6c8|White #efeae0 #d6483c #f2b63c|Sage #8fa58a #f3e6c8 #e8835a|Black #1f1f22 #c22034 #f3e6c8'), (p, c) => { p.fill(c.a); m.floral(p, [c.b, c.c], '#4a7a50', 4.4); }, { weight: 1.7 });
add(WOMENS, 'Jersey Maxi Dress', 'dress', 8, 'jersey', cw('Black #1f2023|Coral #dd6f5c|Teal #2c6f73|Stripe #e9e5da'), (p, c) => { p.fill(c.a); if (c.name === 'Stripe') m.stripesH(p, ['', '#22304f'], 1.6); });
add(WOMENS, 'Leopard Print Dress', 'dress', 9, 'satin', cw('Leopard #c99a5b'), (p) => m.leopard(p));
add(['forever21', 'charlotte', 'shein', 'hollister'], 'Glitter Slogan Baby Tee', 'babytee', 5, 'jersey', cw('Pink #eab0c0 #fff|Black #1f1f22 #e8c34a|White #f0ede6 #dd5c8a'), (p, c) => { p.fill(c.a); p.front(() => p.text(p.rng.pick(['Diva', 'Sassy', 'Princess', 'Angel']), 0, 17, { font: 'bubbly', size: 8, color: c.b })); }, { weight: 1.5 });
add(['timetru', 'merona', 'hm', 'cherokee'], 'Ribbed Tank Top', 'tank', 4, 'knit', cw('White #f0ede6|Black #1f2023|Coral #dd6f5c|Olive #6a6748'), (p, c) => p.fill(c.a), { weight: 1.5 });
add(['forever21', 'shein', 'hm'], 'Plaid Mini Skirt', 'skirt', 8, 'wool', cw('Red #9c2a2e #1b1719 #e9d9a9|Yellow #d9b13a #222 #fff|Grey #8d8f92 #222 #fff'), (p, c) => { p.fill(c.a); m.plaid(p, [[0, 3, c.b], [5, 0.6, c.c]], 8); }, { weight: 1.3 });
add(['fadedglory', 'oldnavy', 'mossimo'], 'Denim Skirt', 'skirt', 7, 'denim', cw('Mid Wash #5b7ba3|Dark Wash #2f4464'), (p, c) => { p.fill(c.a); p.mottle(0.1); }, { stitch: '#d9a352' });

// ---- shoes ----
add(['skechers', 'athleticworks', 'danskin'], 'Walking Sneakers', 'runner', 10, 'mesh', cw('White #e9e9e6 #c3c8ce #7f9cc0|Grey/Pink #9a9ca1 #dcdde0 #d9809a|Black #26272b #3a3b40 #777'), (p, c) => { m.shoePanels(p, { base: c.a, toe: c.b, heel: c.c, eye: c.b }); p.front(() => p.poly([[34, 20], [58, 30], [54, 36], [28, 34]], c.c)); }, { slots: (c) => ({ sole: '#eeeeec', outsole: c.c, lace: c.b }), weight: 1.8 });
add(['drscholls', 'george'], 'Non-Slip Work Shoes', 'lowtop', 8, 'leather', cw('Black #1f1f21'), (p, c) => m.shoePanels(p, { base: c.a, toe: shade(c.a, 0.05), eye: shade(c.a, 0.08) }), { slots: () => ({ sole: '#1c1c1e', outsole: '#1c1c1e', lace: '#1c1c1e' }), weight: 1.3 });
add(['fadedglory', 'george', 'cherokee'], 'Canvas Sneakers', 'lowtop', 6, 'canvas', cw('Navy #26324f|Red #a32e35|White #e9e6de|Black #1f2023'), (p, c) => m.shoePanels(p, { base: c.a }), { stitch: '#fff', slots: () => ({ sole: '#f1efe8', outsole: '#cbb894', lace: '#f4f2ec' }), weight: 1.8 });
add(['croft', 'stjohns', 'george'], 'Dad Loafers', 'loafer', 9, 'leather', cw('Brown #5b3823|Black #1f1f21|Cordovan #4b1f20'), (p, c) => { p.fill(c.a); p.front(() => p.rect(40, 0, 8, 17, shade(c.a, 0.12))); }, { slots: () => ({ sole: '#2a1a10', outsole: '#1c120c' }) });
add(['route66', 'arizona', 'fadedglory'], 'Work Boots', 'boot', 14, 'suede', cw('Tan #b08850|Brown #5b3f2a'), (p, c) => m.shoePanels(p, { base: c.a, eye: shade(c.a, -0.12) }), { slots: () => ({ sole: '#3a2c20', outsole: '#2a2018', lace: '#8a6a3c', trim: '#5b3f2a' }) });

// ---- bags and hats ----
add(['unbranded'], 'Conference Tote', 'tote', 3, 'canvas', cw('Natural #e2d6bc'), (p, c) => { p.fill(c.a); p.front(() => p.text('NATIONAL', 0, 10, { font: 'heavy', size: 3.4, color: '#2b4c7a' }).text('DENTAL SUMMIT', 0, 14.5, { font: 'heavy', size: 3.4, color: '#2b4c7a' }).text('Omaha 2012', 0, 19, { font: 'script', size: 3.4, color: '#c22034' })); }, { slots: () => ({ trim: '#d9ccae' }), weight: 1.5 });
add(['mossimo', 'forever21', 'charlotte', 'merona'], 'Faux Leather Tote', 'tote', 9, 'leather', cw('Black #1f1f21|Tan #a8764a|Red #9c2a2e|Grey #8d8f92'), (p, c) => p.fill(c.a), { slots: (c) => ({ trim: shade(c.a, -0.25) }), weight: 1.6 });
add(['charlotte', 'forever21', 'shein'], 'Quilted Chain Bag', 'flapbag', 10, 'leather', cw('Black #1f1f21|Pink #d98ba0|White #ece9e1'), (p, c) => { p.fill(c.a); p.both(() => { for (let i = -40; i < 40; i += 3) p.poly([[i, 0], [i + 18, 18]], undefined, shade(c.a, -0.35), 0.16, false).poly([[i + 18, 0], [i, 18]], undefined, shade(c.a, -0.35), 0.16, false); }); }, { slots: (c) => ({ trim: shade(c.a, -0.3) }) });
add(['athleticworks', 'unbranded'], 'Gym Duffel', 'duffel', 8, 'nylon', cw('Black #1f2023|Royal #2b4c9b|Red #a32e35'), (p, c) => p.fill(c.a), { slots: () => ({ trim: '#1c1c1e', metal: '#9a9ca1' }) });
add(['unbranded', 'george'], 'School Backpack', 'backpack', 7, 'nylon', cw('Navy #26324f|Black #1f2023|Purple #5b3d86'), (p, c) => p.fill(c.a), { slots: () => ({ trim: '#1c1c1e', metal: '#9a9ca1' }), weight: 1.5 });
const HATS: [string, string, string][] = [['FEED & SEED', '#2f5a40', '#f2c14e'], ['BUD’S TOWING', '#a32e35', '#fff'], ['OMAHA', '#26324f', '#fff'], ['#1 GRANDPA', '#1f2023', '#f2c14e'], ['LAKE LIFE', '#4b8fa8', '#fff'], ['JOHN’S PLUMBING', '#e7e2d4', '#2b4c9b']];
HATS.forEach(([t, bg, fg]) => add(['unbranded'], `${t.toLowerCase().replace(/(^|[ #])([a-z])/g, (x) => x.toUpperCase())} Cap`, 'cap', 5, 'twill', cw(`Stock ${bg} ${fg.length === 4 ? '#ffffff' : fg}`), (p, c) => { p.fill(c.a); p.front(() => p.text(t, 0, 7.2, { font: 'cond', size: 3, color: c.b, max: 10 })); }, { slots: (c) => ({ trim: shade(c.a, -0.15) }) }));
add(['george', 'athleticworks', 'oldnavy'], 'Knit Beanie', 'beanie', 4, 'knit', cw('Black #1f2023|Red #a32e35|Grey #85888c|Mustard #c99634'), (p, c) => p.fill(c.a), { slots: (c) => ({ trim: c.a }), weight: 2 });
add(['croft', 'unbranded'], 'Fishing Bucket Hat', 'bucket', 5, 'canvas', cw('Khaki #bfa77d|Olive #6a6748'), (p, c) => p.fill(c.a), { weight: 1.5 });

// ---- accessories ----
add(['croft', 'george', 'stjohns'], 'Braided Dad Belt', 'belt', 4, 'leather', cw('Brown #6b4226 #c9b27a|Black #1f1f21 #b9bcc0'), (p, c) => { p.fill(c.a); p.both(() => { for (let x = -20; x < 20; x += 0.8) p.poly([[x, -1], [x + 0.8, 5]], undefined, shade(c.a, -0.35), 0.16, false).poly([[x + 0.8, -1], [x, 5]], undefined, shade(c.a, 0.12), 0.12, false); }); }, { slots: (c) => ({ metal: c.b }), weight: 1.4 });
add(['timetru', 'oldnavy', 'unbranded'], 'Acrylic Plaid Scarf', 'scarf', 5, 'wool', cw('Red #a32e35 #1b1719 #e9d9a9|Grey #8d8f92 #222 #fff|Camel #b48a5a #3a2418 #f0e6cf'), (p, c) => { p.fill(c.a); m.plaid(p, [[0, 2.4, c.b], [4.4, 0.5, c.c]], 7); }, { weight: 1.4 });
add(['unbranded', 'forever21'], 'Drugstore Sunglasses', 'shades', 3, 'leather', cw('Black #1f1f21|Tortoise #6b4226|Red #a32e35'), (p, c) => p.fill(c.a), { slots: () => ({ inner: '#2a2320' }), weight: 1.4 });
add(['unbranded', 'charlotte'], 'Chunky Bead Necklace', 'chain', 3, 'leather', cw('Turquoise #3aa6b0|Coral #dd6f5c|Black #1f1f21'), (p, c) => p.fill(c.a), { slots: (c) => ({ trim: c.a, metal: '#c9b27a' }), weight: 1.2 });

export const FILLER = F.map((d) => def('filler', d));
