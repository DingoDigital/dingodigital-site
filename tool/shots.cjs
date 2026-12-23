const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '../public'), T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const s = http.createServer((q, r) => { let f = path.join(pub, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0, async () => {
  const u = `http://localhost:${s.address().port}/`, b = await chromium.launch(); const bad = [];
  await Promise.all(['light', 'dark'].flatMap((mode) => [['phone', 390, 844], ['small', 320, 568], ['land', 844, 390], ['desk', 1440, 900], ['wide', 2200, 1200]].map(async ([name, w, h]) => { const n = mode === 'dark' ? name + '-night' : name;
    const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: mode }); p.on('console', (m) => m.type() === 'error' && bad.push(n + m.text())); p.on('requestfailed', (r) => bad.push(r.url()));
    await p.goto(u); await p.waitForTimeout(1700); await p.mouse.move(10, 10);
    const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) bad.push(`${n} overflows ${o}`);
    await p.screenshot({ path: path.join(__dirname, `../shots/${n}.png`), fullPage: name !== 'wide' }); })));
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto(u); await p.waitForTimeout(1700); await p.screenshot({ path: path.join(pub, 'img/share.png') });
  console.log(bad.length ? bad : 'clean'); await b.close(); s.close(); });
