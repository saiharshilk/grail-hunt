import type { Colorway, Design, Fabric, Tier } from './types';

export type Def = Omit<Design, 'id' | 'tier' | 'weight' | 'content'> & { weight?: number; content?: string };

const CONTENT: Record<Fabric, string> = {
  jersey: '100% cotton', fleece: '80% cotton, 20% polyester', knit: '60% cotton, 40% acrylic', cable: '100% wool', denim: '100% cotton', twill: '65% polyester, 35% cotton',
  flannel: '100% cotton flannel', nylon: '100% nylon shell', leather: 'Leather', suede: 'Suede', canvas: 'Cotton canvas', cord: '100% cotton corduroy', mesh: '100% polyester', satin: '100% rayon', wool: '80% wool, 20% nylon',
};
/** "Navy #22304f #fff|Black #000" -> colourways. Three-digit hex is fine. */
export const cw = (s: string): Colorway[] =>
  s.split('|').map((t) => {
    const hexes = t.match(/#[0-9a-f]{3,8}\b/gi) ?? ['#888888'];
    const name = t.slice(0, t.indexOf(hexes[0])).trim();
    const full = hexes.map((h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h));
    return { name, a: full[0], b: full[1] ?? '#ffffff', c: full[2] ?? full[1] ?? '#ffffff', d: full[3] ?? full[2] ?? full[1] ?? '#ffffff' };
  });
export const def = (tier: Tier, d: Def): Design => ({
  ...d,
  tier,
  id: `${tier === 'filler' ? 'x' : d.brands[0]}-${d.name}`.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  weight: d.weight ?? 1,
  content: d.content ?? (d.brands[0] === 'shein' ? '95% polyester, 5% elastane' : CONTENT[d.fabric]),
});
