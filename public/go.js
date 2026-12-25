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

  // His stone, big: lit as in the app (shaders/stone.frag there), with its surface from tool/stone.cjs.
  const STONE = `#version 300 es
precision highp float; uniform vec2 size, c; uniform float R, k, spin, tumble; uniform vec3 sun, air, earth; uniform sampler2D map; out vec4 o;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
vec3 turn(vec3 n) { float a = cos(spin), b = sin(spin), e = cos(tumble), f = sin(tumble); n = vec3(a * n.x + b * n.y, a * n.y - b * n.x, n.z); return vec3(n.x, e * n.y - f * n.z, e * n.z + f * n.y); }
vec3 back(vec3 n) { float a = cos(spin), b = sin(spin), e = cos(tumble), f = sin(tumble); n = vec3(n.x, e * n.y + f * n.z, e * n.z - f * n.y); return vec3(a * n.x - b * n.y, b * n.x + a * n.y, n.z); }
vec2 uv(vec3 d) { float l = atan(d.y, d.z); if (l < 0.) l += 6.2831853; return vec2((l / 6.2831853 + .01) / 1.02, asin(clamp(d.x, -1., 1.)) / 3.1415927 + .5); }
float at(vec2 u, vec2 part) { return textureLod(map, (clamp(u, .001, .999) + part) * .5, 0.).r; }
void main() {
  vec2 q = (vec2(gl_FragCoord.x, size.y * k - gl_FragCoord.y) / k - c) / R; float r = length(q), px = 1.1 / R / k;
  float edge = .915 + at(uv(turn(vec3(q / max(r, .001), 0))), vec2(1, 0)) * .115, alpha = 1. - smoothstep(edge - px, edge + px, r);
  float under = .5 * pow(clamp(1. - (length(q - vec2(.03, .07)) - .86) / .34, 0., 1.), 2.);
  if (alpha <= 0.) { o = vec4(vec3(.09, .05, .05) * under, under); return; }
  vec2 s = q / edge; vec3 N = vec3(s, sqrt(max(0., 1. - dot(s, s)))), d = turn(N), L = normalize(vec3(-.62, -.42, .5));
  vec2 u = uv(d); float high = at(u, vec2(1, 0)); vec2 g = vec2(at(u, vec2(0, 1)), at(u, vec2(1, 1))) - .5;
  float l = atan(d.y, d.z), cl = sqrt(max(.0001, 1. - d.x * d.x));
  vec3 along = vec3(0, d.z, -d.y) / cl, up = vec3(cl, -d.x * d.y / cl, -d.x * d.z / cl);
  vec2 a = vec2(l, d.x) * 60., b = vec2(l, d.x) * 23., e = vec2(l, d.x) * 170.; float grain = n2(b + 40.);
  vec3 grad = along * g.x + up * g.y + (along * (n2(a) + n2(b) + n2(e) - 1.5) + up * (n2(a + 90.) + n2(b + 90.) + n2(e + 90.) - 1.5)) * .085;
  vec3 n = back(normalize(d - grad * 3.68 * smoothstep(.02, .5, N.z)));
  float t = clamp(at(u, vec2(0)) + (n2(a + 50.) + n2(e + 50.) - 1.) * .14, 0., 1.);
  vec3 base = vec3(.549, .525, .482), col = mix(mix(vec3(.263, .247, .227), base, smoothstep(.02, .45, t)), vec3(.741, .714, .659), smoothstep(.5, 1., t));
  col = mix(col, mix(vec3(.47, .5, .3), vec3(.72, .68, .42), grain), smoothstep(.55, .75, n2(vec2(l, d.x) * 3.2 + 7.) * .7 + n2(b * .7) * .3) * .4); col *= col;
  float low = smoothstep(-.35, 1., s.y), ao = mix(.45, 1., smoothstep(.12, .6, high)) * (1. - .62 * low * low), nl = dot(N, L), shape = smoothstep(-.12, .35, nl), rim = pow(1. - N.z, 4.);
  vec3 light = sun * max(0., dot(n, L)) * shape + sun * vec3(1, .45, .25) * .1 * exp(-nl * nl * 16.) + air * (.55 - .45 * n.y) * ao + earth * max(0., .25 + .75 * n.y) * (1. - .7 * low) * ao;
  vec3 x = col * light + sun * shape * pow(max(0., dot(n, normalize(L + vec3(0, 0, 1)))), 26.) * .05 + (air * .85 + sun * .25 * smoothstep(-.3, .9, nl)) * rim * (1. - low) * .55;
  x = min(sqrt(max(x / (1. + max(max(x.r, x.g), x.b) * .22), 0.)), 1.); o = vec4(x * alpha + vec3(.09, .05, .05) * under * (1. - alpha), alpha + under * (1. - alpha));
}`;
  const LIGHT = [{ sun: [1.775, 1.05, .575], air: [.4, .37, .5], earth: [.37, .168, .069] }, { sun: [.575, .69, .975], air: [.13, .17, .32], earth: [.05, .06, .1] }]; // home, by day and night: lib/scene/sky.dart there
  const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); }, soonOr = (p, ms) => Promise.race([p.catch(() => null), new Promise((ok) => setTimeout(ok, ms))]);
  const skin = () => (skin.got ??= load('/img/stone.webp').catch(() => { skin.got = null; return null; }));
  function bigStone(map, night) {
    const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.max(1, Math.sqrt(1.8e6 / (W * H)))), c = document.createElement('canvas'); c.width = W * k; c.height = H * k;
    const g = map && c.getContext('webgl2', { antialias: false }); if (!g || g.getParameter(g.MAX_TEXTURE_SIZE) < map.width) return null;
    const pr = g.createProgram(); for (const [kind, src] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }'], [g.FRAGMENT_SHADER, STONE]]) { const s = g.createShader(kind); g.shaderSource(s, src); g.compileShader(s); g.attachShader(pr, s); }
    g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(pr)); return null; }
    g.useProgram(pr); g.viewport(0, 0, c.width, c.height); const u = (n) => g.getUniformLocation(pr, n), [uc, us, ut] = ['c', 'spin', 'tumble'].map(u);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, map); for (const [p, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, p, v);
    g.uniform2f(u('size'), W, H); g.uniform1f(u('k'), k); for (const [n, v] of Object.entries(LIGHT[+night])) g.uniform3fv(u(n), v);
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    return { c, draw(x, y, r, spin, tumble) { g.uniform2f(uc, x, y); g.uniform1f(u('R'), r); g.uniform1f(us, spin); g.uniform1f(ut, tumble); g.drawArrays(g.TRIANGLES, 0, 3); } };
  }
  const pictures = {}, picture = (src) => pictures[src] ??= fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(r.status)));

  // Sisyphus: his boulder rolls over the page. Behind it lies the app's home, in its own layers (public/sisyphus-opening.html, pictures from
  // his site): the stone comes down from the summit, he catches it, is pushed back, and pushes on. Ends on the app's first picture.
  const scenery = (from) => { const t = matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day', w = matchMedia('(max-aspect-ratio: 59/100)').matches ? '' : '-wide'; return (scenery.got ??= Promise.all([`sky${w}`, `land${w}`, 'shadow', 'stone', 'figure'].map((n) => load(`${from}${t}-${n}.webp`)))); };
  // The path up the mountain, from its foot: across and up, in scene widths (HomeLayout there; read off the picture).
  const PATH = [[-.1631, 0], [-.1049, .1391], [-.0466, .1391], [.0233, .31], [.0854, .31], [.1612, .4847], [.2214, .4847], [.299, .6614]];
  async function boulder({ color, picture: src, layers }) {
    const [own, map, art] = await Promise.all([picture(src), soonOr(skin(), 900), soonOr(scenery(layers), 1800)]), host = add('div', 'z-index:99;clip-path:inset(0 0 100% 0)'), root = host.attachShadow({ mode: 'open' }), W = innerWidth, V = innerHeight, drop = installed() ? 'env(safe-area-inset-top)' : 0;
    root.innerHTML = `<div style="position:absolute;inset:0;background:${color}"></div><div class="sky" style="position:absolute;inset:0;top:${drop};overflow:hidden">${own}</div>`;
    const sky = root.querySelector('.sky'), H = sky.clientHeight, night = matchMedia('(prefers-color-scheme: dark)').matches;
    root.querySelector('style').textContent = root.querySelector('style').textContent.replace(/([\d.]+)d?vh\b/g, (_, n) => n * H / 100 + 'px').replaceAll(':root', ':host').replace(/html(,body)?(?=\{)/g, '.sky') + '#ff{position:absolute!important;z-index:0!important}';
    const [ff, stone, man, shadow] = ['#ff', '.ff-stone', '.ff-figure', '.ff-shadow'].map((q) => root.querySelector(q)), u = stone.offsetWidth / .15534, r = .064 * u;
    const restX = stone.offsetLeft + stone.offsetWidth / 2, restY = stone.offsetTop + stone.offsetHeight / 2, ground = restY + .0617 * u, mid = restX + .255 * u;
    // His shadow is there from the start, the stone's comes with the stone.
    const his = shadow.cloneNode(); shadow.before(his); his.style.clipPath = 'inset(0 58% 0 0)'; shadow.style.clipPath = 'inset(0 0 0 42%)';
    const pose = (i) => man.style.setProperty('background-position', `${i / 11 * 100}% 0`, 'important');

    // The big one: a bit wider than the screen's short side. It drops down a phone, and rolls across a wide screen.
    const tall = V > W, R = Math.min(W, V) * .62, front = add('div', 'z-index:100;overflow:hidden').attachShadow({ mode: 'open' }), real = bigStone(map, night), big = real ? real.c : stone.cloneNode();
    if (!real) { const side = R * 2.43; big.style.cssText = `position:absolute;left:${-side / 2}px;top:${-side / 2}px;width:${side}px;height:${side}px;background:${getComputedStyle(stone).backgroundImage} 0/100% 100%`; } front.append(big);

    const edge = PATH.map(([x, y]) => [mid + x * u, ground - y * u]), top = edge.at(-1);
    const height = (x) => { if (x <= edge[0][0]) return ground; for (let i = 1; i < edge.length; i++) if (x <= edge[i][0]) { const [a, b] = [edge[i - 1], edge[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return top[1]; };
    const ride = (x) => { let y = Infinity; for (let i = -10; i <= 10; i++) { const d = r * i / 10; y = Math.min(y, height(x + d) - Math.sqrt(r * r - d * d)); } return y; };
    const DOWN = 1300, ROLL = 900, START = 800, BACK = 330, PUSH = 560, G = u * 7.5, slip = .075 * u;
    // Dust where it hits, and grit.
    const puff = (x, y, n) => { for (let i = 0; i < n; i++) { const c = document.createElement('div'), grit = i % 2, s = grit ? r * (.04 + Math.random() * .07) : r * (.5 + Math.random() * .5), dx = r * (Math.random() * 3.4 - 1.7), up = r * (grit ? .8 + Math.random() : .3 + Math.random() * .4), tone = night ? '86,92,128' : '214,176,132';
      c.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px;border-radius:50%;background:${grit ? (night ? '#3b3f58' : '#6b4d36') : `radial-gradient(closest-side,rgba(${tone},.6),rgba(${tone},0))`}`; ff.append(c);
      c.animate(grit ? [{ transform: 'none' }, { transform: `translate(${dx * .6}px,${-up}px)`, easing: 'ease-in' }, { transform: `translate(${dx}px,${r * .2}px)`, opacity: .2 }] : [{ transform: 'scale(.5)', opacity: 1 }, { transform: `translate(${dx}px,${-up}px) scale(2.2)`, opacity: 0 }], { duration: grit ? 460 : 700, easing: 'ease-out' }).onfinish = () => c.remove(); } };
    let ms = 0, y = ride(top[0]), vy = 0, air = 0, caught = 0; pose(0);
    return frames((dt) => {
      const step = Math.min(dt, .05); ms += step * 1000;
      const p = clamp(ms / ROLL), far = (tall ? V : W) + R * 2.6, way = -R * 1.3 + far * (p * .6 + p * p * .4), roll = way / R, gx = tall ? W / 2 + Math.sin(roll * 1.7) * W * .02 : way, gy = tall ? way : V / 2 - Math.abs(Math.sin(roll * 4.2)) * V * .012;
      if (p === 1) big.style.display = 'none'; else if (real) real.draw(gx, gy, R / .97, tall ? .25 : roll, tall ? roll : .5); else big.style.transform = `translate(${gx}px,${gy}px) rotate(${roll}rad)`;
      host.style.clipPath = p === 1 ? 'none' : tall ? `inset(0 0 ${Math.max(0, V - gy)}px 0)` : `inset(0 ${Math.max(0, W - gx)}px 0 0)`;
      if (!art) { ff.style.visibility = 'hidden'; return p === 1; } // his pictures didn't come: only the boulder, then his page
      // Down the mountain; off a ledge it flies until the rock is there again.
      const t = Math.max(0, ms - START), s = clamp(t / DOWN), late = Math.max(0, t - DOWN), out = clamp((late - BACK) / PUSH), push = late ? -slip * (1 - Math.exp(-late / 85)) * (1 - ease(out)) : 0;
      const x = s < 1 ? top[0] + (restX - top[0]) * s ** 1.7 : restX + push, floor = s < 1 ? ride(x) : restY; vy += G * step; const next = y + vy * step;
      if (next >= floor || late > 60) { const hit = vy - (floor - y) / (step || 1); if (air > .07 && s > 0 && s < 1) puff(x, floor + r, 6); vy = s < 1 && hit > u && air > .07 ? -hit * .2 : Math.max(0, (floor - y) / (step || 1)); y = floor; air = 0; } else { y = next; air += step; }
      if (s === 1 && !caught) { caught = 1; puff(restX, ground, 10); }
      stone.style.transform = `translate(${x - restX}px,${y - restY}px) rotate(${(x - restX) / r}rad)`;
      man.style.transform = his.style.transform = shadow.style.transform = push ? `translateX(${push}px)` : ''; shadow.style.opacity = clamp((s - .8) / .2) ** 3;
      pose(s < .9 ? 0 : late < BACK ? 1 : out < 1 ? 2 + Math.floor(out * 10) : 2);
      if (out < 1) return false;
      for (const e of [stone, man, shadow]) e.removeAttribute('style'); his.remove(); return true;
    });
  }

  // An app's own first picture (between its FIRST-FRAME marks), lying where the app will open: below the camera when we're installed.
  function stage(own, color) {
    const host = add('div', 'z-index:99'), root = host.attachShadow({ mode: 'open' }), W = innerWidth, drop = installed() ? 'env(safe-area-inset-top)' : 0;
    root.innerHTML = `<div style="position:absolute;inset:0;background:${color}"></div><div class="sky" style="position:absolute;inset:0;top:${drop};overflow:hidden">${own}</div>`;
    const sky = root.querySelector('.sky'), H = sky.clientHeight;
    root.querySelectorAll('style').forEach((e) => { e.textContent = e.textContent.replace(/([\d.]+)d?vh\b/g, (_, n) => n * H / 100 + 'px').replace(/([\d.]+)vmin\b/g, (_, n) => n * Math.min(W, H) / 100 + 'px').replace(/env\([\w-]+(?:, *(\w+))?\)/g, (all) => (drop ? '0px' : all)).replaceAll(':root', ':host').replace(/html(,body)?(?=\{)/g, '.sky') + '#ff{position:absolute!important;z-index:0!important}'; });
    return { host, root, sky, H, ff: root.querySelector('#ff') };
  }

  // Pawn Takes King: the pawn jumps out of the button and takes its way up the diagonals; board tiles spring up round it, cover the page and
  // fall away again; the king comes down beside it. Ends on the app's own first picture (public/chess-opening.html).
  async function march({ color, picture: src }, at) {
    const { host, root, sky, H, ff } = stage(await picture(src), color), W = innerWidth, V = innerHeight; host.style.visibility = 'hidden';
    const scene = root.querySelector('.ff-scene'), word = root.querySelector('.ff-word'), NS = 'http://www.w3.org/2000/svg', K = scene.getBoundingClientRect(), unit = K.width / 400;
    // A piece in its own group, moved by where its foot is. `pose` takes the foot's place, its size and squash, and a lean.
    const piece = (cls) => { const g = scene.querySelector(cls), b = g.getBBox(), x = b.x + b.width / 2 - 6, y = b.y + b.height - 10, box = document.createElementNS(NS, 'g'); g.before(box); box.append(g); return { x, y, h: b.height, box, pose: (px, py, size = 1, sq = 0, lean = 0) => box.setAttribute('transform', `translate(${px} ${py}) rotate(${lean}) scale(${size * (1 + sq)} ${size * (1 - sq)}) translate(${-x} ${-y})`) }; };
    const king = piece('.ff-king'), pawn = piece('.ff-pawn');
    // Tiles lie between the scene and the pawn, so until it's home the pawn stands in a layer of its own.
    const c = add('canvas', 'z-index:100;width:100%;height:100%'), k = Math.min(devicePixelRatio || 1, Math.max(1, Math.sqrt(1.8e6 / (W * V)))), g = c.getContext('2d'); c.width = W * k; c.height = V * k;
    const front = add('div', 'z-index:101;overflow:hidden').attachShadow({ mode: 'open' }), layer = scene.cloneNode(false), home = pawn.box.parentNode; layer.removeAttribute('class');
    layer.style.cssText = `position:absolute;overflow:visible;left:${K.left}px;top:${K.top}px;width:${K.width}px;height:${K.height}px`; layer.append(pawn.box); front.append(layer);
    const css = getComputedStyle(ff), hue = (n) => css.getPropertyValue(n).trim(), [dark, pale, edge] = [hue('--a'), hue('--b'), hue('--e')];
    // The three words, each on its own line of the drawing. Plain boxes do the moving: a Pixel once left a moving drawing where it was.
    const board = document.createElement('div'); board.style.cssText = 'position:absolute;inset:0'; scene.before(board); board.append(scene);
    const words = [0, 1, 2].map((i) => { const w = word.cloneNode(true); w.style.clipPath = `inset(${[-20, 33.4, 65.6][i]}% -30% ${[66.6, 34.4, -20][i]}% -30%)`; const box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0'; box.append(w); word.before(box); return box; }); word.style.visibility = 'hidden';
    const land = root.querySelector('.ff-land');

    // Its way: three hops, each on the diagonal, from your finger to its square, and growing as it goes.
    const from = { x: (at.x - K.left) / unit, y: (at.y - K.top) / unit + 14 }, HOPS = 3, HOP = 330, side = (from.x < pawn.x ? 1 : -1) * Math.min(110, W / unit * .24);
    const stops = [from, ...[1, 2].map((i) => { const t = i / HOPS, x = from.x + (pawn.x - from.x) * t + (i % 2 ? side : -side) , half = pawn.h * .35; return { x: Math.max(-K.left / unit + half, Math.min((W - K.left) / unit - half, x)), y: from.y + (pawn.y - from.y) * t }; }), pawn];
    const a = Math.max(W, V) / (W > V ? 9 : 8), b = a / 2, tiles = [];
    for (let j = -1; j * b <= V + b; j++) for (let i = -1; i * 2 * a <= W + 2 * a; i++) { const x = i * 2 * a + (j & 1 ? a : 0), y = j * b; tiles.push([x, y, Math.hypot(x - at.x, (y - at.y) * 1.4), Math.hypot(x - K.left - pawn.x * unit, (y - K.top - pawn.y * unit) * 1.4), j & 1]); }
    const far = Math.max(...tiles.map((t) => t[2])), far2 = Math.max(...tiles.map((t) => t[3])), back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
    const COVER = 190, FULL = 860, OPEN = 990, KING = 1500, END = 2350, bits = []; let ms = 0, said = 0;
    king.pose(king.x, king.y - H / unit * 1.3);
    const hit = (t, len = 260) => (t < 0 || t > len ? 0 : Math.sin(t / len * Math.PI * 2.5) * (1 - t / len)); // the shake after a landing
    return frames((dt) => {
      ms += Math.min(dt, .05) * 1000;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, V);
      if (ms > FULL) host.style.visibility = '';
      if (ms < OPEN + 620) for (const [x, y, d, e, odd] of tiles) {
        const up = clamp((ms - COVER - d / far * 430) / 240), down = clamp((ms - OPEN - e / far2 * 330) / 280), s = back(up) * (1 - down * down); if (!up || s <= 0) continue;
        const lift = (1 - up) * -b * 1.6 + down * down * V * .16, r = 1.012 * s; // springs up out of the page, and drops away
        g.fillStyle = edge; g.beginPath(); if (up < 1 || down) { g.moveTo(x - a * r, y + lift); g.lineTo(x, y + lift + b * r); g.lineTo(x + a * r, y + lift); g.lineTo(x + a * r, y + lift + b * .3); g.lineTo(x, y + lift + b * r + b * .3); g.lineTo(x - a * r, y + lift + b * .3); g.fill(); }
        g.fillStyle = odd ? dark : pale; g.beginPath(); g.moveTo(x, y + lift - b * r); g.lineTo(x + a * r, y + lift); g.lineTo(x, y + lift + b * r); g.lineTo(x - a * r, y + lift); g.fill();
      }
      // The pawn.
      const n = Math.min(HOPS - 1, Math.floor(ms / HOP)), t = clamp((ms - n * HOP) / HOP), done = ms > HOPS * HOP, since = ms - HOPS * HOP, [p, q] = [stops[n], stops[n + 1]];
      if (!done) {
        const go = clamp((t - .16) / .72), size = .42 + .58 * ease((n + go) / HOPS), high = Math.sin(go * Math.PI) * 74, crouch = t < .16 ? Math.sin(t / .16 * Math.PI) * .2 : t > .88 ? Math.sin((t - .88) / .12 * Math.PI) * .2 : -.09 * Math.sin(go * Math.PI);
        pawn.pose(p.x + (q.x - p.x) * go, p.y + (q.y - p.y) * go - high, n || t > .16 ? size : size * back(clamp(t / .16)), crouch, (q.x > p.x ? 9 : -9) * Math.sin(go * Math.PI));
      } else {
        // Home. When the king lands it's thrown up a little.
        const jump = clamp((ms - KING) / 330); pawn.pose(pawn.x, pawn.y - Math.sin(jump * Math.PI) * 26, 1, hit(since) * .13 - (jump && jump < 1 ? .05 : 0) + hit(ms - KING - 330) * .1, Math.sin(jump * Math.PI) * -6);
        if (ms > OPEN + 620 && pawn.box.parentNode === layer) home.append(pawn.box);
      }
      // The king, from above, and what the landing does.
      const fall = clamp((ms - KING + 330) / 330), dust = hit(ms - KING, 420); king.pose(king.x, king.y - (1 - fall * fall) * H / unit * 1.25, 1, fall < 1 ? -.05 : hit(ms - KING) * .15, hit(ms - KING, 520) * 2.4);
      board.style.transform = dust ? `translateY(${dust * 9 * unit}px)` : '';
      if (ms > KING && !said) { said = 1; for (let i = 0; i < 14; i++) bits.push([king.x + (i / 13 - .5) * 90, king.y, (i / 13 - .5) * 420 + Math.random() * 40, -110 - Math.random() * 210, Math.random() * 6, 5 + Math.random() * 7, i % 3]); }
      for (const o of bits) { o[3] += 900 * dt; o[0] += o[2] * dt; o[1] += o[3] * dt; o[4] += 9 * dt; const age = clamp((ms - KING) / 620), z = o[5] * (1 - age) * unit; if (!z) continue; g.save(); g.translate(K.left + o[0] * unit, K.top + o[1] * unit); g.rotate(o[4]); g.fillStyle = ['#F5B21A', pale, dark][o[6]]; g.fillRect(-z, -z * .6, z * 2, z * 1.2); g.restore(); }
      // Paper and title: in on the diagonal, a word a beat; the last with the king.
      const paper = ease(clamp((ms - OPEN - 120) / 380)); land.style.transform = paper < 1 ? W > V ? `translateX(${(1 - paper) * 110}%)` : `translateY(${(1 - paper) * 110}%)` : '';
      words.forEach((w, i) => { const e = clamp((ms - [HOPS * HOP + 190, HOPS * HOP + 340, KING][i]) / 240), z = back(e); w.style.opacity = +(e > 0); w.style.transform = e < 1 ? `translate(${(z - 1) * 60}px,${(1 - z) * 34}px) scale(${1.5 - .5 * z})` : ''; w.style.transformOrigin = '120px 120px'; });
      if (ms < END) return false;
      king.box.removeAttribute('transform'); pawn.box.removeAttribute('transform'); board.style.transform = ''; c.remove(); return true;
    });
  }

  // Any project from our starter, until it has a way of its own: its colour opens from your finger in three rings, its mark jumps out of
  // the icon and lands where the app's first picture has it. A first picture without a mark (.ff-mark) just opens.
  async function bloom({ color, picture: src }, at, a) {
    const own = await picture(src), W = innerWidth, V = innerHeight, tint = (n) => `color-mix(in srgb, ${color} ${n}%, #fff)`, rings = [55, 78].map((n) => add('div', `z-index:99;clip-path:circle(0);background:${tint(n)}`));
    const { host, sky } = stage(own, color), mark = sky.querySelector('.ff-mark'), pic = a.closest('li').querySelector('img').getBoundingClientRect(); host.style.clipPath = 'circle(0)';
    const far = Math.hypot(Math.max(at.x, W - at.x), Math.max(at.y, V - at.y)) + 20, JUMP = 90, LAND = 720, END = 1250, home = mark?.getBoundingClientRect(); let ms = 0, wave, flyer;
    if (mark) {
      wave = document.createElement('div'); wave.style.cssText = `position:absolute;left:${home.left + home.width / 2 - 50}px;top:${home.top + home.height / 2 - 50}px;width:100px;height:100px;border-radius:50%;background:${tint(78)};opacity:0`; sky.before(wave);
      flyer = add('div', `z-index:100;inset:auto;left:${home.left}px;top:${home.top}px;width:${home.width}px;height:${home.height}px;opacity:0`); const m = mark.cloneNode(true); m.style.cssText = 'width:100%;height:100%;display:block'; flyer.append(m); mark.style.visibility = 'hidden';
      sky.style.background = sky.querySelector('#ff').style.background = 'none'; // the wave runs behind it
    }
    return frames((dt) => {
      ms += Math.min(dt, .05) * 1000;
      [...rings, host].forEach((e, i) => { const t = clamp((ms - i * 95) / 640); e.style.clipPath = `circle(${far * t * t * (2.2 - 1.2 * t)}px at ${at.x}px ${at.y}px)`; });
      if (mark) {
        const t = clamp((ms - JUMP) / (LAND - JUMP)), go = ease(t), s = pic.width * .62 / home.width, size = s + (1 - s) * go, since = ms - LAND, shake = since > 0 ? Math.exp(-since / 110) * Math.sin(since / 42) * .16 : 0;
        const x = (pic.left + pic.width / 2 - home.left - home.width / 2) * (1 - go), y = (pic.top + pic.height / 2 - home.top - home.height / 2) * (1 - go) - Math.sin(t * Math.PI) * Math.min(90, V * .14);
        flyer.style.opacity = clamp((ms - JUMP) / 70); flyer.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(t * Math.PI) * (x > 0 ? 10 : -10)}deg) scale(${size * (1 + shake)},${size * (1 - shake)})`;
        const w = clamp(since / 420); wave.style.opacity = since > 0 ? (1 - w) * .8 : 0; wave.style.transform = `scale(${1 + (1 - (1 - w) ** 3) * home.width / 26})`;
      }
      if (ms < END) return false;
      if (mark) { mark.style.visibility = ''; sky.style.background = sky.querySelector('#ff').style.background = ''; flyer.remove(); wave.remove(); } rings.forEach((e) => e.remove()); host.style.clipPath = ''; return true;
    });
  }

  const WAYS = { goop, print, ticket, boulder, march, bloom };

  // Installed as an app, Chrome shows its bar as soon as you leave this address. So there the other app opens inside this window.
  // Only for apps whose site allows it (`inside`: its frame-ancestors header names us). Back closes it again.
  const installed = () => ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
  // The strips behind the phone's status and gesture bars show our page: they take the app's colour, and the app may
  // tell a new one as it goes: parent.postMessage({ type: 'page-colour', colour: '#rrggbb' }, 'https://dingodigital.app').
  function strips(colour) { theme.content = html.style.backgroundColor = body.style.backgroundColor = colour; }
  function inside(a, colour) {
    const name = document.title, f = document.createElement('iframe'), cover = made.slice();
    f.allow = 'autoplay; fullscreen; screen-wake-lock; clipboard-read; clipboard-write; web-share; gamepad; encrypted-media; picture-in-picture; cross-origin-isolated';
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
    const { live, wood, picture: src, layers, flutter } = JSON.parse(a.dataset.way);
    const soon = () => {
      if (live) fetch(live).then((r) => r.json()).then((m) => { if (/^#[0-9a-f]{6}$/i.test(m.background_color)) fresh[a.href] = { ...fresh[a.href], color: m.background_color }; }).catch(() => {});
      if (flutter && navigator.userAgentData) fetch(new URL('flutter_bootstrap.js', a.href)).then((r) => r.text()).then((t) => {
        const engine = t.match(/"engineRevision":"(\w+)"/), main = t.match(/"mainWasmPath":"([\w.-]+)","jsSupportRuntimePath":"([\w.-]+)"/);
        if (engine && main) fresh[a.href] = { ...fresh[a.href], load: [[new URL(main[1], a.href)], [new URL(main[2], a.href)], [`https://www.gstatic.com/flutter-canvaskit/${engine[1]}/skwasm.wasm`, true]] };
      }).catch(() => {});
      if (wood) new Image().src = wood;
      if (layers) { skin(); scenery(layers).catch(() => { scenery.got = null; }); }
      if (src) picture(src).catch(() => { delete pictures[src]; });
    };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); soon(); } }).observe(a); else soon();
  });
})();
