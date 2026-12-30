// Plays a full loop in a real browser: rack, label, comps, bag, pay, list, sleep, sell, reload.
// node tests/game.e2e.cjs
const { chromium } = require('playwright');
const assert = require('node:assert');
const serve = require('../dev/serve.cjs');
(async () => {
  const site = await serve();
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(site.url + '/');
  const go = async () => {
    await p.waitForSelector('#start:not([hidden]) [data-act=start]', { timeout: 60000 });
    await p.click('[data-act=start]');
  };
  const mode = () => p.evaluate(() => G.mode);
  const state = (f) => p.evaluate(f);
  const stand = (x, z, yaw) => p.evaluate(([x, z, y]) => { G.player.pos.set(x, 0, z); G.player.yaw = y; G.player.pitch = -0.1; }, [x, z, yaw]);
  await go();

  // walking stops at furniture
  await stand(-1.3, 1.6, 0);
  await p.keyboard.down('w');
  await p.waitForTimeout(1500);
  await p.keyboard.up('w');
  assert(await state(() => G.player.pos.z > 0.5), 'walked through a rack');

  // flip through every hanger and come out the other end
  await stand(-1.3, -0.9, 0);
  await p.waitForSelector('#prompt:not([hidden])');
  await p.keyboard.press('e');
  assert.equal(await mode(), 'browse');
  for (let i = 0; i < 16; i++) await p.keyboard.press('d');
  assert(await state(() => { const s = G.shelves.place; return s.n === s.of; }), 'did not reach the end of the rack');
  await p.keyboard.press('a');

  // look, read, comps, bag
  await p.keyboard.press('e');
  assert.equal(await mode(), 'look');
  // the name is there straight away, the resale value only after a price check
  const name = await state(() => { const l = G.look.item; return G.name(l); });
  assert.equal(await p.textContent('#card h2'), name);
  assert(!(await p.isVisible('#card .comps')), 'gave the value away');
  await p.keyboard.press('r');
  await p.waitForSelector('#card .comps');
  await p.keyboard.press('f');
  assert.equal(await mode(), 'browse');
  assert.equal(await state(() => G.game.s.bag.length), 1);
  await p.keyboard.press('f');
  await p.keyboard.press('q');
  assert.equal(await mode(), 'roam');

  // dig through a bin: pull until something comes loose, scan it, set it aside, bag it
  await stand(0.15, 6.35, 0);
  await p.evaluate(() => { G.player.pitch = -0.6; });
  await p.waitForFunction(() => /bin/.test(document.querySelector('#prompt').textContent));
  await p.keyboard.press('e');
  assert.equal(await state(() => G.shelves.focused), null, 'could see a buried piece');
  await p.keyboard.press('f');
  assert.equal(await state(() => G.game.s.bag.length), 2, 'bagged something still buried');
  for (let i = 0; i < 4 && !(await state(() => G.shelves.focused)); i++) await p.keyboard.press('e');
  assert(await state(() => G.shelves.focused), 'nothing came loose');
  await p.waitForTimeout(260); // a hasty extra press is ignored on purpose
  await p.keyboard.press('e');
  assert.equal(await mode(), 'look');
  await p.waitForSelector('#card img', { timeout: 8000 });
  await p.click('[data-act=unlook]');
  assert(await state(() => G.shelves.pile.spots.some((q) => q.state === 'aside')), 'the piece did not go back in the bin');
  assert.notEqual(await state(() => G.shelves.pile.spots[G.shelves.browse.focus].state), 'aside', 'should move on to a piece nobody has seen');
  await p.evaluate(() => { G.shelves.browse.focus = G.shelves.pile.spots.findIndex((q) => q.state === 'aside'); });
  await p.keyboard.press('f');
  assert.equal(await state(() => G.game.s.bag.length), 3);
  await p.keyboard.press('q');
  await p.evaluate(() => { const b = G.game.s.bag[2]; G.game.s.bag.pop(); G.game.s.stock[b.from][b.slot] = b.item; G.shelves.set(b.from, b.slot, b.item); });

  // the bag view cannot take money, the register can
  await p.keyboard.press('b');
  assert(await p.isDisabled('.receipt .go'), 'paid without a register');
  await p.click('[data-act=unbag]');
  assert.equal(await state(() => G.game.s.bag.length), 1);
  await p.click('[data-act=closemodal]');
  // whatever the shuffle dealt, it has to be affordable
  await p.evaluate(() => { G.game.s.cash = Math.max(G.game.s.cash, Math.ceil(G.game.total) + 5); });
  await stand(-7.4, 3.9, Math.PI);
  await p.waitForFunction(() => /Check out/.test(document.querySelector('#prompt').textContent));
  await p.keyboard.press('e');
  const cash = await state(() => G.game.s.cash);
  await p.click('[data-act=pay]');
  assert(await state(() => G.game.s.cash) < cash);
  assert.equal(await state(() => G.game.s.closet.length), 1);

  // list it cheap, go home, and it should be gone within a few nights
  await p.keyboard.press('p');
  await p.click('[data-act=sellform]');
  await p.fill('#ask', '1');
  await p.click('[data-act=post]');
  assert.equal(await state(() => G.game.s.listings.length), 1);
  await p.click('[data-act=closephone]');
  for (let d = 0; d < 12 && (await state(() => G.game.s.listings.length)); d++) {
    await stand(6.6, 5.6, Math.PI);
    await p.waitForFunction(() => /^E?Leave/.test(document.querySelector('#prompt').textContent));
    await p.keyboard.press('e');
    await p.click('[data-act=sleep]');
    await p.click('[data-act=morning]');
  }
  assert.equal(await state(() => G.game.s.stats.sold), 1, 'never sold');

  // an offer can be countered from the phone
  await p.evaluate(() => {
    const s = G.game.s, item = s.stock.rack3.find(Boolean);
    s.listings.push({ item, paid: 5, price: 50, day: s.day, views: 9, likes: 1, offers: [{ id: 'x1', buyer: 'tester', amount: 30, max: 45, msg: 'hi', day: s.day }] });
    G.act('phone', {});
    G.act('tab', { tab: 'listings' });
  });
  await p.click('[data-act=counter]');
  await p.fill('#ctr', '44');
  await p.click('[data-act=sendcounter]');
  assert.equal(await state(() => G.game.s.stats.sold), 2);

  // a double click on Take sells one piece, not that one and whatever slides up under the cursor
  await p.evaluate(() => {
    const s = G.game.s;
    for (let k = 0; k < 3; k++) { const i = s.stock.rack4.findIndex(Boolean), item = s.stock.rack4[i]; s.stock.rack4[i] = null; s.listings.push({ item, paid: 5, price: 50, day: s.day, views: 0, likes: 0, offers: [{ id: 'd' + k, buyer: 'tester', amount: 30, max: 45, msg: 'hi', day: s.day }] }); }
    G.act('tab', { tab: 'listings' });
  });
  await p.waitForTimeout(400);
  await p.dblclick('[data-act=accept]');
  assert.equal(await state(() => G.game.s.stats.sold), 3, 'double click sold more than one');
  await p.waitForTimeout(400);
  await p.dblclick('[data-act=decline]');
  assert.equal(await state(() => G.game.s.listings.length), 2, 'double click took a listing down');

  // backing out of a counter leaves the offer alone
  await p.waitForTimeout(400);
  await p.click('[data-act=counter]');
  await p.waitForTimeout(400);
  await p.click('[data-act=uncounter]');
  assert(await p.isVisible('[data-act=accept]'));

  // the guide lists everything, finds things, and shows them in 3D
  await p.click('[data-act=closephone]');
  await p.keyboard.press('g');
  assert.equal(await p.locator('.find').count(), await state(() => G.catalog));
  await p.fill('#gq', 'arcteryx');
  assert(await p.locator('.find').count() > 5, 'search found nothing');
  assert((await p.locator('.find small').allTextContents()).every((t) => t === "Arc'teryx"));
  await p.locator('.find').first().click();
  assert.equal(await mode(), 'look');
  await p.waitForSelector('#card .comps');
  await p.waitForTimeout(400);
  await p.click('[data-act=unlook]');
  assert.equal(await p.inputValue('#gq'), 'arcteryx', 'the guide forgot the search');
  await p.waitForTimeout(400);
  await p.click('#guide [data-act=closemodal]');
  assert.equal(await mode(), 'roam');

  // take the bus: map, fare, another building with its own racks, and back
  await p.evaluate(() => { G.game.s.cash += 20; });
  const purse = await state(() => G.game.s.cash);
  await p.keyboard.press('m');
  await p.click('.pin[data-id=rewind]');
  await p.waitForTimeout(400);
  await p.click('[data-act=ride]');
  await p.waitForFunction(() => G.ready && G.here.id === 'rewind' && G.mode === 'roam', null, { timeout: 60000 });
  assert.equal(await state(() => G.game.s.cash), Math.round((purse - 3) * 100) / 100);
  assert(await state(() => G.shelves.holders.has('rewind-rack0') && !G.shelves.holders.has('rack0')), 'still the old racks');
  await p.keyboard.press('m');
  await p.click('#map [data-view=plan]');
  assert(await p.isVisible('.plan svg'), 'no floor plan');
  await p.keyboard.press('m');
  assert.equal(await mode(), 'roam');
  await stand(-4.4, -2.1, 0);
  await p.waitForFunction(() => /Flip through/.test(document.querySelector('#prompt').textContent));
  await p.keyboard.press('e');
  assert.equal(await mode(), 'browse');
  await p.keyboard.press('q');

  // keep something, go home, and find it hanging there
  const pick = await state(() => { const i = Object.values(G.game.s.stock).flat().find((x) => x && x.design === 'levis-501-original-jeans') ?? G.game.s.stock['rewind-rack2'].find(Boolean); G.game.s.closet.unshift({ item: { ...i, uid: 'e2e-keep' }, paid: 9, day: 1 }); return i.design; });
  await p.keyboard.press('p');
  await p.click('[data-act=tab][data-tab=closet]');
  await p.click('[data-act=keep][data-id=e2e-keep]');
  assert.equal(await state(() => G.game.s.closet.find((o) => o.item.uid === 'e2e-keep').keep), true);
  await p.waitForTimeout(400);
  await p.click('[data-act=tab][data-tab=keep]');
  assert(await p.isVisible('.goal.done'), 'the first collection did not finish');
  await p.keyboard.press('p');
  await p.keyboard.press('m');
  await p.waitForTimeout(400);
  await p.click('#map [data-view=town]');
  await p.waitForTimeout(400);
  await p.click('.pin[data-id=home]');
  await p.waitForTimeout(400);
  await p.click('[data-act=ride]');
  await p.waitForFunction(() => G.ready && G.here.id === 'home' && G.mode === 'roam', null, { timeout: 60000 });
  const spot = await state(() => { for (const h of G.shelves.holders.values()) if (h.slots.some((x) => x.item?.uid === 'e2e-keep' && x.obj)) return [h.c.kind, h.x, h.z]; });
  assert(spot && spot[0] === 'rack', `the kept ${pick} is not on a rail at home`);
  await stand(spot[1], spot[2] + 1.1, 0);
  await p.waitForFunction(() => /Flip through your/.test(document.querySelector('#prompt').textContent));
  await p.keyboard.press('e');
  assert.equal(await mode(), 'browse');
  await p.keyboard.press('f');
  assert.equal(await state(() => G.game.s.bag.length), 0, 'you can not shop at home');
  await p.keyboard.press('e');
  await p.waitForSelector('#card [data-act=letgo]');
  await p.waitForTimeout(400);
  await p.click('#card [data-act=letgo]');
  assert.equal(await mode(), 'roam');
  assert.equal(await state(() => [...G.shelves.holders.values()].flatMap((h) => h.slots).filter((x) => x.item).length), 0, 'it still hangs there');

  // progress survives a reload
  const want = await state(() => [G.game.s.day, G.game.s.cash, G.here.id]);
  await p.reload();
  await go();
  assert.deepEqual(await state(() => [G.game.s.day, G.game.s.cash, G.here.id]), want);
  assert.deepEqual(errors, []);
  await b.close();
  await site.close();
  console.log('full loop ok');
  process.exit(0);
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
