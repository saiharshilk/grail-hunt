// How fast does money grow?  node tools/balance.mjs [pieces checked per day] [runs]
// Plays many games with a sensible shopper: checks some pieces, buys the best margins,
// lists at market, takes offers within 15% of asking, trims stale prices.
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error' });
const { Game, CONTAINERS } = await s.ssrLoadModule('/src/sim/state.ts');
const { comps } = await s.ssrLoadModule('/src/sim/market.ts');
const { Rng } = await s.ssrLoadModule('/src/sim/rng.ts');
const [LOOKS, RUNS] = [+(process.argv[2] ?? 60), +(process.argv[3] ?? 250)];
const DAYS = 14, at = Array.from({ length: DAYS + 1 }, () => []), buys = [];
for (let run = 1; run <= RUNS; run++) {
  const g = new Game(Game.fresh(run * 101)), r = new Rng(run);
  for (let d = 1; d <= DAYS; d++) {
    const all = CONTAINERS.flatMap((c) => g.s.stock[c.id].flatMap((i, k) => (i ? [{ c: c.id, k, i }] : [])));
    for (let n = all.length - 1; n > 0; n--) { const j = Math.floor(r.next() * (n + 1)); [all[n], all[j]] = [all[j], all[n]]; }
    const seen = all.slice(0, LOOKS).map((x) => { const mid = comps(x.i, g.s.trends).mid, p = g.price(x.i); return { ...x, gain: mid * 0.9 - p, p }; }).filter((x) => x.gain > 6 && x.gain > x.p * 0.4).sort((a, b) => b.gain / Math.sqrt(b.p) - a.gain / Math.sqrt(a.p));
    for (const x of seen) if (!g.full && g.total + x.p <= g.s.cash) g.take(x.c, x.k);
    buys.push(g.s.bag.length);
    g.checkout();
    if (g.nextBag && g.s.cash > g.nextBag.price * 3) g.upgradeBag();
    for (const o of [...g.s.closet]) g.list(o.item.uid, comps(o.item, g.s.trends).mid);
    g.tick(12); // offers that come in while shopping
    const deal = () => { for (const l of [...g.s.listings]) { const best = [...l.offers].sort((a, b) => b.amount - a.amount)[0]; if (best && best.amount >= l.price * 0.85) g.accept(l, best); } };
    deal();
    g.endDay();
    deal();
    for (const l of g.s.listings) if (g.s.day - l.day >= 3) g.reprice(l.item.uid, l.price * 0.9);
    at[d].push(g.s.cash);
  }
}
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
for (const d of [1, 2, 3, 5, 7, 10, 14]) console.log(`after day ${String(d).padStart(2)}: poor $${q(at[d], 0.1).toFixed(0)}  typical $${q(at[d], 0.5).toFixed(0)}  lucky $${q(at[d], 0.9).toFixed(0)}`);
console.log('pieces bought a day', (buys.reduce((a, b) => a + b, 0) / buys.length).toFixed(1));
process.exit(0);
