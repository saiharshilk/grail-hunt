// How often does every piece really turn up?  node tools/odds.mjs [days] [store]
// Rolls many opening days and compares what lands on the racks with what the rarities promise.
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error' });
const { Game } = await s.ssrLoadModule('/src/sim/state.ts');
const { containersOf, SHOPS } = await s.ssrLoadModule('/src/data/shops.ts');
const { CATALOG, DESIGN, SECTION } = await s.ssrLoadModule('/src/data/catalog.ts');
const { rarityOf } = await s.ssrLoadModule('/src/data/item.ts');
const N = +(process.argv[2] ?? 1500), shop = process.argv[3] ?? 'second', ids = containersOf(shop).map((c) => c.id), n = {}, by = {}, sec = {}, steal = {};
for (let k = 0; k < N; k++) { const st = Game.fresh(k * 7919 + 13).stock; for (const i of ids.flatMap((c) => st[c])) if (i) {
  const d = DESIGN[i.design], r = rarityOf(d);
  n[d.id] = (n[d.id] ?? 0) + 1; by[r] = (by[r] ?? 0) + 1;
  const q = (sec[SECTION[d.model]] ??= {}); q[r] = (q[r] ?? 0) + 1;
  (steal[r] ??= []).push(i.price / d.value);
} }
const R = ['common', 'rare', 'epic', 'legendary', 'grail'], p = (d) => (n[d.id] ?? 0) / N;
const mid = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
console.log(shop, 'has:', R.map((r) => `${r} ${((by[r] ?? 0) / N).toFixed(2)}`).join('  '));
for (const r of R) {
  if (!by[r]) continue;
  const l = CATALOG.filter((d) => rarityOf(d) === r && n[d.id]).sort((a, b) => p(b) - p(a)), f = l.map(p);
  console.log(`\n${r}: a single piece shows up in a store ${mid(f, 0.05).toFixed(3)} / ${mid(f, 0.5).toFixed(3)} / ${mid(f, 0.95).toFixed(3)} (low, typical, high), tag is ${Math.round(mid(steal[r], 0.5) * 100)}% of value, a real steal (under 25%) ${Math.round((steal[r].filter((x) => x < 0.25).length / steal[r].length) * 100)}%`);
  console.log('  most:', l.slice(0, 7).map((d) => `${d.brands[0]} ${d.name} $${d.value} ${p(d).toFixed(3)}`).join(' | '));
  console.log('  least:', l.slice(-4).map((d) => `${d.brands[0]} ${d.name} $${d.value} ${p(d).toFixed(3)}`).join(' | '));
}
console.log('\nshare by section:', Object.entries(sec).map(([k, v]) => { const t = Object.values(v).reduce((a, b) => a + b, 0); return `${k} ` + R.map((r) => `${(((v[r] ?? 0) / t) * 100).toFixed(1)}%`).join('/'); }).join('\n  '));
process.exit(0);
