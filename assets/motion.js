// Roamulus: site-wide motion, on every page. Weighted scrolling (Lenis, vendored in assets/vendor)
// and headings, copy and cards rising into place as they arrive. Styles are in motion.css.
const root = document.documentElement;
window.__rm = true; // tells the inline failsafe in each page's <head> that this script started

if (matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('no-motion');
else { try { reveals(); } catch (e) { console.warn('Reveals unavailable', e); root.classList.add('no-motion'); } smooth(); }

function reveals() {
  // big type: wrap the contents so they can slide up from behind the line's own edge
  for (const el of document.querySelectorAll('[data-rise]')) {
    const inner = document.createElement('span'); inner.className = 'rise-i';
    while (el.firstChild) inner.append(el.firstChild);
    el.append(inner); el.classList.add('rise-set');
  }
  const items = [...document.querySelectorAll('[data-rv],[data-rise]')];
  // anything already scrolled past (a reload halfway down, a #link) is simply there
  for (const el of items) if (el.getBoundingClientRect().bottom < 0) el.classList.add('in', 'rv-skip');
  const io = new IntersectionObserver(entries => {
    const arrived = entries.filter(e => e.isIntersecting).map(e => e.target)
      .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    arrived.forEach((el, i) => { // things arriving together follow one another
      el.style.setProperty('--d', `${Math.min(i, 8) * .09}s`);
      el.classList.add('in'); io.unobserve(el);
    });
  });
  for (const el of items) if (!el.classList.contains('in')) io.observe(el);
}

async function smooth() {
  try {
    const { default: Lenis } = await import('./vendor/lenis.mjs');
    new Lenis({ autoRaf: true, anchors: true, lerp: .1 }); // touch scrolling stays native
  } catch (e) { console.warn('Smooth scrolling unavailable', e); }
}
