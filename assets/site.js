// Roamulus: drives the loader, the 3D opening, the captions and the moving type from the scroll position.
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const roman = n => { const m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
const romanC = n => { if (n >= 100) return 'C'; const t = [[90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s || 'I'; };

function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

const loader = $('#loader'), ring = $('#loader-ring'), num = $('#loader-num');
let shown = 0, goal = 0, loaded = false;
function tickLoader() {
  shown += (goal - shown) * .12; if (goal - shown < .5) shown = goal;
  ring.style.strokeDashoffset = String(339.3 * (1 - shown / 100)); num.textContent = romanC(Math.max(1, Math.round(shown)));
  if (loaded && shown >= 100) { loader.classList.add('done'); return; }
  requestAnimationFrame(tickLoader);
}

let world = null;
const FILM = { count: 120, src: i => `/assets/film/${innerWidth / innerHeight < .9 ? 'm' : 'd'}/${String(i + 1).padStart(3, '0')}.webp` };
async function start() {
  if (still) { root.classList.add('still-mode'); return; }
  requestAnimationFrame(tickLoader);
  goal = 20;
  try {
    const { createFilm } = await import('./film.js');
    world = createFilm($('#world'), { ...FILM, onProgress: f => { goal = 20 + f * 80; } });
    await world.ready;
  } catch (e) {
    console.warn('Opening film unavailable', e); root.classList.add('still-mode');
  }
  goal = 100; loaded = true;
  setTimeout(() => loader.classList.add('done'), 6000); // never hold anyone at the door
  onScroll();
}

// ---------- scroll ----------
const journey = $('#journey'), beats = $$('.beat'), frame = $('.frame'), mile = $('#mile'), mileBox = $('.frame-mile'), hint = $('.scroll-hint');
const rows = $$('[data-drift]'), shots = $$('.shot');
let ticking = false;
function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
function update() {
  ticking = false;
  const vh = innerHeight, y = scrollY;
  // the journey
  const jr = journey.getBoundingClientRect();
  const span = journey.offsetHeight - vh, p = Math.min(1, Math.max(0, -jr.top / span));
  const inJourney = jr.bottom > 0;
  if (world) { world.setProgress(p); inJourney ? world.resume() : world.pause(); }
  if (!root.classList.contains('still-mode')) {
    const n = beats.length, seg = 1 / n;
    beats.forEach((b, i) => {
      const a = i ? i * seg + .015 : -1, z = i === n - 1 ? 1.01 : (i + 1) * seg - .03;
      b.classList.toggle('on', inJourney && jr.bottom > vh * .4 && p >= a && p < z);
    });
  }
  hint?.classList.toggle('gone', p > .03);
  frame.classList.toggle('solid', jr.bottom < 80);
  // milestones I–X down the whole page
  const total = document.documentElement.scrollHeight - vh, whole = total > 0 ? y / total : 0;
  mile.textContent = roman(1 + Math.min(9, Math.floor(whole * 10)));
  mileBox.classList.toggle('gone', whole > .97);
  if (still) return;
  // big type drifts sideways as it passes
  if (innerWidth > 820) for (const r of rows) {
    const b = r.getBoundingClientRect(); if (b.bottom < -200 || b.top > vh + 200) continue;
    const k = (b.top + b.height / 2) / vh - .5; r.style.transform = `translate3d(${(k * Number(r.dataset.drift) * 9).toFixed(2)}vw,0,0)`;
  }
  // screens float at different speeds
  if (innerWidth > 820) for (const s of shots) {
    const b = s.getBoundingClientRect(); if (b.bottom < -300 || b.top > vh + 300) continue;
    const k = (b.top + b.height / 2) - vh / 2; s.style.transform = `translate3d(0,${(k * Number(s.dataset.speed)).toFixed(1)}px,0)`;
  }
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll, { passive: true });
start();
