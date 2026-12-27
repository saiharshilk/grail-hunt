// node dev/play.cjs out-prefix "js;;js" [w h] : run steps in the live game, one screenshot after each
const { chromium, devices } = require('playwright');
const serve = require('./serve.cjs');
(async () => {
  const site = await serve();
  const [, , out, script, w = 1440, h = 810, dev] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext(dev ? devices[dev] : { viewport: { width: +w, height: +h } });
  const p = await c.newPage();
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !/GPU stall|GL Driver/.test(m.text()) && console.log('console:', m.text().slice(0, 300)));
  p.on('pageerror', (e) => console.log('pageerror:', e.message, e.stack?.split('\n')[1]));
  const t0 = Date.now();
  await p.goto(site.url + '/');
  await p.waitForFunction(() => window.G || document.querySelector('#start:not([hidden])'), null, { timeout: 90000 });
  console.log('loaded in', Date.now() - t0, 'ms');
  let i = 0;
  for (const s of script.split(';;')) {
    const r = await p.evaluate(`(async()=>{const wait=(t)=>new Promise(r=>setTimeout(r,t)),key=(c)=>{dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c,key:c}))};${s}})()`).catch((e) => 'ERR ' + e.message.split('\n')[0]);
    if (r !== undefined) console.log(i, JSON.stringify(r));
    await p.screenshot({ path: `${out}${i++}.png` });
  }
  await b.close();
  await site.close();
  process.exit(0);
})();
