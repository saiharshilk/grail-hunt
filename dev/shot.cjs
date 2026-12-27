// node dev/shot.cjs out.png url [w h] : screenshot a dev page once its title is "ready"
const { chromium } = require('playwright');
const serve = require('./serve.cjs');
(async () => {
  const site = await serve();
  const jobs = process.argv.slice(2).join(' ').split(' ++ ').map((j) => j.split(' '));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(jobs.map(async ([out, url, w = 1500, h = 1000]) => {
    const p = await b.newPage({ viewport: { width: +w, height: +h } });
    p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
    p.on('pageerror', (e) => console.log('pageerror:', e.message));
    await p.goto(site.url + url);
    await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 }).catch((e) => console.log(out, e.message));
    await p.screenshot({ path: out });
  }));
  await b.close();
  await site.close();
  process.exit(0);
})();
