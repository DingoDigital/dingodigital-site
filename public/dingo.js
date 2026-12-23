// The dingo looks where you point, blinks now and then, and howls when tapped: day turns to night, or back.
const root = document.documentElement, dingo = document.querySelector('.dingo'), eyes = document.getElementById('eyes');
const gaze = document.querySelector('.gaze'), pupils = document.querySelector('.pupils'), theme = document.querySelector('meta[name=theme-color]');
const still = matchMedia('(prefers-reduced-motion: reduce)'), wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Looking: one pixel each way, for the dingo and for whoever is down there at night.
let at = null, asked = false;
const side = (d, reach) => (d < -reach ? -1 : d > reach ? 1 : 0);
function look(x, y) {
  at = [x, y];
  if (!asked) { asked = true; requestAnimationFrame(turn); }
}
function turn() {
  asked = false;
  const b = dingo.getBoundingClientRect(), g = gaze.getBoundingClientRect(), [x, y] = at;
  if (b.bottom > 0) {
    eyes.setAttribute('transform', `translate(0 ${side(y - b.top - b.height * 0.42, b.height * 0.6)})`);
    document.getElementById('pupils').setAttribute('transform', `translate(${side(x - b.left - b.width / 2, b.width * 0.35)} 0)`);
  }
  if (g.top < innerHeight) pupils.setAttribute('transform', `translate(${side(x - g.left - g.width / 2, g.width * 0.4)} 0)`);
}
addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { passive: true });
addEventListener('focusin', (e) => { if (e.target !== dingo) { const b = e.target.getBoundingClientRect(); look(b.left + b.width / 2, b.top + b.height / 2); } });

const pose = (p) => { if (p) dingo.dataset.pose = p; else delete dingo.dataset.pose; };
let howling = false, onScreen = true;
async function blink() {
  dingo.classList.add('blink'); await wait(140); dingo.classList.remove('blink');
}
(async function idle() {
  for (;;) { await wait(2600 + Math.random() * 4200); if (!document.hidden && onScreen && !howling && !still.matches) blink(); }
})();

// A small breath in: something is about to come out of him.
async function yip() {
  if (howling || still.matches || dingo.dataset.pose) return;
  pose('breath'); await wait(260); if (!howling) pose();
}
let known; try { known = localStorage.sky; } catch { /* then he shows it every time */ }
if (!known) setTimeout(() => { if (onScreen) yip(); }, 2500);
dingo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') yip(); });

const isNight = () => root.dataset.sky === 'night';
function settle(sky) {
  root.dataset.sky = sky;
  delete root.dataset.dusk;
  dingo.setAttribute('aria-pressed', sky === 'night');
  theme.content = sky === 'night' ? '#1E1230' : '#A9C6EE';
}
async function howl() {
  if (howling) return;
  howling = true;
  const to = isNight() ? 'day' : 'night';
  try { localStorage.sky = to; } catch { /* private window: it just isn't remembered */ }
  if (still.matches) settle(to);
  else {
    pose('breath'); await wait(130);
    pose('howl'); await wait(200);
    for (const f of to === 'night' ? [1, 2, 3] : [3, 2, 1]) { root.dataset.dusk = f; await wait(100); }
    settle(to); await wait(to === 'night' ? 900 : 620); // until the moon is up
    pose('breath'); await wait(120);
    pose();
    if (to === 'night') { const m = document.querySelector('.moon').getBoundingClientRect(); if (m.width) look(m.left + m.width / 2, m.top + m.height / 2); }
  }
  howling = false;
}
dingo.addEventListener('click', howl);
dingo.setAttribute('aria-pressed', isNight());
dingo.disabled = false;

// King falls over: when you point at the row, press it, or first see it.
const king = document.querySelector('.king'), row = king.closest('li');
const topple = () => { if (!still.matches) row.classList.add('tip'); };
king.addEventListener('animationend', () => row.classList.remove('tip'));
row.addEventListener('pointerenter', topple);
row.addEventListener('pointerdown', topple);
row.addEventListener('focusin', topple);

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(dingo);
  const once = (el, then, pause) => {
    let t; const o = new IntersectionObserver(([e]) => { clearTimeout(t); if (e.isIntersecting) t = setTimeout(() => { o.disconnect(); then(); }, pause); }, { threshold: 1 });
    o.observe(el);
  };
  once(king, topple, 700);
  gaze.classList.add('shut');
  // Watched through its parent: a shut eye has no height to see.
  new IntersectionObserver(([e]) => { if (e.isIntersecting) setTimeout(() => gaze.classList.remove('shut'), 500); else gaze.classList.add('shut'); }, { threshold: 0.6 }).observe(gaze.closest('footer'));
}
