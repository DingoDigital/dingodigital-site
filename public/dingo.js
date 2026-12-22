// The dingo looks where you point, blinks now and then, and ducks when tapped.
const dingo = document.querySelector('.dingo'), eyes = document.getElementById('eyes');
const still = matchMedia('(prefers-reduced-motion: reduce)');
addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { passive: true });
function look(x, y) {
  const b = dingo.getBoundingClientRect(), reach = b.width * 0.35;
  const dx = x - (b.left + b.width / 2);
  eyes.setAttribute('transform', `translate(${dx < -reach ? -1 : dx > reach ? 1 : 0} 0)`);
}
function blink() {
  dingo.classList.add('blink');
  setTimeout(() => dingo.classList.remove('blink'), 140);
}
(function again() { setTimeout(() => { if (!document.hidden && !still.matches) blink(); again(); }, 2600 + Math.random() * 4200); })();
dingo.addEventListener('click', () => {
  if (still.matches) return blink();
  dingo.classList.add('duck');
  setTimeout(() => dingo.classList.remove('duck'), 700);
});
