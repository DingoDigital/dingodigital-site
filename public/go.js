// The way into an app: its own opening starts here, and ends on the exact picture the app's page opens with.
// Which app gets which: `data-way` on its links, from tool/arrivals.json (tool/arrivals.mjs keeps that true).
(function () {
  const html = document.documentElement, body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = document.querySelector('meta[name=theme-color]');
  const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
  const add = (tag, css, to = html) => { const e = document.createElement(tag); e.style.cssText = 'position:fixed;inset:0;pointer-events:none;' + css; e.setAttribute('aria-hidden', 'true'); to.append(e); made.push(e); return e; };
  // A drawing over the whole screen, sharp but never more than the phone can fill.
  function flat() { const c = add('canvas', 'z-index:99;width:100%;height:100%'), W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d'); c.width = W * k; c.height = H * k; g.scale(k, k); return [g, W, H]; }
  const shadeOf = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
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
  // Tonight: the button becomes its cinema ticket, the lights go down, and the ticket is torn. What's left is Tonight's dark.
  function ticket({ color, gold, shape }, at, a) {
    const [g, W, H] = flat(), b = a.getBoundingClientRect(), path = new Path2D(shape), wide = Math.min(W * .84, H * .95, 560) / 36, TEAR = 29, own = new Path2D(), stub = new Path2D();
    // The tear: a ragged line down the ticket's right side, the same on both halves.
    const rag = Array.from({ length: 17 }, (_, i) => [TEAR + (i % 2 ? .38 : -.38) + Math.sin(i * 2.7) * .22, 1 + i * 26 / 16]);
    own.moveTo(-9, -9); stub.moveTo(60, -9); for (const [x, y] of [[rag[0][0], -9], ...rag, [rag[16][0], 40]]) { own.lineTo(x, y); stub.lineTo(x, y); } own.lineTo(-9, 40); stub.lineTo(60, 40);
    const from = { x: b.left + b.width / 2, y: b.top + b.height / 2, s: b.width / 36 }, deep = shadeOf(gold, .74), pull = 980, off = 1120, G = 3400;
    let ms = 0, x = 0, v = 0;
    const half = (clip, turn, dx, dy, hx, hy) => {
      g.save(); g.translate(dx, dy); g.translate(hx, hy); g.rotate(turn); g.translate(-hx, -hy);
      g.clip(clip);
      g.save(); g.translate(0, .9); g.fillStyle = deep; g.fill(path, 'evenodd'); g.restore();
      g.fillStyle = gold; g.fill(path, 'evenodd');
      g.fillStyle = color; for (let y = 3.4; y < 25; y += 2.05) g.fillRect(TEAR - .16, y, .32, 1.05); // the line to tear along
      g.restore();
    };
    return frames((dt) => {
      dt = Math.min(dt, .05); ms += dt * 1000;
      for (let left = dt; left > 0; left -= 1 / 240) { v += ((1 - x) * 150 - v * 15) / 240; x += v / 240; } // a springy way up from the button
      g.clearRect(0, 0, W, H);
      g.globalAlpha = ease(clamp(ms / 430)); g.fillStyle = color; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const light = ease(clamp((ms - 150) / 400)) * (1 - ease(clamp((ms - 1250) / 350))), glow = g.createRadialGradient(W / 2, H * .44, 0, W / 2, H * .44, Math.max(W, H) * .6);
      glow.addColorStop(0, gold); glow.addColorStop(1, gold + '00'); g.globalAlpha = .16 * light; g.fillStyle = glow; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const s = from.s + (wide - from.s) * x, flip = Math.cos(2 * Math.PI * ease(clamp(ms / 620))), t = Math.max(0, ms - pull) / (off - pull), fall = Math.max(0, ms - off) / 1000, late = Math.max(0, fall - .09);
      g.save(); g.translate(from.x + (W / 2 - from.x) * x, from.y + (H * .44 - from.y) * x); g.rotate(-.13 * x); g.scale(s * (Math.abs(flip) < .04 ? .04 : flip), s); g.translate(-20, -14);
      const bent = .2 * Math.min(1, t) ** 2, u = (px) => px / s; // the stub bends away from the top, then lets go
      half(own, -.05 * Math.min(1, t) - 1.1 * late, u(-190 * late), u(-230 * late + G * .5 * late * late), 14, 14);
      half(stub, bent + 3.4 * fall, u(330 * fall), u(-330 * fall + G * .5 * fall * fall), TEAR, 27);
      g.restore();
      if (ms < 1850) return false;
      g.fillStyle = color; g.fillRect(0, 0, W, H); return true;
    });
  }

  // Sisyphus: the boulder rolls right over this page, and his mountain is behind it. It teeters on the summit, goes back down,
  // hopping from ledge to ledge, and he catches it. The painting is his page's own first picture (public/sisyphus-opening.html,
  // copied by tool/arrivals.mjs), so the end is exactly where his page starts, whatever it looks like by then.
  // His stone itself, lit as in the app (shaders/stone.frag there); its surface comes ready-made (tool/stone.cjs).
  const STONE = `#version 300 es
precision highp float; uniform vec2 size, c; uniform float R, k, spin, show, lod; uniform vec3 sun, air, earth; uniform sampler2D tone, slope; out vec4 o;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
const float CR = .82534, SR = .56464;
vec3 turn(vec3 n) { float a = cos(spin), b = sin(spin); n = vec3(a * n.x + b * n.y, a * n.y - b * n.x, n.z); return vec3(n.x, CR * n.y + SR * n.z, CR * n.z - SR * n.y); }
vec3 back(vec3 n) { float a = cos(spin), b = sin(spin); n = vec3(n.x, CR * n.y - SR * n.z, SR * n.y + CR * n.z); return vec3(a * n.x - b * n.y, b * n.x + a * n.y, n.z); }
vec2 uv(vec3 d) { float l = atan(d.y, d.z); if (l < 0.) l += 6.2831853; return vec2((l / 6.2831853 + .01) / 1.02, asin(clamp(d.x, -1., 1.)) / 3.1415927 + .5); }
void main() {
  vec2 q = (vec2(gl_FragCoord.x, size.y * k - gl_FragCoord.y) / k - c) / R; float r = length(q); if (r > 1.03) discard;
  float edge = .915 + textureLod(tone, uv(turn(vec3(q / max(r, .001), 0))), lod).b * .115, px = 1.1 / R / k, alpha = (1. - smoothstep(edge - px, edge + px, r)) * show;
  if (alpha <= 0.) discard;
  vec2 s = q / edge; vec3 N = vec3(s, sqrt(max(0., 1. - dot(s, s)))), d = turn(N), L = normalize(vec3(-.62, -.42, .5));
  vec3 m = textureLod(tone, uv(d), lod).rgb, g = textureLod(slope, uv(d), lod).rgb;
  float l = atan(d.y, d.z), cl = sqrt(max(.0001, 1. - d.x * d.x)), fine = clamp((R - 24.) / 90., 0., 1.);
  vec3 along = vec3(0, d.z, -d.y) / cl, up = vec3(cl, -d.x * d.y / cl, -d.x * d.z / cl);
  vec2 a = vec2(l, d.x) * 60., b = vec2(l, d.x) * 23.; float grain = n2(b + 40.);
  vec3 grad = along * (g.r - .5) + up * (g.g - .5) + (along * (n2(a) + n2(b) - 1.) + up * (n2(a + 90.) + n2(b + 90.) - 1.)) * .075 * fine;
  vec3 n = back(normalize(d - grad * 3.68 * smoothstep(.02, .5, N.z) * mix(.55, 1., fine)));
  float t = clamp(m.r + (n2(a + 50.) - .5) * .16 * fine, 0., 1.);
  vec3 base = vec3(.549, .525, .482), col = mix(mix(vec3(.263, .247, .227), base, smoothstep(.02, .45, t)), vec3(.741, .714, .659), smoothstep(.5, 1., t));
  col = mix(col, mix(vec3(.47, .5, .3), vec3(.72, .68, .42), grain), m.g * .42); col *= col;
  float low = smoothstep(-.35, 1., s.y), ao = mix(.45, 1., smoothstep(.12, .6, m.b)) * (1. - .62 * low * low), nl = dot(N, L), shape = smoothstep(-.12, .35, nl), rim = pow(1. - N.z, 4.);
  vec3 light = sun * max(0., dot(n, L)) * shape + sun * vec3(1, .45, .25) * .1 * exp(-nl * nl * 16.) + air * (.55 - .45 * n.y) * ao + earth * max(0., .25 + .75 * n.y) * (1. - .7 * low) * ao;
  vec3 x = col * light + sun * shape * pow(max(0., dot(n, normalize(L + vec3(0, 0, 1)))), 26.) * .05 + (air * .85 + sun * .25 * smoothstep(-.3, .9, nl)) * rim * (1. - low) * .55;
  x = sqrt(max(x / (1. + max(max(x.r, x.g), x.b) * .22), 0.)); o = vec4(min(x, 1.) * alpha, alpha);
}`;
  const LIGHT = [{ sun: [1.775, 1.05, .575], air: [.4, .37, .5], earth: [.37, .168, .069] }, { sun: [.575, .69, .975], air: [.13, .17, .32], earth: [.05, .06, .1] }]; // home, by day and night: lib/scene/sky.dart there
  const skin = () => skin.got ??= Promise.all(['tone', 'slope'].map((n) => { const i = new Image(); i.src = `/img/stone-${n}.webp`; return i.decode().then(() => i); })).catch(() => null);
  function realStone(maps, night) {
    const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.max(1, Math.sqrt(1.8e6 / (W * H)))), c = document.createElement('canvas'); c.width = W * k; c.height = H * k;
    const g = maps && c.getContext('webgl2', { antialias: false }); if (!g) return null;
    const pr = g.createProgram(); for (const [kind, src] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, STONE]]) { const s = g.createShader(kind); g.shaderSource(s, src); g.compileShader(s); g.attachShader(pr, s); }
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(pr)); return null; }
    g.useProgram(pr); g.viewport(0, 0, c.width, c.height); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.enable(g.SCISSOR_TEST);
    const u = (n) => g.getUniformLocation(pr, n), [uc, ur, us, uo, ul] = ['c', 'R', 'spin', 'show', 'lod'].map(u);
    maps.forEach((m, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.uniform1i(u(i ? 'slope' : 'tone'), i); });
    g.uniform2f(u('size'), W, H); g.uniform1f(u('k'), k); for (const [n, v] of Object.entries(LIGHT[+night])) g.uniform3fv(u(n), v);
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    return { c, draw(stones) {
      g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.SCISSOR_TEST);
      for (const [x, y, r, spin, show = 1] of stones) { const e = r * 1.04; if (show <= 0 || x + e < 0 || x - e > W) continue; g.scissor((x - e) * k, (H - y - e) * k, 2 * e * k, 2 * e * k); g.uniform2f(uc, x, y); g.uniform1f(ur, r / .97); g.uniform1f(us, spin + Math.PI / 2); g.uniform1f(uo, show); g.uniform1f(ul, Math.max(0, Math.log2(512 / (Math.PI * r * k)))); g.drawArrays(g.TRIANGLES, 0, 3); }
    } };
  }
  const pictures = {}, picture = (src) => pictures[src] ??= fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status)));
  async function boulder({ color, picture: src }) {
    const [own, maps] = await Promise.all([picture(src), Promise.race([skin(), new Promise((ok) => setTimeout(ok, 700))])]), host = add('div', 'z-index:99;clip-path:inset(0 100% 0 0)'), root = host.attachShadow({ mode: 'open' }), W = innerWidth;
    root.innerHTML = `<div class="back" style="position:absolute;inset:0;background:${color}"></div><div class="sky" style="position:absolute;inset:0;top:${installed() ? 'env(safe-area-inset-top)' : 0}">${own}</div>`;
    const sky = root.querySelector('.sky'), ff = root.querySelector('#ff'), H = sky.clientHeight;
    root.querySelector('style').textContent = root.querySelector('style').textContent.replace(/([\d.]+)d?vh\b/g, (_, n) => n * H / 100 + 'px').replaceAll(':root', ':host').replace(/html(,body)?(?=\{)/g, '.sky') + '#ff{position:absolute!important;z-index:0!important}'; // inside the space below the camera hole
    const man = root.querySelector('.ff-figure'), body = man.querySelector('.ff-fig'), rim = man.querySelector('clipPath circle'), at = ['cx', 'cy', 'r'].map((k) => +rim.getAttribute(k));
    // The stone gets its own layer. Its marks turn, the light on it stays: circles are the light, the rest the marks.
    const stone = man.cloneNode(true); stone.querySelector('.ff-fig').remove();
    const cut = (s) => { const g = s.querySelector('g[clip-path]'), marks = document.createElementNS('http://www.w3.org/2000/svg', 'g'); marks.append(...[...g.children].filter((e) => e.tagName !== 'circle')); g.append(marks); return (deg) => marks.setAttribute('transform', `rotate(${deg} ${at[0]} ${at[1]})`); };
    const turn = cut(stone); ff.append(stone); [...man.children].forEach((e) => { if (e !== body && e.tagName !== 'defs') e.remove(); });
    // The same stone, as tall as the screen and then some.
    const R = innerHeight * .57, unit = R / at[2], big = stone.cloneNode(true); big.removeAttribute('class');
    big.setAttribute('viewBox', `${at[0] - at[2] - 1} ${at[1] - at[2] - 1} ${2 * at[2] + 2} ${2 * at[2] + 2}`); const giant = add('div', 'z-index:100;overflow:hidden').attachShadow({ mode: 'open' });
    const side = (2 * at[2] + 2) * unit; big.style.cssText = `position:absolute;left:${-side / 2}px;top:${innerHeight / 2 - side / 2}px;width:${side}px;height:${side}px;will-change:transform;filter:${getComputedStyle(man).filter}`;
    const g = big.querySelector('g[clip-path]'), bigMarks = g.lastElementChild; giant.append(big);
    // With a graphics chip: the real thing, both of them. The drawn small one lies under it, and is what's left at the end.
    const real = realStone(maps, matchMedia('(prefers-color-scheme: dark)').matches); if (real) { giant.append(real.c); big.style.visibility = 'hidden'; }
    big.querySelectorAll('[stroke-width]').forEach((e) => e.setAttribute('stroke-width', .55)); // thin lines at this size

    // The mountain's edge, from the painting; the stone's centre rides one radius above it, touching with whichever side is highest.
    const land = root.querySelector('.ff-land'), w = land.clientWidth, box = [man.getBoundingClientRect(), ff.getBoundingClientRect()], k = box[0].width / 100, r = at[2] * k;
    const restX = box[0].left - box[1].left + at[0] * k, restY = box[0].top - box[1].top + at[1] * k, edge = [...land.querySelectorAll('polygon')].find((e) => /rock|fig/.test(e.getAttribute('fill') || e.getAttribute('class'))).getAttribute('points').trim().split(/\s+/).map((p) => p.split(',').map((v, i) => v / 1000 * (i ? H : w)));
    const height = (x) => { if (x <= edge[0][0]) return edge[0][1]; for (let i = 1; i < edge.length; i++) if (x <= edge[i][0]) { const [a, b] = [edge[i - 1], edge[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } return H; };
    const ride = (x) => { let y = Infinity; for (let i = -10; i <= 10; i++) { const d = r * i / 10; y = Math.min(y, height(x + d) - Math.sqrt(r * r - d * d)); } return y; };
    const top = edge.reduce((a, b) => (b[1] < a[1] ? b : a)), DOWN = 1250, ROLL = 900, START = 760, G = H * 3.4;
    const chip = (x, y, n) => { for (let i = 0; i < n; i++) { const c = document.createElement('div'), s = r * (.2 + Math.random() * .22), dx = r * (Math.random() * 3 - 1), up = r * (.5 + Math.random() * 1.4); c.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:#BDB6A8;clip-path:polygon(50% 0,100% 70%,15% 100%)`; ff.append(c); c.animate([{ transform: 'none' }, { transform: `translate(${dx}px,${-up}px) rotate(160deg)`, easing: 'ease-in' }, { transform: `translate(${dx * 1.6}px,${up * .4}px) rotate(330deg)`, opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => c.remove(); } };
    let ms = 0, y = ride(top[0]), vy = 0, air = 0, left = 0;
    const speed = 1.7 * (top[0] - restX) / DOWN * 1000; // how fast it is when he catches it
    return frames((dt) => {
      ms += Math.min(dt, .05) * 1000;
      const p = clamp(ms / ROLL), gx = -R * 1.05 + (W + R * 2.1) * (p * .72 + p * p * .28);
      big.style.transform = `translate(${gx}px,${-Math.abs(Math.sin(gx / R * 4.2)) * H * .012}px)`; bigMarks.setAttribute('transform', `rotate(${gx / R * 57.3} ${at[0]} ${at[1]})`);
      host.style.clipPath = p < 1 ? `inset(0 ${Math.max(0, W - gx)}px 0 0)` : 'none'; if (p === 1) big.style.display = 'none';
      const t = Math.max(0, ms - START), s = clamp(t / DOWN), late = Math.max(0, t - DOWN) / 1000;
      const push = late ? -speed / 9 * .3 * Math.exp(-7 * late) * Math.sin(9 * late) : 0; // he slides back a step, and leans in again
      const x = s < 1 ? top[0] + (restX - top[0]) * s ** 1.7 : restX + push, floor = s < 1 ? ride(x) : restY, step = Math.min(dt, .05);
      vy += G * step; const next = y + vy * step; // off a ledge it flies until the mountain is there again
      if (next >= floor || s === 1 && late > .12) { const hit = vy - (floor - y) / (step || 1); if (air > .07 && left > 0) chip(x, floor + r, 4); if (s < 1 && hit > H * .5 && air > .07) { vy = -hit * .22; } else vy = Math.max(0, (floor - y) / (step || 1)); y = floor; air = 0; } else { y = next; air += step; }
      if (s === 1 && left !== 2) { left = 2; chip(restX - r * .8, restY + r * .7, 5); } else if (s > 0 && !left) left = 1;
      stone.style.transform = `translate(${x - restX}px,${y - restY}px)`; body.style.transform = `translateX(${push / k}px)`; turn((x - restX) / r * 57.3);
      if (real) real.draw([[box[1].left + x, box[1].top + y, r, (x - restX) / r, (p === 1 || box[1].left + x < gx) && 1 - ease(clamp((late - .3) / .3))], ...(p < 1 ? [[gx, innerHeight / 2 - Math.abs(Math.sin(gx / R * 4.2)) * H * .012, R, gx / R]] : [])]);
      if (late < .62) return false;
      stone.style.transform = body.style.transform = ''; turn(0); return true;
    });
  }

  const WAYS = { goop, print, ticket, boulder };

  // Installed as an app, Chrome shows its bar as soon as you leave this address. So there the other app opens inside this window.
  // Only for apps whose site allows it (`inside`: its frame-ancestors header names us). Back closes it again.
  const installed = () => ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
  // The strips behind the phone's status and gesture bars show our page: they take the app's colour, and the app may
  // tell a new one as it goes: parent.postMessage({ type: 'page-colour', colour: '#rrggbb' }, 'https://dingodigital.app').
  function strips(colour) { theme.content = html.style.backgroundColor = body.style.backgroundColor = colour; }
  function inside(a, colour) {
    const name = document.title, f = document.createElement('iframe'), cover = made.slice();
    f.allow = 'autoplay; fullscreen; screen-wake-lock; clipboard-read; clipboard-write; web-share; gamepad; encrypted-media; picture-in-picture';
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
    if (look.night && matchMedia('(prefers-color-scheme: dark)').matches) look.color = look.night;
    if (!way) return;
    e.preventDefault(); busy = true; html.classList.add('going');
    const b = a.getBoundingClientRect(), go = () => { if (look.inside && installed()) return inside(a, look.color); giveUp = setTimeout(reset, 12000); location.assign(a.href); };
    theme.dataset.was = theme.content; theme.content = look.color;
    if (look.inside && installed()) html.style.backgroundColor = look.color;
    // What the app starts with, fetched under the animation. Opening the page would throw away a half-finished download, so it waits for them (3.5 s at most).
    const files = (document.createElement('link').relList.supports('prefetch') && look.load || []).map(([href, plain]) => new Promise((ok) => { const l = document.createElement('link'); l.rel = 'prefetch'; if (plain) l.crossOrigin = 'anonymous'; l.onload = l.onerror = ok; l.href = href; document.head.append(l); }));
    loaded = !files.length;
    const ready = Promise.race([Promise.all(files), new Promise((ok) => setTimeout(ok, 3500))]).then(() => { loaded = true; });
    try { way(look, { x: e.clientX || b.left + b.width / 2, y: e.clientY || b.top + b.height / 2 }, a).then(() => ready).then(() => busy && go()).catch(() => { if (busy) { reset(); location.assign(a.href); } }); } catch { reset(); location.assign(a.href); }
  });

  // The app's own colour, asked from the app itself, so a new yellow there is a new goop here the same minute.
  // And what it needs to start (Flutter's own list): it loads while the goop falls. Chrome only: others don't load ahead.
  const fresh = {};
  document.querySelectorAll('.go[data-way]').forEach((a) => {
    const { live, wood, picture: src, flutter } = JSON.parse(a.dataset.way);
    const soon = () => {
      if (live) fetch(live).then((r) => r.json()).then((m) => { if (/^#[0-9a-f]{6}$/i.test(m.background_color)) fresh[a.href] = { ...fresh[a.href], color: m.background_color }; }).catch(() => {});
      if (flutter && navigator.userAgentData) fetch(new URL('flutter_bootstrap.js', a.href)).then((r) => r.text()).then((t) => {
        const engine = t.match(/"engineRevision":"(\w+)"/), main = t.match(/"mainWasmPath":"([\w.-]+)","jsSupportRuntimePath":"([\w.-]+)"/);
        if (engine && main) fresh[a.href] = { ...fresh[a.href], load: [[new URL(main[1], a.href)], [new URL(main[2], a.href)], [`https://www.gstatic.com/flutter-canvaskit/${engine[1]}/skwasm.wasm`, true]] };
      }).catch(() => {});
      if (wood) new Image().src = wood;
      if (src) { skin(); picture(src).catch(() => { delete pictures[src]; }); }
    };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); soon(); } }).observe(a); else soon();
  });
})();
