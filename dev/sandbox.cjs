// Runs dist/ the way a sandboxed embed would: opaque origin, strict CSP, no storage.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../dist');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/frame') return r.writeHead(200, { 'content-type': 'text/html' }).end('<body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" allow="autoplay; fullscreen" src="/index.html" style="border:0;width:100vw;height:100vh"></iframe>');
  const f = path.join(root, path.normalize(u));
  if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end();
  const me = `http://localhost:${srv.address().port}`;
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'access-control-allow-origin': '*', 'content-security-policy': `default-src 'none'; script-src 'unsafe-inline' ${me}; style-src 'unsafe-inline' ${me}; font-src data: ${me}; img-src data: blob: ${me}; connect-src blob: ${me}` });
  fs.createReadStream(f).pipe(r);
}).listen(0, async () => {
  setTimeout(() => { console.log('timed out'); process.exit(1); }, 100000).unref();
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 900, height: 560 } });
  const bad = [];
  p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
  p.on('pageerror', (e) => bad.push(e.message));
  p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()));
  await p.goto(`http://localhost:${srv.address().port}/frame`);
  const f = p.frames()[1];
  await f.waitForSelector('#start:not([hidden]) [data-act=start]', { timeout: 60000 });
  await f.click('[data-act=start]');
  await p.waitForTimeout(300);
  await p.keyboard.press('p'); // the mouse is locked for looking around
  await f.click('[data-tab=market]');
  await p.waitForTimeout(500);
  await p.screenshot({ path: process.argv[2] || 'shots/sandbox.png' });
  console.log(bad.length ? 'problems:\n' + bad.join('\n') : 'sandbox ok');
  await b.close();
  srv.close();
});
