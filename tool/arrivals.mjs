// Do the ways into the apps (public/go.js) still end where each app begins? Reads the apps' live pages.
//   node tool/arrivals.mjs           says what changed; colours and pictures are updated in tool/arrivals.json by itself
//   node tool/arrivals.mjs --seen    after looking at a changed opening (and redrawing the way if needed): remember it
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(import.meta.dirname, 'arrivals.json'), old = JSON.parse(fs.readFileSync(file, 'utf8')), seen = process.argv.includes('--seen');
const get = u => execFileSync('curl', ['-sfL', '-m', '20', u], {maxBuffer: 2e7}).toString();
const find = (text, re, what) => text.match(re)?.[1] ?? (() => { throw new Error(`can't find ${what}`); })();
// May this app open inside our window (when dingodigital.app is installed)? Its site says so in this header.
const inside = u => /frame-ancestors[^;]*https:\/\/dingodigital\.app(?![\w.-])/i.test(execFileSync('curl', ['-sfIL', '-m', '20', u]).toString());
// May this page read the app's list of files, to load them ahead? (Access-Control-Allow-Origin)
const opens = u => /access-control-allow-origin: *(\*|https:\/\/dingodigital\.app)/i.test(execFileSync('curl', ['-sfIL', '-m', '20', '-H', 'Origin: https://dingodigital.app', u + 'flutter_bootstrap.js']).toString());
const APPS = {
  duel() {
    const url = 'https://duel.dingodigital.app/', page = get(url);
    // The ghost's opening is drawn in Dart: its source is public.
    const src = ['launch_curtain', 'launch_sim'].map(f => get(`https://raw.githubusercontent.com/Delectible/Duel/main/lib/core/startup/${f}.dart`)).join('');
    const css = find(page, /<style>([\s\S]*?)<\/style>/, 'the page style');
    return [{way: 'goop', url, color: find(css, /html, body \{[^}]*background: (#\w{6})/, 'the yellow'), live: url + 'manifest.json', flutter: opens(url), inside: inside(url)}, css + find(page, /(<div id="loading"[\s\S]*?<\/div>\s*<\/div>)/, 'the loading part') + src];
  },
  darkroom() {
    const url = 'https://darkroomcamera.app/', css = get(url + 'style.css'), page = get(url);
    const table = find(css, /(body::after\{[^}]*\})/, 'the table'), shade = find(css, /body::before\{[^}]*background:(linear-gradient\([^;]*\));/, 'the shade');
    const dim = css.match(/prefers-color-scheme:dark\)\{\s*body::before\{background:(linear-gradient\([^;}]*\))\}/)?.[1] ?? shade;
    const parts = [table, shade, ...css.match(/\.hero-print[^{]*\{[^}]*\}|@keyframes develop\{(?:[^{}]*\{[^}]*\})*\}|\.pre [^{]*\{[^}]*\}/g) ?? []];
    return [{way: 'print', url, color: find(table, /background:(#\w{6})/, 'the dark'), shade, dim, wood: new URL(find(table, /url\(([^)]+)\)/, 'the wood').replace(/^data:.*/, '/img/wood.jpg'), url).href, inside: inside(url)}, parts.join('') + get('https://raw.githubusercontent.com/Delectible/Darkroom/main/lib/features/studio/studio_snapshot.dart') + find(page, /(<figure class="hero-print"[\s\S]*?<\/figure>)/, 'the print')];
  },
  tonight() {
    const url = 'https://tonight.dingodigital.app/', page = get(url), logo = decodeURIComponent(find(page, /rel="icon" href="data:image\/svg\+xml,([^"]+)"/, 'the ticket'));
    const wait = find(page, /(<div id="[\w-]+"[^>]*>(?:(?!<\/body>)[\s\S]){0,400})<\/body>/, 'the waiting line');
    return [{way: 'ticket', url, color: find(page, /name="theme-color" content="(#\w{6})"/, 'the dark'), gold: find(logo, /fill='(#\w{6})'/, 'the gold'), shape: find(logo, / d='([^']+)'/, 'the shape'), inside: inside(url)}, logo + wait];
  },
  sisyphus() {
    // SISYPHUS=http://localhost:8124/ tries a version that isn't live yet.
    const url = 'https://sisyphus.dingodigital.app/', at = process.env.SISYPHUS ?? url, own = find(get(at), /<!-- FIRST-FRAME -->\s*([\s\S]*?)\s*<!-- \/FIRST-FRAME -->/, 'the first picture').replace(/<link[^>]*>\s*/g, '');
    // His page's first picture, drawn without a script: our way in ends on this very copy, with the pictures from his site.
    if (/<script|<iframe|\son\w+=|javascript:|https?:/i.test(own) || !['id="ff"', 'ff-sky', 'ff-land', 'ff-shadow', 'ff-stone', 'ff-figure', 'url(first/day-land-wide.webp)', '1200% 100%', 'width:calc(var(--u)*0.15534)'].every(k => own.includes(k))) throw new Error('the first picture is built differently now: look at `boulder` in public/go.js');
    fs.writeFileSync(path.join(import.meta.dirname, '../public/sisyphus-opening.html'), own.replaceAll('url(first/', `url(${at}first/`) + '\n');
    const [day, night] = [...own.matchAll(/html(?:,body)?\{background:linear-gradient\((#\w{6})/g)].map(m => m[1]);
    const art = ['day', 'night'].flatMap(t => ['land', 'stone', 'figure'].map(n => createHash('sha1').update(execFileSync('curl', ['-sfL', '-m', '20', `${at}first/${t}-${n}.webp`])).digest('hex')));
    return [{way: 'boulder', url, color: day, night, picture: '/sisyphus-opening.html', layers: at + 'first/', flutter: opens(at), inside: inside(at)}, own + art];
  },
  chess() {
    // CHESS=http://localhost:8123/ tries a version that isn't live yet.
    const url = 'https://chess.dingodigital.app/', at = process.env.CHESS ?? url, page = get(at), own = [...page.matchAll(/<!-- FIRST-FRAME -->\s*([\s\S]*?)\s*<!-- \/FIRST-FRAME -->/g)].map(m => m[1]).join('\n');
    if (/<script|<iframe|\son\w+=|javascript:|https?:/i.test(own) || !['id="ff"', 'ff-scene', 'ff-pawn', 'ff-king', 'ff-word', 'ff-land', 'ff-nav', '--a:', '--b:', '--e:'].every(k => own.includes(k))) throw new Error('the first picture is built differently now: look at `march` in public/go.js');
    fs.writeFileSync(path.join(import.meta.dirname, '../public/chess-opening.html'), own + '\n');
    const [day, night] = [...page.matchAll(/name="theme-color" content="(#\w{6})"/g)].map(m => m[1]);
    return [{way: 'march', url, color: day, night, picture: '/chess-opening.html', flutter: opens(at), inside: inside(at)}, own];
  },
};
// Projects from the starter with `front` in docs/projects.json: the common way in (`bloom`), read from their page. Their icon comes along.
for (const {front, sites} of JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../docs/projects.json'), 'utf8')).filter(p => p.front)) APPS[front.id] ??= () => {
  // LOCAL=http://localhost:8125/ tries one that isn't live yet.
  const url = `https://${sites[0]}/`, at = process.env.LOCAL ?? url, page = get(at), own = [...page.matchAll(/<!-- FIRST-FRAME[\s\S]*?-->\s*([\s\S]*?)\s*<!-- \/FIRST-FRAME -->/g)].map(m => m[1]).join('\n');
  if (/<script|<iframe|\son\w+=|javascript:|https?:/i.test(own) || !own.includes('id="ff"')) throw new Error('its first picture has a script or an outside address in it, or is gone');
  fs.writeFileSync(path.join(import.meta.dirname, `../public/${front.id}-opening.html`), own + '\n');
  fs.writeFileSync(path.join(import.meta.dirname, `../public/img/${front.id}.png`), execFileSync('curl', ['-sfL', '-m', '20', at + 'icon-192.png']));
  return [{way: 'bloom', url, color: find(page, /name="theme-color" content="(#\w{6})"/, 'its colour'), picture: `/${front.id}-opening.html`, flutter: /flutter_bootstrap/.test(page) && opens(at), inside: inside(at)}, own];
};
const out = {...old}; let news = 0;
for (const [id, read] of Object.entries(APPS)) {
  try {
    const [look, opening] = read(), mark = createHash('sha1').update(opening.replace(/\s+/g, ' ')).digest('hex').slice(0, 12), was = old[id];
    const changed = Object.keys(look).filter(k => look[k] !== was?.look[k]);
    if (changed.length) { news++; console.log(`${id}: ${changed.join(', ')} updated. Build, look, put it live.`); }
    if (was?.opening !== mark && !seen) { news++; console.log(`${id}: its opening changed. Film it (node tool/way.cjs ${id}), redraw the way if it no longer fits, then --seen.`); }
    out[id] = {look, opening: seen || !was ? mark : was.opening};
  } catch (e) { news++; console.log(`${id}: ${e.message.split('\n')[0]}. The way in may no longer fit.`); }
}
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
if (!news) console.log('Every way in still ends where its app begins.');
