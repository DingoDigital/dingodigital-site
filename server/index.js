// /api/get/sisyphus and /api/get/roadie: straight to the newest Android build on GitHub, so the page never links to an old one.
// Add ?ios for the iPhone file where there is one. If GitHub doesn't answer as expected: its release page.
const APPS = { sisyphus: ['Delectible/Sisyphus', 'Sisyphus', ['apk', 'ipa']], roadie: ['Delectible/Music-Box', 'Roadie', ['apk']] };

export async function api(request, env, ctx, get = fetch) {
  const url = new URL(request.url), id = url.pathname.match(/^\/api\/get\/([a-z]+)$/)?.[1];
  if (!Object.hasOwn(APPS, id ?? '')) return new Response('Not found', { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not allowed', { status: 405 });
  const [repo, name, kinds] = APPS[id], kind = url.searchParams.has('ios') ? 'ipa' : 'apk', page = `https://github.com/${repo}/releases/latest`;
  if (!kinds.includes(kind)) return new Response('Not found', { status: 404 });
  let to = page;
  try {
    // "latest" sends on to .../tag/build-<n>, and the files are named after that number.
    const quick = { redirect: 'manual', signal: AbortSignal.timeout(4000) };
    const n = (await get(page, quick)).headers.get('location')?.match(/\/tag\/build-(\d+)$/)?.[1];
    // A build can lack one of the two (no Mac was free): then the newest one before it that has it.
    for (let i = Number(n); n && i > 0 && i > n - 6; i--) {
      const file = `https://github.com/${repo}/releases/download/build-${i}/${name}-${i}.${kind}`;
      if ((await get(file, { ...quick, method: 'HEAD' })).status === 302) { to = file; break; }
    }
  } catch { /* the release page then */ }
  return new Response(null, { status: 302, headers: { Location: to, 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' } });
}
