// Films a tap on an app's button, through to the app's own page: node tool/way.cjs duel [desk|land] [night]
// Pictures of what's on screen in shots/way/, with their times. The page here, the real app there.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [, , id = 'duel', ...more] = process.argv, pub = path.join(__dirname, '../public'), dir = path.join(__dirname, '../shots/way'), T = { html: 'text/html', css: 'text/css', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const size = more.includes('desk') ? [1280, 800] : more.includes('land') ? [844, 390] : [390, 844], name = [id, ...more].join('-');
const s = http.createServer((q, r) => { fs.readFile(path.join(pub, q.url === '/' ? 'index.html' : q.url.split('?')[0]), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[q.url.split('.').pop()] || 'text/html' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: size[0], height: size[1] }, colorScheme: more.includes('night') ? 'dark' : 'light' }), p = await c.newPage(); fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (f.startsWith(name + '_')) fs.unlinkSync(path.join(dir, f));
  p.on('pageerror', (e) => console.log('error', e.message)); await p.goto(`http://localhost:${s.address().port}/`);
  const a = p.locator(`li:has(img[src="/img/${id}.png"]) .go`); await a.scrollIntoViewIfNeeded(); await p.waitForTimeout(1800);
  const k = await c.newCDPSession(p), frames = []; let t0;
  k.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); k.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await k.send('Page.startScreencast', { format: 'jpeg', quality: 80 }); t0 = Date.now() / 1000;
  await a.click({ noWaitAfter: true }); await p.waitForTimeout(6500); await b.close(); s.close();
  for (const [t, d] of frames) fs.writeFileSync(path.join(dir, `${name}_${String(Math.max(0, Math.round((t - t0) * 1000))).padStart(5, '0')}.jpg`), Buffer.from(d, 'base64'));
  console.log(name, frames.length, 'pictures in shots/way');
});
