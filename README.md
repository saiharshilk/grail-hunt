# Grail Hunt

A first-person thrift store game for the browser. Flip through racks, dig in bins, check prices, and find the good stuff hiding between the family reunion tees. Then sell it on your phone.

Personal project. Fan-made and free, with no ties to any brand in it. Brand names and logos belong to their owners.

## Play it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

| | |
|---|---|
| Walk / look | WASD, mouse (Shift to hurry) |
| Dig in, look closer | E |
| Flip hangers | A / D, arrows or scroll |
| Check resale price (close up) | E or R |
| Map: the town and this store | M |
| Guide: every piece and its rarity | G |
| Pull at the heap (bins) | E or click a spot |
| Put in bag | F |
| Step back | Q |
| Phone / bag | P / B |

On a phone: drag on the left to walk, on the right to look, tap to dig in. Swipe to flip.

## How it works

The blue bins are the main event. Pull clothes off the heap until something comes loose, then look closer. The label tells you what it is. A price check tells you what it sells for, and it takes longer and hits harder the better the piece is: common, rare, epic, legendary, grail. Racks and shelves work the same way.

You start with $40 and room for 6 pieces. Each day one tag colour is half off. Pay at the checkout, sell pieces in the `flipt` app or keep them in the closet at home (16 collections pay out as you fill it), and take, counter or ignore offers. Listings keep running while you shop and overnight. Leave through the front door to end the day and get new stock.

## The stores

| Store | What it is | Bus |
|---|---|---|
| Second Chances | A bit of everything | free |
| Last Stop Outlet | Nine $1 bins, almost all junk | $2 |
| Rewind Vintage | Streetwear, band tees, archive grails | $3 |
| Sole Exchange | Sneakers and sneaker grails | $3 |
| Encore | Luxury consignment | $5 |
| St. Brenda's Rummage | Church basement, nobody looks anything up | $2 |
| Summit Exchange | Outdoor gear | $3 |
| Kura Tokyo | Japanese imports | $4 |
| Home | Your closet: everything you keep hangs here | free |

`src/data/shops.ts` sets what each one stocks and charges. Floor plans come from `tools/layouts.py`; `python tools/blender/store.py --store rewind --size 1536 --samples 64` rebuilds a building and its lighting. `node tools/odds.mjs 1000 rewind` shows what really turns up.

## Where things are

| Path | What |
|---|---|
| `src/data/brands.ts` | Every brand, its tier and its neck label |
| `src/data/filler.ts` | Generic discount-store clothes |
| `src/data/branded.ts` | Name brands: mid, hype and grail |
| `src/art/marks.ts` | Logos, patterns and prints, drawn in code |
| `src/art/painter.ts` | Paints a design onto a garment's sewing pattern |
| `src/sim/` | Stock odds, prices, buyers, save data |
| `src/world/` | Store, racks, player, people, close-up view |
| `src/world/pile.ts` | The bins: tossed clothes, pulling, what is buried |
| `src/ui/` | HUD, phone, receipts, sound |
| `tools/blender/` | Scripts that build every model and bake the store lighting |

### Add a piece

Add one entry to `src/data/branded.ts`. Measurements are in centimetres on the flat garment: x is centred, y runs down from the neck.

```ts
add('stussy', 'Stock Logo Tee', 'tee', 48, 'jersey', cw('Black #1b1b1d #f1efe9'), (p, c) => {
  p.fill(c.a);
  p.front(() => m.stussy(p, 0, 21, 14, c.b));
});
```

`/dev/catalog.html?t=grail` shows every design in a tier. Use `t=mid`, `t=hype`, `t=filler`, or `q=supreme` to search, and `b=1` for the backs.

### Rebuild the models

Needs Python 3.13 with `pip install bpy numpy pillow opencv-python-headless`.

```bash
npm run models
```

The store layout is in `src/data/layout.json`; the game and the Blender script both read it.

## Tests

```bash
npm test
```

## Publishing

Import the repo at https://vercel.com/new. `vercel.json` has the settings, and every push to `main` after that goes live by itself.
