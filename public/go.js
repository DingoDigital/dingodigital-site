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

  // Sisyphus: the boulder rolls right over this page, and his hill is behind it. Then, as it goes, it comes rolling back down,
  // rocks to a stop, and the whole scene shrinks into the icon his page opens with. Numbers: Sisyphus, tool/icon/make_icons.py.
  function boulder({ color, icon }) {
    const [g, W, H] = flat(), pic = new Image(); pic.src = icon;
    const S = Math.min(W * 1.25, H), big = H * .57, line = [[-9, 4.67], [-1, 1.3], [-.1, .92], [.3, .74], [.62, .69], [2, .5], [9, -.47]], REST = .47, PASS = 900, BACK = 640, STOP = 1950, SHRINK = 480;
    const ground = (x) => { let i = 0; while (x > line[i + 1][0]) i++; const [a, b] = [line[i], line[i + 1]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
    const dots = Array.from({ length: 70 }, (_, i) => { const a = i * 2.4 + Math.sin(i * 5.1) * .5, r = Math.sqrt((i + .5) / 70) * .95; return [Math.cos(a) * r, Math.sin(a) * r, i % 9 ? .008 + (i * 7 % 5) * .006 : .09 + (i % 4) * .022, i % 3]; });
    // One stone, radius 1: its light stays put, its marks go round.
    function stone(x, y, r, turn) {
      g.save(); g.translate(x, y); g.scale(r, r); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip();
      const l = g.createRadialGradient(-.42, -.5, .05, -.2, -.25, 1.32); l.addColorStop(0, '#E2D6C4'); l.addColorStop(.42, '#A3978A'); l.addColorStop(.72, '#5E554E'); l.addColorStop(1, '#282220');
      g.fillStyle = l; g.fillRect(-1, -1, 2, 2);
      g.rotate(turn);
      for (const [dx, dy, dr, k] of dots) { g.globalAlpha = dr > .05 ? .1 : .2; g.fillStyle = k ? '#1E1714' : '#FFF4DF'; g.beginPath(); g.ellipse(dx, dy, dr * 1.5, dr, dx * 3, 0, 7); g.fill(); }
      g.globalAlpha = .85; g.strokeStyle = '#342C28'; g.lineWidth = .02; g.lineJoin = g.lineCap = 'round';
      for (const crack of [[[.16, -.64], [.24, -.4], [.14, -.24], [.26, 0]], [[-.4, .24], [-.28, .4], [-.34, .6]]]) { g.beginPath(); crack.forEach(([cx, cy]) => g.lineTo(cx, cy)); g.stroke(); }
      g.restore();
    }
    function scene() { // in the icon's own square, 0 to 1, but wide enough for any screen
      const sky = g.createLinearGradient(0, 0, 0, 1); sky.addColorStop(0, '#D67C52'); sky.addColorStop(1, '#A4482A'); g.fillStyle = sky; g.fillRect(-9, -9, 18, 18);
      g.fillStyle = 'rgba(246,196,140,.55)'; g.beginPath(); g.arc(.69, .31, .17, 0, 7); g.fill();
      const hill = new Path2D(); line.forEach(([x, y]) => hill.lineTo(x, y)); hill.lineTo(9, 9); hill.lineTo(-9, 9); hill.closePath(); g.fillStyle = '#1E1714'; g.fill(hill);
      g.save(); g.clip(hill); g.strokeStyle = '#A4482A'; g.lineWidth = .009; g.beginPath(); const u = .028, y = .83;
      for (let x = -4 * u - 24 * u * Math.ceil(W / S / u / 24); x < 1 + W / S; x += 4 * u) { g.moveTo(x, y + 3 * u); for (const [px, py] of [[0, 0], [3, 0], [3, 2], [1, 2], [1, 1]]) g.lineTo(x + px * u, y + py * u); g.moveTo(x + 3 * u, y + 3 * u); g.lineTo(x + 4 * u, y + 3 * u); }
      g.moveTo(-9, y + 4 * u); g.lineTo(9, y + 4 * u); g.stroke(); g.restore();
    }
    const puffs = []; let ms = 0, held = 0, dust = 0, seen = 0;
    const puff = (x, y, way) => { for (let i = 0; i < 3; i++) puffs.push({ x: x + Math.random() * .05 * way, y, r: .008 + Math.random() * .02, vx: way * (.05 + Math.random() * .3), up: Math.random() * .07, age: Math.random() * .15 }); };
    return frames((dt) => {
      dt = Math.min(dt, .05);
      if (ms >= STOP && !loaded && held < 1500) held += dt * 1000; else ms += dt * 1000; // still loading: it waits on the hill
      g.clearRect(0, 0, W, H);
      const p = clamp(ms / PASS), x = -big + (W + big * 2.1) * (p * .72 + p * p * .28), z = ease(clamp((ms - STOP) / SHRINK)), side = S + (96 - S) * z;
      // The page is still there to the right of the big boulder.
      g.save(); g.beginPath();
      if (z) { g.fillStyle = color; g.fillRect(0, 0, W, H); const w = W + (96 - W) * z, h = H + (96 - H) * z; g.roundRect((W - w) / 2, (H - h) / 2, w, h, 22 * z); g.clip(); } else if (p < 1) { g.rect(0, 0, x, H); g.clip(); }
      g.save(); g.translate(W / 2 - side / 2, H / 2 - side / 2); g.scale(side, side); scene();
      if (ms > BACK) { // back down the hill, past the resting place, and to and fro until it's still
        const t = (ms - BACK + held) / 1000, far = W / 2 / S + .36, sway = far * Math.exp(-3.5 * t) * (Math.cos(5.6 * t) + .62 * Math.sin(5.6 * t)), bx = REST + sway * (1 - z), by = ground(bx) - .2383;
        g.fillStyle = 'rgba(10,6,5,.55)'; g.beginPath(); g.ellipse(bx + .01, ground(bx) + .005, .21, .026, 0, 0, 7); g.fill();
        if (z < 1) for (const f of puffs) { const k = f.age / .6; g.globalAlpha = .34 * (1 - k) ** 2; g.fillStyle = '#E8B48C'; g.beginPath(); g.arc(f.x + f.vx * f.age, f.y - f.up * k, f.r * (.5 + 1.5 * k), 0, 7); g.fill(); g.globalAlpha = 1; }
        stone(bx, by, .25, sway / .25);
        dust -= dt; if (dust < 0 && Math.abs(bx - seen) > .012) { dust = .022; puff(bx + .05 * Math.sign(seen - bx), ground(bx) - .004, Math.sign(seen - bx)); } seen = bx;
      }
      g.restore();
      const k = clamp((z - .45) / .45); if (k && pic.complete && pic.naturalWidth) { g.globalAlpha = k; g.drawImage(pic, W / 2 - side / 2, H / 2 - side / 2, side, side); g.globalAlpha = 1; }
      g.restore();
      if (p < 1) { const bump = Math.abs(Math.sin(x / big * 4.2)) * H * .012; stone(x, H * .5 - bump, big, (x + big) / big); }
      for (let i = puffs.length; i--;) if ((puffs[i].age += dt) > .6) puffs.splice(i, 1);
      return ms >= STOP + SHRINK + 40;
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
    try { way(look, { x: e.clientX || b.left + b.width / 2, y: e.clientY || b.top + b.height / 2 }, a).then(() => ready).then(() => busy && go()); } catch { reset(); location.assign(a.href); }
  });

  // The app's own colour, asked from the app itself, so a new yellow there is a new goop here the same minute.
  // And what it needs to start (Flutter's own list): it loads while the goop falls. Chrome only: others don't load ahead.
  const fresh = {};
  document.querySelectorAll('.go[data-way]').forEach((a) => {
    const { live, wood, icon, flutter } = JSON.parse(a.dataset.way);
    const soon = () => {
      if (live) fetch(live).then((r) => r.json()).then((m) => { if (/^#[0-9a-f]{6}$/i.test(m.background_color)) fresh[a.href] = { ...fresh[a.href], color: m.background_color }; }).catch(() => {});
      if (flutter && navigator.userAgentData) fetch(new URL('flutter_bootstrap.js', a.href)).then((r) => r.text()).then((t) => {
        const engine = t.match(/"engineRevision":"(\w+)"/), main = t.match(/"mainWasmPath":"([\w.-]+)","jsSupportRuntimePath":"([\w.-]+)"/);
        if (engine && main) fresh[a.href] = { ...fresh[a.href], load: [[new URL(main[1], a.href)], [new URL(main[2], a.href)], [`https://www.gstatic.com/flutter-canvaskit/${engine[1]}/skwasm.wasm`, true]] };
      }).catch(() => {});
      if (wood || icon) new Image().src = wood || icon;
    };
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); soon(); } }).observe(a); else soon();
  });
})();
