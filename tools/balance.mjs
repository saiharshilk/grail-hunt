// How fast does money grow?  node tools/balance.mjs [pieces checked per day] [runs] [store or tour]
// Plays many games with a sensible shopper: checks some pieces, buys the best margins,
// lists at market, takes offers within 15% of asking, trims stale prices.
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error' });
const { Game, CONTAINERS } = await server.ssrLoadModule('/src/sim/state.ts');
const { comps } = await server.ssrLoadModule('/src/sim/market.ts');
const { Rng } = await server.ssrLoadModule('/src/sim/rng.ts');
const [LOOKS, RUNS] = [+(process.argv[2] ?? 60), +(process.argv[3] ?? 250)];
const WHERE = process.argv[4] ?? 'second', { SHOP } = await server.ssrLoadModule('/src/data/shops.ts');
const DAYS = 14, cash = Array.from({ length: DAYS + 1 }, () => []), buys = [];
for (let run = 1; run <= RUNS; run++) {
  const g = new Game(Game.fresh(run * 101)), r = new Rng(run);
  if (process.env.CASH) g.s.cash = +process.env.CASH, g.s.capacity = 10;
  for (let d = 1; d <= DAYS; d++) {
    // a tour spends the day in the best store the money can stretch to
    const at = WHERE === 'tour' ? (g.s.cash > 2500 ? 'encore' : g.s.cash > 500 ? (d % 2 ? 'sole' : 'rewind') : g.s.cash > 25 ? 'second' : 'second') : WHERE;
    if (g.s.at !== at) g.travel(at);
    const all = CONTAINERS.filter((c) => c.shop === g.s.at).flatMap((c) => g.s.stock[c.id].flatMap((i, k) => (i ? [{ c: c.id, k, i }] : [])));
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
    cash[d].push(g.s.cash);
  }
}
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
for (const d of [1, 2, 3, 5, 7, 10, 14]) console.log(`after day ${String(d).padStart(2)}: poor $${q(cash[d], 0.1).toFixed(0)}  typical $${q(cash[d], 0.5).toFixed(0)}  lucky $${q(cash[d], 0.9).toFixed(0)}`);
console.log('pieces bought a day', (buys.reduce((a, b) => a + b, 0) / buys.length).toFixed(1));
process.exit(0);
