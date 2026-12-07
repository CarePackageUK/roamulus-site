// roamulus.com redesign: the bits that move. No libraries.
(function () {
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var raf = function (fn) { var queued = false; return function (e) { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; fn(e); }); }; };

  // ---- Header: solid once you scroll, phone menu ----
  var top = $('top'), dock = document.querySelector('.dock'), hero = $('hero');
  var onScroll = raf(function () {
    var y = window.scrollY;
    if (top) top.classList.toggle('solid', y > 24 || top.classList.contains('open'));
    if (dock) dock.classList.toggle('show', y > (hero ? hero.offsetHeight * 0.8 : 500) && (window.innerHeight + y) < document.documentElement.scrollHeight - 120);
    if (heroMedia && !still && y < window.innerHeight * 1.2) heroMedia.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
  });
  var heroMedia = $('hero-media');
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var menuBtn = document.querySelector('.menu-btn');
  if (menuBtn && top) {
    var setMenu = function (open) {
      top.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.querySelector('.menu-word').textContent = open ? 'Close' : 'Menu';
      onScroll();
      if (open) { var first = $('nav').querySelector('a'); if (first) first.focus(); }
    };
    menuBtn.addEventListener('click', function () { setMenu(!top.classList.contains('open')); });
    $('nav').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 860 && top.classList.contains('open')) setMenu(false); });
  }

  // ---- Reveals where the browser has no scroll timelines (Safari, iPhone) ----
  if (!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()')) && 'IntersectionObserver' in window && !still) {
    document.documentElement.classList.add('io');
    var revealer = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { revealer.observe(el); });
  }

  // ---- Home: night / dawn ----
  var skyBtn = $('sky-btn');
  if (skyBtn) {
    skyBtn.addEventListener('click', function () {
      var dawn = skyBtn.getAttribute('aria-pressed') !== 'true';
      skyBtn.setAttribute('aria-pressed', dawn ? 'true' : 'false');
      $('sky-night').style.opacity = dawn ? 0 : 1;
      $('sky-dawn').style.opacity = dawn ? 1 : 0;
      $('sky-label').textContent = dawn ? 'Back to night' : 'Wake up at dawn';
    });
  }

  // ---- Home: lantern glow follows the pointer ----
  var glow = $('glow');
  if (hero && glow && !still && fine) {
    hero.addEventListener('pointermove', raf(function (e) {
      var r = hero.getBoundingClientRect();
      var x = Math.round((e.clientX - r.left) / r.width * 100), y = Math.round((e.clientY - r.top) / r.height * 100);
      glow.style.background = 'radial-gradient(420px circle at ' + x + '% ' + y + '%, rgba(240,184,89,.18), transparent 70%)';
    }));
  }

  // ---- Home: the five milestones ----
  var steps = document.querySelectorAll('#steps .step');
  if (steps.length) {
    var cur = 0, auto = !still, visible = false, timer = 0, shot = $('step-shot'), num = $('step-num');
    steps.forEach(function (b) { var im = new Image(); im.src = b.dataset.shot; });
    var arm = function () {
      clearTimeout(timer);
      steps.forEach(function (b) { b.classList.remove('timing'); });
      if (!auto || !visible) return;
      void steps[cur].offsetWidth;
      steps[cur].classList.add('timing');
      timer = setTimeout(function () { if (!document.hidden) show((cur + 1) % steps.length); else arm(); }, 5000);
    };
    var show = function (i) {
      cur = i;
      steps.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      num.textContent = steps[i].dataset.num;
      if (still) { shot.src = steps[i].dataset.shot; shot.alt = steps[i].dataset.alt; }
      else {
        shot.classList.add('swap');
        setTimeout(function () { shot.src = steps[i].dataset.shot; shot.alt = steps[i].dataset.alt; shot.classList.remove('swap'); }, 220);
      }
      arm();
    };
    steps.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; show(i); }); });
    $('steps').addEventListener('keydown', function (e) {
      var k = e.key, n = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 0;
      if (!n) return;
      e.preventDefault(); auto = false;
      var i = (cur + n + steps.length) % steps.length; show(i); steps[i].focus();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; arm(); }, { threshold: 0.35 }).observe($('route'));
    }
    show(0);
  }

  // ---- Cards lean toward the pointer ----
  if (fine && !still) {
    document.querySelectorAll('.lift').forEach(function (c) {
      c.classList.add('tiltable');
      c.addEventListener('pointermove', raf(function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = 'perspective(900px) translateY(-8px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg)';
      }));
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
  }

  // ---- Home: Pro price switch ----
  var seg = document.querySelectorAll('.seg button');
  if (seg.length) {
    var pick = function (b) {
      seg.forEach(function (o) { o.setAttribute('aria-checked', o === b ? 'true' : 'false'); o.tabIndex = o === b ? 0 : -1; });
      var price = $('pro-price');
      price.classList.add('swap');
      setTimeout(function () {
        price.textContent = b.dataset.price; $('pro-unit').textContent = b.dataset.unit;
        $('pro-badge').textContent = b.dataset.badge; $('pro-note').textContent = b.dataset.note;
        price.classList.remove('swap');
      }, still ? 0 : 160);
    };
    seg.forEach(function (b, i) {
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!n) return; e.preventDefault();
        var o = seg[(i + n + seg.length) % seg.length]; pick(o); o.focus();
      });
    });
  }

  // ---- Features: questions open and close ----
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var open = q.getAttribute('aria-expanded') !== 'true';
      document.querySelectorAll('.faq-q').forEach(function (o) {
        o.setAttribute('aria-expanded', 'false');
        o.querySelector('.faq-sign').textContent = '+';
        $(o.getAttribute('aria-controls')).hidden = true;
      });
      if (open) {
        q.setAttribute('aria-expanded', 'true');
        q.querySelector('.faq-sign').textContent = '−';
        $(q.getAttribute('aria-controls')).hidden = false;
      }
    });
  });

  // ---- Features: the chip bar lights up the section you're on ----
  var chipbar = $('chipbar');
  if (chipbar) {
    var chips = chipbar.querySelectorAll('a');
    var setOn = function (id) {
      chips.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('on', on);
        if (on) { a.setAttribute('aria-current', 'location'); var bar = a.parentNode; bar.scrollTo({ left: a.offsetLeft - bar.offsetLeft - 20, behavior: still ? 'auto' : 'smooth' }); }
        else a.removeAttribute('aria-current');
      });
    };
    var secs = []; chips.forEach(function (a) { var el = $(a.getAttribute('href').slice(1)); if (el) secs.push(el); });
    var last = null;
    var spy = raf(function () {
      chipbar.classList.toggle('stuck', chipbar.getBoundingClientRect().top < 100 && window.scrollY > 200);
      var line = window.innerHeight * 0.45, id = '';
      secs.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < line && r.bottom > 0) id = el.id; });
      if (id !== last) { last = id; setOn(id); }
    });
    window.addEventListener('scroll', spy, { passive: true });
    window.addEventListener('resize', spy);
    spy();
  }

  // ---- Trips ----
  var cards = $('trip-cards');
  if (!cards) return;
  var T = [
    { region: 'Scottish Highlands', name: 'North Coast 500', days: '7–10 days', season: 'May–Sept', distance: 'About 516 miles', loop: true,
      intro: 'A loop from Inverness round the far north of Scotland: mountains, white beaches and single-track roads with the sea beside you.',
      tip: 'Much of the west is single-track with passing places. Pull in to let traffic by, and never park in a passing place overnight.',
      stops: [
        ['Inverness', 62, 80, 'Start and finish. Stock up here: big supermarkets get scarce once you head west.'],
        ['Applecross', 18, 64, 'The Bealach na Bà pass climbs steeply with hairpins and is not advised for large motorhomes. Take the coast road round by Shieldaig instead.'],
        ['Torridon', 26, 50, 'Some of the wildest mountains in Scotland, with Liathach and Beinn Eighe above the glen.'],
        ['Ullapool', 30, 34, 'A harbour village that makes a good rest day.'],
        ['Durness', 38, 10, 'Smoo Cave and white-sand beaches at the far north-west.'],
        ['John o’ Groats', 86, 10, 'The north-east corner, with the sea stacks at Duncansby Head close by.'],
        ['Dunrobin Castle', 68, 52, 'A fairy-tale castle by the sea near Golspie on the east coast.'] ] },
    { region: 'South West England', name: 'Cornwall’s Atlantic coast', days: '5–7 days', season: 'Apr–Jun, Sept', distance: 'Lupa works it out',
      intro: 'Surf beaches, harbour towns and cliffs from Tintagel down to the very tip of Britain.',
      tip: 'Cornish lanes are narrow and high-hedged. Add your van’s width in Roamulus and book summer pitches early.',
      stops: [
        ['Tintagel', 76, 18, 'Clifftop castle ruins tied to the legend of King Arthur.'],
        ['Padstow', 60, 32, 'A busy fishing harbour on the Camel estuary.'],
        ['St Ives', 30, 56, 'Bright beaches, galleries and that famous light.'],
        ['Land’s End', 10, 70, 'The western tip of mainland England.'],
        ['The Lizard', 40, 88, 'The most southerly point of mainland Britain.'] ] },
    { region: 'Wales', name: 'Cardigan Bay to Eryri', days: '6–8 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Up the Welsh coast from colourful Aberaeron to the Llŷn Peninsula and the mountains of Eryri.',
      tip: 'Some mountain passes in Eryri are steep and narrow. Roamulus warns you when a road does not suit your van.',
      stops: [
        ['Aberaeron', 52, 88, 'A harbour town of painted Georgian houses.'],
        ['Aberystwyth', 54, 72, 'Seafront, pier and a cliff railway.'],
        ['Barmouth', 46, 52, 'Long sandy beach and a wooden bridge over the estuary.'],
        ['Aberdaron', 12, 40, 'A fishing village at the end of the Llŷn Peninsula.'],
        ['Llanberis', 46, 26, 'Base for Yr Wyddfa (Snowdon) and its mountain railway.'],
        ['Conwy', 66, 12, 'A walled town with a medieval castle on the estuary.'] ] },
    { region: 'France · by ferry', name: 'Normandy and Brittany', days: '8–12 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Over the Channel to the D-Day coast, Mont-Saint-Michel and the pink rocks of northern Brittany.',
      tip: 'France has aires for motorhomes all over. Check the Crit’Air rules before driving into big cities. Lupa works the ferry check-in into your day.',
      stops: [
        ['Caen', 88, 30, 'Ferry port for crossings from Portsmouth, and a fine city to start.'],
        ['D-Day beaches', 76, 16, 'The Normandy landing beaches and their memorials.'],
        ['Bayeux', 68, 26, 'Home of the Bayeux Tapestry.'],
        ['Mont-Saint-Michel', 56, 58, 'The abbey on its tidal island.'],
        ['Saint-Malo', 42, 50, 'A walled port city on the Emerald Coast.'],
        ['Pink Granite Coast', 14, 36, 'Rose-coloured rocks around Ploumanac’h.'] ] }
  ];
  var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var slugs = ['nc500', 'cornwall', 'wales', 'normandy'];
  var fromHash = slugs.indexOf(location.hash.slice(1));
  var state = { trip: fromHash >= 0 ? fromHash : 0, stop: 0 };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  T.forEach(function (t, i) {
    var b = el('button', 'trip-card card'); b.type = 'button';
    b.appendChild(el('span', 't-region', t.region));
    b.appendChild(el('span', 't-name', t.name));
    b.appendChild(el('span', 't-sub', t.days + ' · ' + t.season));
    b.addEventListener('click', function () { if (state.trip === i) return; state.trip = i; state.stop = 0; render(true); if (history.replaceState) history.replaceState(null, '', '#' + slugs[i]); });
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    cards.appendChild(b);
  });

  function pathFor(t) {
    var pts = t.stops.map(function (s) { return [s[1], s[2]]; });
    if (t.loop) pts.push(pts[0]);
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ' C' + c1[0].toFixed(1) + ' ' + c1[1].toFixed(1) + ' ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ' ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }

  function render(draw) {
    var t = T[state.trip];
    Array.prototype.forEach.call(cards.children, function (b, i) { b.setAttribute('aria-pressed', i === state.trip ? 'true' : 'false'); });
    var d = pathFor(t);
    var g = $('route-glow');
    g.setAttribute('d', d); $('route-line').setAttribute('d', d);
    if (draw && !still && g.getTotalLength) {
      var len = Math.ceil(g.getTotalLength());
      g.classList.remove('draw'); g.style.strokeDasharray = len; g.style.strokeDashoffset = len;
      void g.getBoundingClientRect();
      g.classList.add('draw'); g.style.strokeDashoffset = 0;
    }
    ['region', 'name', 'intro', 'tip', 'days', 'season', 'distance'].forEach(function (k) { $('t-' + k).textContent = t[k]; });

    var pins = $('trip-pins'), list = $('trip-stops');
    pins.textContent = ''; list.textContent = '';
    t.stops.forEach(function (s, i) {
      var on = i === state.stop;
      var pick = function (e) { var kind = e.currentTarget.className.indexOf('pin') >= 0 ? 'pin' : 'stop'; state.stop = i; render(); var n = document.querySelectorAll(kind === 'pin' ? '#trip-pins .pin' : '#trip-stops .stop')[i]; if (n) n.focus({ preventScroll: true }); };

      var p = el('button', 'pin'); p.type = 'button';
      p.style.left = s[1] + '%'; p.style.top = s[2] + '%';
      p.setAttribute('aria-label', s[0]); p.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { var pu = el('span', 'pulse'); pu.setAttribute('aria-hidden', 'true'); p.appendChild(pu); }
      var dot = el('span', 'dot'); dot.setAttribute('aria-hidden', 'true'); p.appendChild(dot);
      var lbl = el('span', 'lbl ' + (s[1] < 60 ? 'r' : 'l'), s[0]); lbl.setAttribute('aria-hidden', 'true'); p.appendChild(lbl);
      p.addEventListener('click', pick);
      pins.appendChild(p);

      var li = el('li'), row = el('button', 'stop'); row.type = 'button';
      row.setAttribute('aria-expanded', on ? 'true' : 'false');
      var top = el('span'); top.style.cssText = 'display:flex;gap:16px;align-items:center';
      top.appendChild(el('span', 's-num', roman[i]));
      var nm = el('span', null, s[0]); nm.style.cssText = 'font-size:21px;font-weight:600'; top.appendChild(nm);
      row.appendChild(top);
      if (on) row.appendChild(el('span', 's-note', s[3]));
      row.addEventListener('click', pick);
      li.appendChild(row); list.appendChild(li);
    });
  }
  // arrow keys move between stops in the list or on the map
  ['trip-stops', 'trip-pins'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!n) return; e.preventDefault();
      var count = T[state.trip].stops.length;
      state.stop = (state.stop + n + count) % count; render();
      var sel = id === 'trip-pins' ? '#trip-pins .pin' : '#trip-stops .stop';
      document.querySelectorAll(sel)[state.stop].focus({ preventScroll: true });
    });
  });
  window.addEventListener('hashchange', function () { var i = slugs.indexOf(location.hash.slice(1)); if (i >= 0 && i !== state.trip) { state.trip = i; state.stop = 0; render(true); } });
  render(true);
})();
