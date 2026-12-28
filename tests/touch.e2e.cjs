// Plays by touch on an emulated phone and replays bugs found in playtesting.
// node tests/touch.e2e.cjs
const { chromium, devices } = require('playwright');
const assert = require('node:assert');
const serve = require('../dev/serve.cjs');
(async () => {
  const site = await serve();
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ ...devices['iPhone 15 Pro'], deviceScaleFactor: 1 });
  const p = await c.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(site.url + '/');
  const start = async () => { await p.waitForSelector('#start:not([hidden]) [data-act=start]', { timeout: 60000 }); await p.tap('[data-act=start]'); };
  const g = (f, a) => p.evaluate(f, a);
  const stand = (x, z, y, t = -0.1) => g(([x, z, y, t]) => { G.player.pos.set(x, 0, z); G.player.yaw = y; G.player.pitch = t; }, [x, z, y, t]);
  await start();

  // one tap opens the leaving dialog; it must not also press what appears under the finger
  for (const y of [250, 330, 400, 410, 430]) {
    await stand(6.6, 5.6, Math.PI);
    await p.waitForFunction(() => /^E?Leave/.test(document.querySelector('#prompt').textContent));
    await p.touchscreen.tap(150, y);
    await p.waitForTimeout(450);
    assert.equal(await g(() => G.game.s.day), 1, `one tap at y=${y} ended the day`);
    assert.equal(await g(() => G.mode), 'modal', `tap at y=${y} did nothing`);
    await p.tap('[data-act=closemodal]');
  }

  // dig, leave a piece loose, reload: it is still lying there
  await stand(0.15, 6.35, 0, -0.6);
  await p.waitForFunction(() => /bin/.test(document.querySelector('#prompt').textContent));
  await p.tap('#prompt');
  for (let i = 0; i < 4 && !(await g(() => G.shelves.focused)); i++) { await g(() => G.act('look', {})); await p.waitForTimeout(350); }
  const loose = await g(() => G.shelves.focused.uid);
  await p.reload();
  await start();
  assert(await g((u) => [...G.shelves.piles.values()].some((q) => q.spots.some((s) => s.state === 'up' && s.item.uid === u)), loose), 'pulled piece was buried again by a reload');

  // editing a listing keeps its offers, and a half-typed counter survives other offers
  await g(() => {
    const s = G.game.s, pick = (k, price, off) => { const item = s.stock.rack3.filter(Boolean)[k]; s.stock.rack3[s.stock.rack3.indexOf(item)] = null; s.listings.push({ item, paid: 5, price, day: s.day, views: 9, likes: 1, offers: off }); };
    pick(0, 100, [{ id: 'a1', buyer: 'tester', amount: 60, max: 95, msg: 'hi', day: s.day }]);
    pick(1, 40, []);
    G.act('phone', {});
    G.act('tab', { tab: 'listings' });
  });
  await p.tap('[data-act=edit]');
  assert.equal(await p.inputValue('#ask'), '100');
  await p.fill('#ask', '120');
  await p.tap('[data-act=reprice]');
  assert.deepEqual(await g(() => { const l = G.game.s.listings[0]; return [l.price, l.offers.length, l.views]; }), [120, 1, 9]);
  await p.waitForTimeout(350);
  await p.tap('[data-act=counter]');
  await p.fill('#ctr', '87');
  await g(() => { document.activeElement.blur(); const l = G.game.s.listings[1]; l.offers.push({ id: 'b1', buyer: 'other', amount: 20, max: 30, msg: 'yo', day: 1 }); G.announce([{ kind: 'offer', listing: l, offer: l.offers[0] }]); });
  assert.equal(await p.inputValue('#ctr'), '87', 'an incoming offer wiped the counter');

  // the piece sells while the counter is open: say so instead of going dead
  await g(() => { const l = G.game.s.listings[0]; G.game.sell(l, 120); });
  await p.tap('[data-act=sendcounter]');
  assert(/too late/i.test(await p.textContent('#toasts')));
  assert(await p.isVisible('#phone main'), 'phone went blank');

  // nothing is stuck after lifting fingers in any order
  await g(() => G.act('closephone', {}));
  const cdp = await c.newCDPSession(p);
  const t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  await stand(4.9, 4, 0);
  await t('touchStart', [[80, 560, 1]]);
  await t('touchMove', [[80, 500, 1]]);
  await t('touchStart', [[80, 500, 1], [300, 400, 2]]);
  await t('touchMove', [[80, 500, 1], [330, 400, 2]]);
  assert(await g(() => G.player.stick.y < -0.5), 'stick did not respond');
  await t('touchEnd', [[300, 400, 2]]);
  await t('touchEnd', []);
  assert.deepEqual(await g(() => G.player.stick), { x: 0, y: 0 }, 'stick stuck');
  assert.deepEqual(errors, []);
  await b.close();
  await site.close();
  console.log('touch loop ok');
  process.exit(0);
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
