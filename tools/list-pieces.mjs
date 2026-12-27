// Writes docs/PIECES.md: every piece in the game, straight from the catalogue.  node tools/list-pieces.mjs
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, logLevel: 'error' });
const load = (p) => s.ssrLoadModule(p);
const [{ CATALOG, SECTION }, { BRANDS }, { RARITY, rarityOf }, { CONTAINERS }, { BIN_SECTIONS }] = await Promise.all(['/src/data/catalog.ts', '/src/data/brands.ts', '/src/data/item.ts', '/src/sim/state.ts', '/src/sim/stock.ts'].map(load));

// where can each section turn up?
const place = { rack: 'rack', shelf: 'shelf', bin: 'bin', case: 'case' };
const spots = (d) => {
  const sec = SECTION[d.model], out = new Set();
  for (const c of CONTAINERS) if (c.sections.includes(sec)) out.add(place[c.kind]);
  if (BIN_SECTIONS.includes(sec)) out.add('bin');
  if ((d.tier === 'grail' || d.tier === 'hype') && d.value < 2000 && d.value > 60) out.add('case');
  return [...out];
};
const lost = CATALOG.filter((d) => !(d.weight > 0) || !spots(d).length);
if (lost.length) throw new Error(`cannot be found in the store: ${lost.map((d) => d.id).join(', ')}`);

const order = ['grail', 'legendary', 'epic', 'rare', 'common'];
const usd = (n) => '$' + n.toLocaleString('en-US');
let md = `# Every piece in Grail Hunt\n\n${CATALOG.length} pieces in ${CATALOG.reduce((t, d) => t + d.colors.length, 0)} color options. Values are the usual resale price in good condition before trends, size and wear.\n`;
const brief = {};
for (const r of order) {
  const list = CATALOG.filter((d) => rarityOf(d) === r);
  md += `\n## ${RARITY[r].name} (${list.length})\n\n| Brand | Piece | Resells for | Colors | Found on |\n|---|---|---|---|---|\n`;
  const groups = {};
  for (const d of [...list].sort((a, b) => (r === 'common' ? 0 : BRANDS[a.brands[0]].name.localeCompare(BRANDS[b.brands[0]].name) || b.value - a.value))) {
    const brand = r === 'common' ? d.brands.map((b) => BRANDS[b].name).join(', ') : BRANDS[d.brands[0]].name;
    md += `| ${brand} | ${d.name} | ${usd(d.value)} | ${d.colors.map((c) => c.name).join(', ')} | ${spots(d).join(', ')} |\n`;
    (groups[r === 'common' ? SECTION[d.model] : brand] ??= []).push(`${d.name}${r === 'common' ? '' : ` ${usd(d.value)}`}`);
  }
  brief[r] = groups;
}
writeFileSync(new URL('../docs/PIECES.md', import.meta.url), md);
await s.close();
if (process.argv.includes('--brief')) for (const [r, g] of Object.entries(brief)) { console.log(`\n### ${r}`); for (const [k, v] of Object.entries(g)) console.log(`${k}: ${v.join('; ')}`); }
console.log(`${CATALOG.length} pieces, all obtainable`);
process.exit(0);
