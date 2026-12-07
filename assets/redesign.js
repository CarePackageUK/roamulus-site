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

  // ======== award pass ========

  // ---- Opening: stars, fireflies, and night turning to dawn as you scroll ----
  var sky = $('sky');
  if (sky && hero) {
    var night = $('sky-night'), dawnImg = $('sky-dawn'), skyBtn2 = $('sky-btn');
    var dawnBase = 0, scrollDawn = 0;
    var paintSky = function () {
      var d = Math.max(dawnBase, scrollDawn);
      night.style.opacity = (1 - d).toFixed(3); dawnImg.style.opacity = d.toFixed(3);
      sky.style.opacity = (1 - d).toFixed(3);
    };
    if (skyBtn2) {
      skyBtn2.replaceWith(skyBtn2 = skyBtn2.cloneNode(true));
      skyBtn2.addEventListener('click', function () {
        dawnBase = skyBtn2.getAttribute('aria-pressed') === 'true' ? 0 : 1;
        if (!dawnBase) scrollDawn = 0;
        skyBtn2.setAttribute('aria-pressed', dawnBase ? 'true' : 'false');
        skyBtn2.querySelector('#sky-label').textContent = dawnBase ? 'Back to night' : 'Wake up at dawn';
        paintSky();
      });
    }
    if (!still) {
      window.addEventListener('scroll', raf(function () {
        var h = hero.offsetHeight;
        scrollDawn = Math.min(1, Math.max(0, window.scrollY / (h * 0.75)));
        if (scrollDawn > 0.98 && dawnBase === 0) { /* keep the button honest */ }
        paintSky();
      }), { passive: true });

      var ctx = sky.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var stars = [], flies = [], live = true, t0 = performance.now();
      var size = function () {
        W = sky.clientWidth; H = sky.clientHeight;
        sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.round(W * H / 9000);
        stars = []; for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.pow(Math.random(), 1.6) * H * 0.42, r: Math.random() * 1.2 + 0.25, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.6 });
        flies = []; for (var j = 0; j < Math.round(W / 60); j++) flies.push({ x: W * (0.15 + Math.random() * 0.7), y: H * (0.55 + Math.random() * 0.35), a: Math.random() * 6.28, v: 0.15 + Math.random() * 0.35, p: Math.random() * 6.28 });
      };
      size(); window.addEventListener('resize', size);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { live = es[0].isIntersecting; if (live) requestAnimationFrame(tick); }).observe(hero);
      var shoot = null;
      var tick = function (now) {
        if (!live || document.hidden) return;
        var t = (now - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i], tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p);
          ctx.globalAlpha = tw * (1 - s.y / (H * 0.5)) * 0.9;
          ctx.fillStyle = '#fff8e8'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
        }
        // a shooting star now and then
        if (!shoot && Math.random() < 0.003) shoot = { x: W * (0.3 + Math.random() * 0.6), y: H * Math.random() * 0.2, life: 0 };
        if (shoot) {
          shoot.life += 0.02; var L = shoot.life, sx = shoot.x - L * 260, sy = shoot.y + L * 110;
          var g = ctx.createLinearGradient(sx, sy, sx + 90, sy - 38);
          g.addColorStop(0, 'rgba(255,248,232,' + (1 - L) + ')'); g.addColorStop(1, 'rgba(255,248,232,0)');
          ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 90, sy - 38); ctx.stroke();
          if (L >= 1) shoot = null;
        }
        // fireflies around the camp
        for (var j = 0; j < flies.length; j++) {
          var f = flies[j];
          f.a += (Math.random() - 0.5) * 0.25; f.x += Math.cos(f.a) * f.v; f.y += Math.sin(f.a) * f.v * 0.6;
          if (f.x < W * 0.08 || f.x > W * 0.92) f.a = Math.PI - f.a;
          if (f.y < H * 0.5 || f.y > H * 0.95) f.a = -f.a;
          var glowA = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + f.p));
          var rg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9);
          rg.addColorStop(0, 'rgba(246,200,118,' + (0.9 * glowA) + ')'); rg.addColorStop(1, 'rgba(246,200,118,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(f.x, f.y, 9, 0, 6.283); ctx.fill();
        }
        requestAnimationFrame(tick);
      };
      document.addEventListener('visibilitychange', function () { if (!document.hidden && live) requestAnimationFrame(tick); });
      requestAnimationFrame(tick);
    }
  }

  // ---- The Roman road: progress down the side of the page ----
  if (!document.querySelector('.via')) {
    var via = document.createElement('div'); via.className = 'via'; via.setAttribute('aria-hidden', 'true');
    via.appendChild(document.createElement('i'));
    var marks = ['I', 'II', 'III', 'IV', 'V'].map(function (n, k) { var b = document.createElement('b'); b.textContent = n; b.style.top = (k * 25) + '%'; via.appendChild(b); return b; });
    document.body.appendChild(via);
    var road = raf(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight, p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      via.style.setProperty('--p', p.toFixed(4));
      marks.forEach(function (b, k) { b.classList.toggle('on', p >= k * 0.25 - 0.001); });
    });
    window.addEventListener('scroll', road, { passive: true }); window.addEventListener('resize', road); road();
  }

  // ---- Words light up as you read ----
  if (!still) document.querySelectorAll('.scrub').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.textContent = '';
    var spans = words.map(function (w, k) { var s = document.createElement('span'); s.className = 'w'; s.textContent = w; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); if (k < words.length - 1) el.appendChild(document.createTextNode(' ')); return s; });
    var light = raf(function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55 + r.height * 0.4)));
      var n = Math.round(p * spans.length);
      spans.forEach(function (s, k) { s.classList.toggle('lit', k < n); });
    });
    window.addEventListener('scroll', light, { passive: true }); light();
  });

  // ---- Drifting words speed up and lean with your scrolling ----
  var rows = document.querySelectorAll('.drift, .driftR');
  if (rows.length && !still && document.body.getAnimations) {
    var lastY = window.scrollY, vel = 0, spinning = false;
    var spin = function () {
      vel *= 0.92;
      rows.forEach(function (row) {
        var rate = 1 + Math.min(6, Math.abs(vel) * 0.08);
        row.getAnimations().forEach(function (a) { a.playbackRate = vel < -2 ? -rate : rate; });
        row.parentNode.style.transform = 'skewX(' + Math.max(-8, Math.min(8, -vel * 0.12)).toFixed(2) + 'deg)';
      });
      if (Math.abs(vel) > 0.05) requestAnimationFrame(spin); else spinning = false;
    };
    rows.forEach(function (r) { r.parentNode.classList.add('lean'); });
    window.addEventListener('scroll', function () {
      var y = window.scrollY; vel = vel * 0.6 + (y - lastY) * 0.4; lastY = y;
      if (!spinning) { spinning = true; requestAnimationFrame(spin); }
    }, { passive: true });
  }

  // ---- Lantern cursor and magnetic gold buttons (mouse only) ----
  if (fine && !still) {
    var dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'lantern'; ring.className = 'lantern-ring';
    document.body.appendChild(ring); document.body.appendChild(dot);
    var mx = -100, my = -100, rx = -100, ry = -100, moving = false;
    var follow = function () {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) requestAnimationFrame(follow); else moving = false;
    };
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; document.body.classList.add('lantern-on');
      document.body.classList.toggle('lantern-hot', !!e.target.closest('a, button'));
      if (!moving) { moving = true; requestAnimationFrame(follow); }
    });
    document.addEventListener('pointerleave', function () { document.body.classList.remove('lantern-on'); });
    document.querySelectorAll('.gbtn:not(.dock)').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        b.style.transform = 'translate(' + (x * 0.22).toFixed(1) + 'px,' + (y * 0.3 - 2).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  // ---- Trips ----
  var cards = $('trip-cards');
  if (!cards) return;
  var T = [
    { region: 'Scottish Highlands', name: 'North Coast 500', days: '7–10 days', season: 'May–Sept', distance: 'About 516 miles', loop: true,
      intro: 'A loop from Inverness round the far north of Scotland: mountains, white beaches and single-track roads with the sea beside you.',
      tip: 'Much of the west is single-track with passing places. Pull in to let traffic by, and never park in a passing place overnight.',
      stops: [
        ['Inverness', 55.3, 75.6, 'Start and finish. Stock up here: big supermarkets get scarce once you head west.'],
        ['Applecross', 16.7, 77.7, 'The Bealach na Bà pass climbs steeply with hairpins and is not advised for large motorhomes. Take the coast road round by Shieldaig instead.'],
        ['Torridon', 24.0, 72.5, 'Some of the wildest mountains in Scotland, with Liathach and Beinn Eighe above the glen.'],
        ['Ullapool', 32.5, 56.5, 'A harbour village that makes a good rest day.'],
        ['Durness', 42.6, 25.8, 'Smoo Cave and white-sand beaches at the far north-west.'],
        ['John o’ Groats', 83.3, 22.3, 'The north-east corner, with the sea stacks at Duncansby Head close by.'],
        ['Dunrobin Castle', 62.0, 52.6, 'A fairy-tale castle by the sea near Golspie on the east coast.'] ] },
    { region: 'South West England', name: 'Cornwall’s Atlantic coast', days: '5–7 days', season: 'Apr–Jun, Sept', distance: 'Lupa works it out',
      intro: 'Surf beaches, harbour towns and cliffs from Tintagel down to the very tip of Britain.',
      tip: 'Cornish lanes are narrow and high-hedged. Add your van’s width in Roamulus and book summer pitches early.',
      stops: [
        ['Tintagel', 77.6, 18.6, 'Clifftop castle ruins tied to the legend of King Arthur.'],
        ['Padstow', 66.8, 29.4, 'A busy fishing harbour on the Camel estuary.'],
        ['St Ives', 35.9, 59.0, 'Bright beaches, galleries and that famous light.'],
        ['Land’s End', 22.4, 72.0, 'The western tip of mainland England.'],
        ['The Lizard', 51.5, 81.4, 'The most southerly point of mainland Britain.'] ] },
    { region: 'Wales', name: 'Cardigan Bay to Eryri', days: '6–8 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Up the Welsh coast from colourful Aberaeron to the Llŷn Peninsula and the mountains of Eryri.',
      tip: 'Some mountain passes in Eryri are steep and narrow. Roamulus warns you when a road does not suit your van.',
      stops: [
        ['Aberaeron', 50.4, 82.6, 'A harbour town of painted Georgian houses.'],
        ['Aberystwyth', 57.1, 71.8, 'Seafront, pier and a cliff railway.'],
        ['Barmouth', 58.2, 52.5, 'Long sandy beach and a wooden bridge over the estuary.'],
        ['Aberdaron', 33.2, 47.3, 'A fishing village at the end of the Llŷn Peninsula.'],
        ['Llanberis', 55.3, 27.6, 'Base for Yr Wyddfa (Snowdon) and its mountain railway.'],
        ['Conwy', 66.8, 17.4, 'A walled town with a medieval castle on the estuary.'] ] },
    { region: 'France · by ferry', name: 'Normandy and Brittany', days: '8–12 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Over the Channel to the D-Day coast, Mont-Saint-Michel and the pink rocks of northern Brittany.',
      tip: 'France has aires for motorhomes all over. Check the Crit’Air rules before driving into big cities. Lupa works the ferry check-in into your day.',
      stops: [
        ['Caen', 83.8, 44.1, 'Ferry port for crossings from Portsmouth, and a fine city to start.'],
        ['D-Day beaches', 72.7, 37.8, 'The Normandy landing beaches and their memorials.'],
        ['Bayeux', 76.6, 41.0, 'Home of the Bayeux Tapestry.'],
        ['Mont-Saint-Michel', 59.0, 62.2, 'The abbey on its tidal island.'],
        ['Saint-Malo', 47.8, 61.7, 'A walled port city on the Emerald Coast.'],
        ['Pink Granite Coast', 16.2, 55.7, 'Rose-coloured rocks around Ploumanac’h.'] ] }
  ];
  var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var slugs = ['nc500', 'cornwall', 'wales', 'normandy'];
  var seas = [['Atlantic Ocean', 6, 12], ['Celtic Sea', 6, 10], ['Cardigan Bay', 22, 70], ['La Manche', 36, 20]];
  var lands = null;
  var paintLand = function () {
    if (!lands) return;
    var d = lands[slugs[state.trip]] || '';
    $('land').setAttribute('d', d); $('land-glow').setAttribute('d', d);
    var sea = seas[state.trip], txt = $('sea');
    txt.textContent = sea[0]; txt.setAttribute('x', sea[1]); txt.setAttribute('y', sea[2]);
  };
  fetch((document.querySelector('link[rel=stylesheet][href*="redesign.css"]').getAttribute('href') || '').replace('redesign.css', 'trip-maps.json'))
    .then(function (r) { return r.json(); }).then(function (j) { lands = j; paintLand(); }).catch(function () {});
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
    if (draw) { vanT = 0; paintLand(); }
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
  // a little van drives the route
  var van = $('van'), vanLive = true, vanT = 0, vanLast = 0;
  if (van && !still) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vanLive = es[0].isIntersecting; if (vanLive) requestAnimationFrame(drive); }).observe($('trip-map'));
    var drive = function (now) {
      if (!vanLive || document.hidden) return;
      var path = $('route-line'), len = path.getTotalLength ? path.getTotalLength() : 0;
      if (len) {
        var dt = vanLast ? Math.min(64, now - vanLast) : 16; vanLast = now;
        vanT = (vanT + dt * 0.012) % len;
        var p = path.getPointAtLength(vanT), q = path.getPointAtLength(Math.min(len, vanT + 1.2));
        var dx = q.x - p.x, dy = q.y - p.y;
        van.classList.toggle('left', dx < -0.05);
        var tilt = Math.max(-18, Math.min(18, Math.atan2(dy, Math.abs(dx) + 0.001) * 57.3 * 0.5)) * (dx < 0 ? -1 : 1);
        var box = $('trip-map');
        van.style.transform = 'translate3d(' + (p.x / 100 * box.clientWidth).toFixed(1) + 'px,' + (p.y / 100 * box.clientHeight).toFixed(1) + 'px,0) rotate(' + tilt.toFixed(1) + 'deg)';
      }
      requestAnimationFrame(drive);
    };
    document.addEventListener('visibilitychange', function () { vanLast = 0; if (!document.hidden && vanLive) requestAnimationFrame(drive); });
    requestAnimationFrame(drive);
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
