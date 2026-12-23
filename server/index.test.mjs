import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from './index.js';
const ask = (path, get, method = 'GET') => api(new Request('https://x.app' + path, { method }), {}, {}, get);
const hub = (latest, file = 302) => async (u) => u.endsWith('/latest') ? new Response(null, { status: 302, headers: { location: latest } }) : new Response(null, { status: file });
const tag = 'https://github.com/Delectible/Music-Box/releases/tag/build-43';
test('the newest build, by its own name', async () => {
  const r = await ask('/api/get/roadie', hub(tag));
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://github.com/Delectible/Music-Box/releases/download/build-43/Roadie-43.apk');
  assert.match((await ask('/api/get/sisyphus?ios', hub('https://github.com/Delectible/Sisyphus/releases/tag/build-5'))).headers.get('location'), /build-5\/Sisyphus-5\.ipa$/);
});
test('the release page when something is off', async () => {
  for (const g of [hub(tag, 404), hub('https://github.com/login'), async () => { throw new Error('down'); }])
    assert.equal((await ask('/api/get/roadie', g)).headers.get('location'), 'https://github.com/Delectible/Music-Box/releases/latest');
});
test('a build without the iPhone file: the one before it', async () => {
  const get = async (u) => u.endsWith('/latest') ? hub('https://github.com/Delectible/Sisyphus/releases/tag/build-6')(u) : new Response(null, { status: u.endsWith('Sisyphus-5.ipa') ? 302 : 404 });
  assert.match((await ask('/api/get/sisyphus?ios', get)).headers.get('location'), /build-5\/Sisyphus-5\.ipa$/);
});
test('nothing else', async () => {
  for (const p of ['/api/get/duel', '/api/get/constructor', '/api/get/roadie?ios', '/api/']) assert.equal((await ask(p, hub(tag))).status, 404);
  assert.equal((await ask('/api/get/roadie', hub(tag), 'POST')).status, 405);
});
