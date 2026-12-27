# Adding clothes

## Shapes (3D models)
`src/data/shapes.ts` lists every shape. Models are built by headless Blender scripts and saved to `public/models/<shape>.glb`, each with a detailed mesh `<shape>` and a rack version `<shape>_low`.

- Garments: sewn front and back pattern pieces in `tools/blender/garments.py` (`top()`, `pants()`, `Garment`, `.patch()` for pockets and collars, `.stand()` for stand-up collars, `.cord()`, `.button()`), draped by a cloth solver. Origin is the neck point (or waistband centre), x right, z up, metres. New ones go in their own script that imports from `garments.py` and ends with `cli(ALL, __file__)`.
- Hard goods: `tools/blender/props.py` (`shoe()`, `pillow()`, `atlas_object()`, `tube()`, `dome()`, `finish()`). Material `main` is painted by the game; `sole outsole lace inner trim metal` are flat colours a design fills in through `slots`.
- Picture layout: the texture is front half | back half, so no triangle may straddle the middle (`atlas_object` handles round things). Shoes use one picture, heel to toe.
- `tests/models.test.ts` checks every file. Then `node tools/pack.mjs`.

## Designs (what is printed on them)
One `Design` per piece. A design never repeats a brand + shape + idea that already exists (see `docs/PIECES.md`).

```ts
add('stussy', 'Stock Logo Tee', 'tee', 48, 'jersey', cw('Black #1b1b1d #f1efe9|White #ece9e1 #1b1b1d'), (p, c) => {
  p.fill(c.a);                                    // always first: base colour
  p.front(() => m.stussy(p, 0, 21, 14, c.b));     // then artwork, on front(), back() or both()
}, { era: 'late 90s', weight: 1.4, note: 'Shown on the card.', slots: (c) => ({ metal: '#c9a04a' }), ribs: false, stitch: '#d9a352' });
```
- Order: brand id, name (no brand in it), shape, resale value in dollars for good condition, fabric, colourways (`Name #a #b #c #d`), art, options.
- Garments are painted in centimetres on the flat pattern: x is centred, y runs DOWN from the neck. A tee body is about 54 wide and 72 long, chest print centre is y 20 to 24, a left-chest logo sits at x 11, y 19. Pants: y down from the waistband, legs centred on x ±14, back pockets at x ±11.5, y 15.
- Shoes: x 0 to 100 heel to toe, y 0 (laces) to 42 (sole). Start with `m.shoePanels`.
- Bags, hats, accessories: x centred, y down from the top edge, sizes in `PICTURE` (metres).
- `p` has `fill rect poly circle path text tile part sleeves onSleeves sideStripes ribs both front back`; `src/art/marks.ts` (as `m`) has patterns and logos. Seams, stitching, ribbing, mottling and wear are added for you.
- Slots: `cord button metal sole outsole lace inner trim`. Fabrics: `jersey fleece knit cable denim twill flannel nylon leather suede canvas cord mesh satin wool`. Fonts: see `src/art/fonts.ts`.
- Tiers: `filler` (junk, $3 to 20), `mid` ($15 to 190), `hype` ($45 to 420), `grail` ($160 up). `weight` is the odds within a tier, 1 is normal, 0.05 is once in a blue moon.
- Shoes that differ in more than paint (soles, springs, straps) are in `tools/blender/shoes_more.py`.
- Expansion packs live in `src/data/packs/`, each with its own brands file, and draw new logos in their own `src/art/marks-<pack>.ts`.

## Looking at it
```bash
node dev/shot.cjs out.png "/dev/catalog.html?q=stussy&n=24&c=8" 1800 1000
```
`q=` searches ids, `t=mid` shows a tier, `v=1` the second colourway, `b=1` backs, `l=1` rack versions. The script starts and stops its own server.
