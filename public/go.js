// The way into an app: its own opening starts here, and ends on the exact picture the app's page opens with.
// Which app gets which: `data-way` on its links, from tool/arrivals.json (tool/arrivals.mjs keeps that true).
(function () {
  const html = document.documentElement, body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = document.querySelector('meta[name=theme-color]');
  const ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
  const add = (tag, css, to = html) => { const e = document.createElement(tag); e.style.cssText = 'position:fixed;inset:0;pointer-events:none;' + css; e.setAttribute('aria-hidden', 'true'); to.append(e); made.push(e); return e; };
  let made = [], undo = null, busy = false, loaded = true, giveUp;

  // Duel: yellow goop rains down with Duel's thick outline, drips and pools until only its yellow is left.
  function goop({ color, ink }, at) {
    const c = add('canvas', 'z-index:99;width:100%;height:100%'), W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2), g = c.getContext('2d');
    c.width = W * k; c.height = H * k;
    const seeded = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const n = Math.max(5, Math.min(16, Math.round(W / 74))), step = W / n, line = 4, long = 1250;
    // Each drip has its own width, start and speed; the one over your finger leads.
    const drips = Array.from({ length: n }, (_, i) => { const lead = Math.abs((i + .5) * step - at.x) < step / 2; return { x: (i + .5 + (seeded(i) - .5) * .3) * step, w: step * (.4 + seeded(i + 40) * .24), wait: lead ? 0 : .04 + seeded(i + 9) * .2, v: lead ? 1.25 : .8 + seeded(i + 21) * .45 }; });
    const drops = Array.from({ length: Math.round(n * 3.2) }, (_, i) => ({ x: seeded(i + 60) * W, r: 6 + seeded(i + 80) * 15, wait: seeded(i + 100) * .52, v: .8 + seeded(i + 120) * .6 }));
    const pool = (t) => H + 30 - (H * .62 + 60) * ease(clamp((t - .34) / .62)); // where the puddle's surface is
    const sheet = (t) => -40 + (H * .62) * Math.pow(clamp((t - .16) / .8), 2.1);   // and the goop hanging from the top
    function shapes(t) {
      const all = [], part = () => { const q = new Path2D(); all.push(q); return q; }; let p = part(); const top = sheet(t), low = pool(t), s = t * long / 1000;
      p.moveTo(-20, -60); p.lineTo(-20, top);
      drips.forEach((d) => {
        const u = Math.max(0, t - d.wait), r = d.w / 2, tip = Math.max(top + r, top + r + H * 1.15 * d.v * Math.pow(u, 1.75)), f = Math.min((step - d.w) / 2, 18), a = d.x - r, b = d.x + r;
        const fat = r * (1.12 + .1 * Math.sin(s * 9 + d.x));
        p.lineTo(a - f, top); p.quadraticCurveTo(a, top, a, Math.min(top + f, tip - r));
        p.bezierCurveTo(a, tip - r * 2, d.x - fat, tip - r * 1.6, d.x - fat, tip - r * .4);
        p.bezierCurveTo(d.x - fat, tip + r * .75, d.x + fat, tip + r * .75, d.x + fat, tip - r * .4);
        p.bezierCurveTo(d.x + fat, tip - r * 1.6, b, tip - r * 2, b, Math.min(top + f, tip - r));
        p.quadraticCurveTo(b, top, b + f, top);
      });
      p.lineTo(W + 20, top); p.lineTo(W + 20, -60); p.closePath();
      const shine = [];
      for (const d of drops) {
        const u = t - d.wait; if (u < 0) continue;
        const y = -30 + H * d.v * (.55 * u + 2.7 * u * u), r = d.r;
        if (y - r < low) { // still falling: a drop with a tail
          p = part(); p.moveTo(d.x, y - r * 2.5); p.bezierCurveTo(d.x + r * .3, y - r * 1.3, d.x + r, y - r * .8, d.x + r, y); p.arc(d.x, y, r, 0, Math.PI); p.bezierCurveTo(d.x - r, y - r * .8, d.x - r * .3, y - r * 1.3, d.x, y - r * 2.5); p.closePath();
          shine.push([d.x - r * .36, y - r * .1, r * .24]);
        }
      }
      if (low < H + 24) {
        p = part(); p.moveTo(-20, H + 60);
        for (let x = -20; x <= W + 20; x += 10) p.lineTo(x, low + Math.sin(x * .021 + s * 9) * 9 + Math.sin(x * .047 - s * 13) * 5);
        p.lineTo(W + 20, H + 60); p.closePath();
      }
      drips.forEach((d) => { const u = Math.max(0, t - d.wait), r = d.w / 2, tip = top + r + H * 1.15 * d.v * Math.pow(u, 1.75); if (tip < low + 20) shine.push([d.x - r * .5, tip - r * .5, r * .2]); });
      return [all, shine];
    }
    return play(long, (t) => {
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      if (t >= 1) { g.fillStyle = color; g.fillRect(0, 0, W, H); return; }
      const [all, shine] = shapes(t);
      // The outline first, twice as wide, then the yellow over it: shapes that touch melt into one.
      g.lineJoin = 'round'; g.strokeStyle = ink; g.lineWidth = line * 2; all.forEach((p) => g.stroke(p)); g.fillStyle = color; all.forEach((p) => g.fill(p));
      g.fillStyle = '#FFF4DF'; g.globalAlpha = .85 * clamp((1 - t) * 6);
      for (const [x, y, r] of shine) { g.beginPath(); g.ellipse(x, y, r * .8, r * 1.5, .35, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    });
  }

  // Darkroom: a flash, and this page is a print on Darkroom's table. It un-develops, the lamp goes out; there the lamp comes on and a print develops.
  function print({ color, shade, wood }, at) {
    const W = innerWidth, H = innerHeight, y = scrollY, side = Math.min(W - 40, H * .62, 520), pad = side * .055, foot = side * .2;
    const left = (W - side) / 2, up = Math.max(pad + 8, Math.min(H - side - foot - 8, at.y - side / 2));
    const old = [html.style.cssText, body.style.cssText];
    undo = () => { [html.style.cssText, body.style.cssText] = old; body.getAnimations().forEach((a) => a.cancel()); scrollTo({ top: y, behavior: 'instant' }); };
    const sky = getComputedStyle(body).backgroundColor;
    add('div', `z-index:-2;background:${color}`);
    const table = add('div', `z-index:-2;background:url(${wood}) center top/cover`);
    add('div', `z-index:-1;background:${shade}`);
    html.style.background = color;
    body.style.cssText = `position:fixed;inset:0;margin:0;height:100%;overflow:hidden;background:${sky};will-change:transform,filter;filter:drop-shadow(0 0 0 #0000)`;
    body.scrollTop = y;
    const frame = add('div', `position:absolute;z-index:50;inset:auto;box-sizing:content-box;left:${left - pad}px;top:${y + up - pad}px;width:${side}px;height:${side}px;border:solid #F3EEE6;border-width:${pad}px ${pad}px ${foot}px;opacity:0`, body);
    const flash = add('div', 'z-index:99;background:#fff');
    const size = Math.min(1, 150 / side + .28), cx = left + side / 2, cy = up + (side + foot - pad) / 2;
    const cut = `inset(${up - pad}px ${W - left - side - pad}px ${H - up - side - foot}px ${left - pad}px)`;
    const there = `translate(${W / 2 - cx}px, ${H * .36 - cy}px) rotate(-3deg) scale(${size})`;
    body.style.transformOrigin = `${cx}px ${cy}px`;
    body.animate([{ clipPath: 'inset(0)', transform: 'none', offset: 0 }, { clipPath: cut, transform: 'none', offset: .16, easing: 'cubic-bezier(.3,1.35,.5,1)' }, { clipPath: cut, transform: there, offset: 1 }], { duration: 620, fill: 'both' });
    return play(1620, (t) => {
      const ms = t * 1620; // the flash; then from 780 the picture goes back into the paper, from 960 the light goes
      flash.style.opacity = ms < 60 ? ms / 60 : clamp(1 - (ms - 60) / 300);
      frame.style.opacity = ms > 60 ? 1 : 0;
      const back = ease(clamp((ms - 780) / 480)), dark = ease(clamp((ms - 960) / 480)), gone = ease(clamp((ms - 1240) / 330));
      if (back) body.style.filter = `sepia(${back}) saturate(${1 + back * 1.4}) hue-rotate(${-28 * back}deg) brightness(${1 - .8 * back})`;
      table.style.opacity = 1 - dark; body.style.opacity = 1 - gone;
    });
  }
  const WAYS = { goop, print };

  // Half speed from a third of the way while the app is still loading: the wait is part of the show.
  function play(ms, draw) {
    return new Promise((done) => { let last, t = 0; const frame = (now) => { if (!busy) return; t = Math.min(1, t + (now - (last ?? now)) / ms * (loaded || t < .35 ? 1 : .5)); last = now; draw(t); if (t < 1) requestAnimationFrame(frame); else done(); }; requestAnimationFrame(frame); });
  }
  function reset() {
    clearTimeout(giveUp); busy = false; made.forEach((e) => e.remove()); made = [];
    if (undo) undo(); undo = null; html.classList.remove('going');
    if (theme.dataset.was) { theme.content = theme.dataset.was; delete theme.dataset.was; }
  }
  addEventListener('pageshow', (e) => { if (e.persisted) reset(); }); // back again: the page as it was
  addEventListener('keydown', (e) => { if (busy && e.key === 'Escape') { window.stop(); reset(); } });

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-way]');
    if (busy && e.target.closest?.('a')) { e.preventDefault(); return; }
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm.matches) return;
    const look = { ...JSON.parse(a.dataset.way), ...fresh[a.href] }, way = WAYS[look.way];
    if (!way) return;
    e.preventDefault(); busy = true; html.classList.add('going');
    const b = a.getBoundingClientRect(), go = () => { giveUp = setTimeout(reset, 12000); location.assign(a.href); };
    theme.dataset.was = theme.content; theme.content = look.color;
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
