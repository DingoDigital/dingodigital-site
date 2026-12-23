// The way into an app: its own opening starts here, and ends on the exact picture the app's page opens with.
// Which app gets which: `data-way` on its links, from tool/arrivals.json (tool/arrivals.mjs keeps that true).
(function () {
  const html = document.documentElement, body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = document.querySelector('meta[name=theme-color]');
  const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
  const add = (tag, css, to = html) => { const e = document.createElement(tag); e.style.cssText = 'position:fixed;inset:0;pointer-events:none;' + css; e.setAttribute('aria-hidden', 'true'); to.append(e); made.push(e); return e; };
  let made = [], undo = null, busy = false, loaded = true, giveUp;

  // Duel: yellow goop, simulated. Blobs swell at the top, stretch on a thinning neck, pinch off and spring back;
  // they splash into a pool that ripples and rises. The picture is one shape in two flat tones: what touches melts together.
  const GOO = `#version 300 es
precision highp float; uniform vec2 size; uniform float k, top, grow; uniform vec3 tone, shade; uniform int n; uniform vec4 a[64]; uniform vec2 b[64]; uniform float pool[49]; out vec4 o;
float melt(float p, float q, float r) { float h = max(r - abs(p - q), 0.) / r; return min(p, q) - h * h * r * .25; }
float goo(vec2 p) {
  float d = p.y - top, u = clamp(p.x / size.x, 0., 1.) * 48.; int i = int(min(u, 47.));
  d = melt(d, mix(pool[i], pool[i + 1], smoothstep(0., 1., u - float(i))) - p.y, 34.);
  for (int j = 0; j < n; j++) { // each piece: a line from one round end to the other
    vec4 c = a[j]; float r = max(c.w, b[j].x); if (abs(p.x - c.x) > r + b[j].y + 8.) continue;
    float t = clamp((p.y - c.y) / max(c.z - c.y, .01), 0., 1.);
    d = melt(d, length(p - vec2(c.x, mix(c.y, c.z, t))) - mix(c.w, b[j].x, t * t * (3. - 2. * t)), b[j].y);
  }
  return d - grow;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * k - gl_FragCoord.y) / k; float e = .75 / k, d = goo(p), c = smoothstep(e, -e, d);
  if (c <= 0.) { o = vec4(0); return; }
  o = vec4(mix(tone, shade, smoothstep(-e, e, goo(p + vec2(5., 6.)))) * c, c); // the lower right edge is the darker tone
}`;
  function goop({ color }, at) {
    const c = add('canvas', 'z-index:99;width:100%;height:100%'), W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.max(1, Math.sqrt(1.8e6 / (W * H))));
    c.width = W * k; c.height = H * k;
    const g = c.getContext('webgl2', { antialias: false }), pr = g.createProgram(); // no WebGL: it throws, and the link just opens
    for (const [kind, src] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, GOO]]) { const s = g.createShader(kind); g.shaderSource(s, src); g.compileShader(s); g.attachShader(pr, s); }
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr));
    g.useProgram(pr); g.viewport(0, 0, c.width, c.height);
    const at_ = (name) => g.getUniformLocation(pr, name), U = Object.fromEntries(['top', 'grow', 'n', 'a', 'b', 'pool'].map((x) => [x, at_(x)]));
    const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
    g.uniform2f(at_('size'), W, H); g.uniform1f(at_('k'), k); g.uniform3fv(at_('tone'), rgb); g.uniform3fv(at_('shade'), [rgb[0] * .95, rgb[1] * .8, rgb[2] * .45]);

    let seed = 7; const rnd = (lo, hi) => { seed = (seed * 16807) % 2147483647; return lo + (hi - lo) * seed / 2147483647; };
    const u = H / 844, G = 2500 * u, big = Math.min(1.35, Math.max(.8, Math.sqrt(W / 390))), many = Math.max(4, Math.min(14, Math.round(W / 88 / big)));
    // A drip: `L` how far it hangs, `b` its blob, `w` its root. The one over your finger goes first.
    const drips = Array.from({ length: many }, (_, i) => { const x = (i + .5 + rnd(-.24, .24)) * W / many, lead = Math.abs(x - at.x) < W / many / 2, w = (lead ? 22 : rnd(13, 20)) * big; return { x, w, b: w * .8, L: 0, v: lead ? 160 * u : 60 * u, wait: lead ? 0 : rnd(0, .4), snap: (lead ? 330 : rnd(120, 420)) * u, down: false }; });
    const drops = [], N = 49, wave = new Float32Array(N), speed = new Float32Array(N), pool = new Float32Array(N), A = new Float32Array(256), B = new Float32Array(128);
    let t = 0, sheet = -8, level = -14, rain = 0, flood = 0, from = null, left = 0, late = 0, fine = 1;
    const hit = (x, push) => { const m = x / W * (N - 1); for (let i = 0; i < N; i++) speed[i] += push * Math.exp(-(((i - m) * W / N / (22 * big)) ** 2)); };
    const surface = (x) => H - level - wave[Math.max(0, Math.min(N - 1, Math.round(x / W * (N - 1))))];

    function step(dt) {
      t += dt;
      // It pours until the app is loaded (1.7 s at most), then everything comes down.
      if (!from && t > .95 && (loaded || t > 1.7)) from = [sheet, level];
      if (from) { flood = Math.min(1, flood + dt / .7); sheet = from[0] + H * .62 * flood ** 2.4; level = from[1] + H * .52 * flood ** 1.8; }
      else {
        sheet += (34 * big - sheet) * 2.2 * dt; if (level > -14) level += 26 * u * dt;
        rain -= dt; if (rain < 0 && drops.length < 20) { rain = rnd(.09, .24) * 390 / Math.max(W, 390) * 1.3; drops.push({ x: rnd(.03, .97) * W, y: -40, vx: 0, v: rnd(250, 600) * u, r: rnd(9, 16) * big, tail: 20 }); }
      }
      for (const d of drips) {
        if (t < d.wait) continue;
        d.b = Math.min(d.w * 1.4, d.b + d.w * 1.7 * dt);
        const full = d.b / d.w / 1.4;
        d.v += (G * .62 * full ** 3 - d.v * 2.6) * dt; d.L = Math.max(0, d.L + d.v * dt);
        const tip = sheet + d.L;
        if (d.down) d.w += (30 + flood * 160) * big * dt;
        else if (tip > surface(d.x)) { d.down = true; hit(d.x, 420 * u); level = Math.max(level, 0); }
        else if (d.L > d.snap && !from) { // the neck gives: the blob falls, the rest springs back
          drops.push({ x: d.x, y: tip, vx: 0, v: d.v, r: d.b * .92, tail: d.b * 2.6 });
          d.L *= .62; d.v = -520 * u; d.b = d.w * .55; d.snap *= rnd(1.2, 1.7);
        }
      }
      for (let i = drops.length; i--;) {
        const d = drops[i]; d.v += G * dt; d.y += d.v * dt; d.x += d.vx * dt;
        d.tail += (Math.max(0, Math.min(d.r * 3.2, d.v / 1500 / u * d.r * 2.6)) - d.tail) * 9 * dt; // longer the faster it falls, round when it hangs
        if (d.v > 0 && d.y > surface(d.x) + d.r * .4) {
          drops.splice(i, 1); hit(d.x, d.r * -26 * u); level = Math.max(level, 0) + d.r * d.r * 26 / W * u;
          if (d.r > 11 * big && !d.vx && !from) for (const s of [-1, 1]) drops.push({ x: d.x + s * d.r, y: surface(d.x) - 4, vx: s * rnd(60, 150), v: rnd(-620, -380) * u, r: d.r * rnd(.34, .48), tail: 0 });
        }
      }
      for (let i = 0; i < N; i++) speed[i] += ((wave[Math.max(0, i - 1)] + wave[Math.min(N - 1, i + 1)] - 2 * wave[i]) * 900 - wave[i] * 60 - speed[i] * 3.4) * dt;
      for (let i = 0; i < N; i++) wave[i] += speed[i] * dt;
    }
    function draw() {
      let n = 0; const piece = (x, y0, y1, r0, r1, soft) => { if (n < 64) { A.set([x, y0, y1, r0], n * 4); B.set([r1, soft], n++ * 2); } };
      for (const d of drips) {
        const tip = sheet + d.L, neck = d.down ? d.w * .62 : d.w * .8 / Math.sqrt(1 + d.L / (130 * u));
        piece(d.x, sheet - 40, tip, neck * 1.25, neck, 46 * big); // the root flares into the sheet
        if (!d.down) piece(d.x, tip - d.b * 1.7, tip, neck, d.b, 14);
      }
      for (const d of drops) piece(d.x, d.y - d.tail, d.y, d.r * (1 - .8 * clamp(d.tail / d.r)), d.r, 14);
      for (let i = 0; i < N; i++) pool[i] = H - level - (level > -14 ? wave[i] : 0);
      g.uniform1f(U.top, sheet); g.uniform1f(U.grow, 60 * Math.max(0, flood - .75) * 4 * Math.max(0, flood - .75)); g.uniform1i(U.n, n); g.uniform4fv(U.a, A); g.uniform2fv(U.b, B); g.uniform1fv(U.pool, pool);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    return frames((dt) => {
      // Too much for this phone: a coarser picture rather than a jerky one.
      if (dt > .028 && ++late > 3 && fine > .5) { late = 0; fine *= .7; c.width = W * k * fine; c.height = H * k * fine; g.viewport(0, 0, c.width, c.height); g.uniform1f(at_('k'), k * fine); }
      left += Math.min(dt, .1); for (; left > 0; left -= 1 / 240) step(1 / 240); // small steps: the same goop at any frame rate
      if (flood < 1) { draw(); return false; }
      c.style.background = color; return true;
    });
  }

  // Darkroom: its own Studio snapshot (Darkroom, lib/features/studio/studio_snapshot.dart, same moments and numbers): a flash,
  // and this screen, just as it was, is a print held up over the wooden table; it drops, lands, settles. Then only the table is left: the one on Darkroom's page.
  function print({ color, shade, dim, wood }) {
    const W = html.clientWidth, H = innerHeight, y = scrollY, old = [html.style.cssText, body.style.cssText], sky = getComputedStyle(body).backgroundColor;
    undo = () => { [html.style.cssText, body.style.cssText] = old; scrollTo({ top: y, behavior: 'instant' }); };
    // The table lies exactly as on Darkroom's page (its style.css).
    const lay = 'inset:0 auto auto 0;width:100vw;height:100vh;height:100lvh;';
    add('div', `${lay}z-index:-2;background:${color} url(${wood}) center top/cover`);
    add('div', `${lay}z-index:-1;background:${matchMedia('(prefers-color-scheme: dark)').matches ? dim : shade}`);
    const white = add('div', 'z-index:99;background:#fff;opacity:0');
    const side = Math.min(W, H) * .055, foot = side * 2.4, tall = H + side + foot; // the print: this screen, with paper round it
    const held = Math.min(W * .78 / (W + side * 2), H * .6 / tall);
    const span = (t, from, to) => clamp((t - from) / (to - from)), snap = 112, long = 2200, HELD = .26, LAND = .58, SETTLED = .76, leave = 420;
    let up = false;
    return play(snap + long * SETTLED + leave, (part) => {
      const ms = part * (snap + long * SETTLED + leave), t = (ms - snap) / long;
      if (t < 0) { white.style.opacity = ms / snap; return; }
      if (!up) { // under the white: the page stops being a page, scrolled where it was
        up = true; html.style.background = color;
        body.style.cssText = `position:fixed;top:0;left:0;width:${W}px;height:${H}px;margin:0;overflow:hidden;background:${sky};will-change:transform,opacity`;
        body.scrollTop = y;
      }
      white.style.opacity = (1 - span(t, 0, .14)) ** 1.7;
      const drop = span(t, HELD, LAND) ** 3, lift = 1 - drop, settle = span(t, LAND, SETTLED), s = Math.sin;
      const size = held * (1 - .36 * drop + s(settle * Math.PI) * (1 - settle) * .035), turn = -.07 * drop + .025 * s(settle * Math.PI * 1.5) * (1 - settle);
      const px = (v) => v / size + 'px'; // the shadow's sizes are the screen's, not the shrunken page's
      body.style.transform = `translate(0, ${H * .06 * drop}px) rotate(${turn}rad) scale(${size}) translate(0, ${(side - foot) / 2}px)`;
      body.style.boxShadow = `0 0 0 ${side}px #F3EEE6, 0 ${foot - side}px 0 ${side}px #F3EEE6, ${px(2 + 10 * lift)} ${foot - side + (4 + 36 * lift) / size}px ${px(6 + 34 * lift)} ${side}px rgba(0, 0, 0, ${.35 + .2 * drop})`;
      body.style.opacity = 1 - ease(span(ms, snap + long * SETTLED, snap + long * SETTLED + leave));
    });
  }
  const WAYS = { goop, print };

  // Installed as an app, Chrome shows its bar as soon as you leave this address. So there the other app opens inside this window.
  // Only for apps whose site allows it (`inside`: its frame-ancestors header names us). Back closes it again.
  const installed = () => ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
  // The strips behind the phone's status and gesture bars show our page: they take the app's colour, and the app may
  // tell a new one as it goes: parent.postMessage({ type: 'page-colour', colour: '#rrggbb' }, 'https://dingodigital.app').
  function strips(colour) { theme.content = html.style.backgroundColor = body.style.backgroundColor = colour; }
  function inside(a, colour) {
    const name = document.title, f = document.createElement('iframe'), cover = made.slice();
    f.allow = 'autoplay; fullscreen; screen-wake-lock; clipboard-read; clipboard-write; web-share; gamepad';
    f.title = a.closest('li').querySelector('h2').textContent; f.src = a.href;
    f.style.cssText = 'position:fixed;left:0;top:env(safe-area-inset-top);width:100%;height:calc(100% - env(safe-area-inset-top));border:0;z-index:98;opacity:0';
    history.pushState({ app: a.href }, ''); document.title = f.title;
    const back = add('div', `z-index:97;visibility:hidden;background:${colour}`), paint = (c) => { strips(c); back.style.background = c; };
    const heard = (e) => { if (e.source === f.contentWindow && e.origin === new URL(a.href).origin && e.data?.type === 'page-colour' && /^#[0-9a-f]{6}$/i.test(e.data.colour)) paint(e.data.colour); };
    addEventListener('message', heard); paint(colour);
    const shut = undo; undo = () => { removeEventListener('message', heard); document.title = name; body.inert = false; shut?.(); };
    made.push(f); body.inert = true; html.append(f);
    // The last picture of the way in stays until the app's page is there: they're the same picture. Then its plain colour lies behind.
    const show = () => { f.style.opacity = 1; f.focus(); back.style.visibility = ''; cover.forEach((e) => { if (e.style.zIndex > 0) e.style.zIndex = 96; }); };
    f.onload = show; giveUp = setTimeout(show, 8000);
  }
  addEventListener('popstate', (e) => { if (busy && !e.state?.app) reset(); });

  // `draw` gets the seconds since the last frame, until it says it's done.
  function frames(draw) {
    return new Promise((done) => { let last; const frame = (now) => { if (!busy) return; const over = draw((now - (last ?? now)) / 1000); last = now; if (over) done(); else requestAnimationFrame(frame); }; requestAnimationFrame(frame); });
  }
  const play = (ms, draw) => { let t = 0; return frames((dt) => { t = Math.min(1, t + dt * 1000 / ms); draw(t); return t === 1; }); };
  function reset() {
    clearTimeout(giveUp); busy = false; made.forEach((e) => e.remove()); made = [];
    if (undo) undo(); undo = null; html.style.backgroundColor = body.style.backgroundColor = ''; html.classList.remove('going');
    if (theme.dataset.was) { theme.content = theme.dataset.was; delete theme.dataset.was; }
  }
  addEventListener('pageshow', (e) => { if (e.persisted) reset(); }); // back again: the page as it was
  addEventListener('keydown', (e) => { if (busy && !history.state?.app && e.key === 'Escape') { window.stop(); reset(); } });

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-way]');
    if (busy && e.target.closest?.('a')) { e.preventDefault(); return; }
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm.matches) return;
    const look = { ...JSON.parse(a.dataset.way), ...fresh[a.href] }, way = WAYS[look.way];
    if (!way) return;
    e.preventDefault(); busy = true; html.classList.add('going');
    const b = a.getBoundingClientRect(), go = () => { if (look.inside && installed()) return inside(a, look.color); giveUp = setTimeout(reset, 12000); location.assign(a.href); };
    theme.dataset.was = theme.content; theme.content = look.color;
    if (look.inside && installed()) html.style.backgroundColor = look.color;
    // What the app starts with, fetched under the animation. Opening the page would throw away a half-finished download, so it waits for them (3.5 s at most).
    const files = (document.createElement('link').relList.supports('prefetch') && look.load || []).map(([href, plain]) => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'prefetch'; if (plain) l.crossOrigin = 'anonymous'; l.onload = l.onerror = ok; l.href = href; document.head.append(l); }));
    loaded = !files.length;
    const ready = Promise.race([Promise.all(files), new Promise((ok) => setTimeout(ok, 3500))]).then(() => { loaded = true; });
    try { way(look, { x: e.clientX || b.left + b.width / 2, y: e.clientY || b.top + b.height / 2 }).then(() => ready).then(() => busy && go()); } catch { reset(); location.assign(a.href); }
  });

  // The app's own colour, asked from the app itself, so a new yellow there is a new goop here the same minute.
  // And what it needs to start (Flutter's own list): it loads while the goop falls. Chrome only: others don't load ahead.
  const fresh = {};
  document.querySelectorAll('.go[data-way]').forEach((a) => {
    const { live, wood } = JSON.parse(a.dataset.way);
    const soon = () => {
      if (live) fetch(live).then((r) => r.json()).then((m) => { if (/^#[0-9a-f]{6}$/i.test(m.background_color)) fresh[a.href] = { ...fresh[a.href], color: m.background_color }; }).catch(() => {});
      if (live && navigator.userAgentData) fetch(new URL('flutter_bootstrap.js', a.href)).then((r) => r.text()).then((t) => {
        const engine = t.match(/"engineRevision":"(\w+)"/), main = t.match(/"mainWasmPath":"([\w.-]+)","jsSupportRuntimePath":"([\w.-]+)"/);
        if (engine && main) fresh[a.href] = { ...fresh[a.href], load: [[new URL(main[1], a.href)], [new URL(main[2], a.href)], [`https://www.gstatic.com/flutter-canvaskit/${engine[1]}/skwasm.wasm`, true]] };
      }).catch(() => {});
      if (wood) new Image().src = wood;
    };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); soon(); } }).observe(a); else soon();
  });
})();
