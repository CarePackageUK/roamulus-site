// Roamulus: the photoreal opening. A filmed scene, cut into frames, played by the scroll position.
// Frames load in two passes (every 4th first) so scrolling works right away and sharpens as the rest arrive.
export function createFilm(canvas, { count, src, onProgress } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const frames = new Array(count);
  let target = 0, shown = 0, last = -1, running = true, w = 0, h = 0;

  function load(i) {
    return new Promise(res => {
      if (frames[i]) return res();
      const im = new Image(); im.decoding = 'async'; im.src = src(i);
      im.onload = () => { frames[i] = im; res(); }; im.onerror = () => res();
    });
  }
  async function loadAll() {
    const first = [], rest = [];
    for (let i = 0; i < count; i++) (i % 4 === 0 || i === count - 1 ? first : rest).push(i);
    let done = 0; const tick = () => onProgress?.(++done / first.length);
    await Promise.all(first.map(i => load(i).then(tick)));
    (async () => { for (let i = 0; i < rest.length; i += 8) await Promise.all(rest.slice(i, i + 8).map(load)); })();
  }
  function nearest(i) { // the closest frame that has arrived
    for (let d = 0; d < count; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; }
    return null;
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
    const nw = Math.round(r.width * dpr), nh = Math.round(r.height * dpr);
    if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; last = -1; }
  }
  function draw(i) {
    const im = nearest(i); if (!im) return;
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  function frame() {
    if (!running) return; requestAnimationFrame(frame);
    resize();
    shown += (target - shown) * .14;
    const i = Math.round(shown * (count - 1));
    if (i !== last || last === -1) { draw(i); last = i; }
  }
  const ready = loadAll();
  requestAnimationFrame(frame);
  return {
    ready,
    setProgress(t) { target = Math.min(1, Math.max(0, t)); },
    pause() { running = false; },
    resume() { if (!running) { running = true; last = -1; requestAnimationFrame(frame); } },
  };
}
