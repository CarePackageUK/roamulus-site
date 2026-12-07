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
  var XY = {"nc500":[[55.3,75.6],[16.7,77.7],[24.0,72.5],[32.5,56.5],[42.6,25.8],[83.3,22.3],[62.0,52.6]],"skye":[[82.2,78.6],[69.5,74.8],[54.5,65.5],[40.4,36.6],[37.6,21.4],[17.8,35.9],[66.5,46.4]],"northumberland":[[64.7,79.4],[57.3,69.7],[66.2,61.9],[61.4,46.8],[56.6,43.1],[50.0,34.7],[33.8,20.6]],"cornwall":[[77.6,18.6],[66.8,29.4],[35.9,59.0],[22.4,72.0],[51.5,81.4]],"wales":[[50.4,82.6],[57.1,71.8],[58.2,52.5],[33.2,47.3],[55.3,27.6],[66.8,17.4]],"causeway":[[76.8,74.0],[82.1,65.1],[75.7,46.4],[72.1,34.7],[59.6,26.1],[51.9,26.0],[49.1,28.3],[17.9,44.2]],"normandy":[[83.8,44.1],[72.7,37.8],[76.6,41.0],[59.0,62.2],[47.8,61.7],[16.2,55.7]],"picos":[[82.4,39.3],[67.7,44.2],[58.8,44.4],[36.0,42.1],[17.6,46.8],[24.7,52.2],[33.3,60.7],[42.5,60.0]]};
  var T = [
    { slug: 'nc500', group: 'scotland', region: 'Scottish Highlands', name: 'North Coast 500', days: '7–10 days', season: 'May–Sept', distance: 'About 516 miles', loop: true,
      intro: 'A loop from Inverness round the far north of Scotland: mountains, white beaches and single-track roads with the sea beside you.',
      tip: 'Much of the west is single-track with passing places. Pull in to let traffic by, and never park in a passing place overnight.',
      stops: [
        ['Inverness', 'Start and finish. Stock up here: big supermarkets get scarce once you head west.'],
        ['Applecross', 'The Bealach na Bà pass climbs steeply with hairpins and is not advised for large motorhomes. Take the coast road round by Shieldaig instead.'],
        ['Torridon', 'Some of the wildest mountains in Scotland, with Liathach and Beinn Eighe above the glen.'],
        ['Ullapool', 'A harbour village that makes a good rest day.'],
        ['Durness', 'Smoo Cave and white-sand beaches at the far north-west.'],
        ['John o’ Groats', 'The north-east corner, with the sea stacks at Duncansby Head close by.'],
        ['Dunrobin Castle', 'A fairy-tale castle by the sea near Golspie on the east coast.'] ] },
    { slug: 'skye', group: 'scotland', region: 'Scottish Highlands · Skye', name: 'Skye and the Road to the Isles', days: '6–9 days', season: 'May–Sept', distance: 'Lupa works it out', loop: true,
      intro: 'Along the Road to the Isles from Fort William, over the sea to Skye by ferry, round its wild north and west, and back by Eilean Donan.',
      tip: 'Book the Mallaig to Armadale ferry early for summer. Scotland’s right to wild camp covers people on foot, not vans parked overnight, so plan where you will stay each night.',
      stops: [
        ['Fort William', 'Start below Ben Nevis, the highest mountain in Britain. Stock up here.'],
        ['Glenfinnan', 'The curving viaduct the steam train crosses, and the monument at the head of Loch Shiel.'],
        ['Mallaig', 'Fishing port at the end of the Road to the Isles. The ferry to Armadale on Skye leaves from here.'],
        ['Portree', 'Skye’s main town, with a harbour of painted houses.'],
        ['The Quiraing', 'Pinnacles and cliffs on the Trotternish ridge. The road over it is steep and single-track.'],
        ['Neist Point', 'A lighthouse on Skye’s most westerly cliffs. Watch for whales and dolphins in summer.'],
        ['Eilean Donan', 'The castle on its small island where three lochs meet, just over the Skye Bridge.'] ] },
    { slug: 'northumberland', group: 'england', region: 'North East England', name: 'Northumberland coast', days: '4–6 days', season: 'Apr–Oct', distance: 'Lupa works it out',
      intro: 'Castles, empty beaches and fishing villages up England’s quietest coast to the Scottish border.',
      tip: 'The causeway to Holy Island floods twice a day. Check the published safe crossing times before you drive over, and never try to beat the tide.',
      stops: [
        ['Warkworth', 'A small town below a ruined castle on a loop of the River Coquet.'],
        ['Alnwick', 'Alnwick Castle and its gardens, and Barter Books in the old railway station.'],
        ['Craster', 'Known for its kippers. Walk the coast path to the ruins of Dunstanburgh Castle.'],
        ['Seahouses', 'Harbour for boat trips to the Farne Islands, with seals all year and puffins in early summer.'],
        ['Bamburgh', 'A huge castle above one of the finest beaches in England.'],
        ['Holy Island', 'Lindisfarne Priory and Castle, reached by a tidal causeway.'],
        ['Berwick-upon-Tweed', 'A walled border town with three bridges over the Tweed.'] ] },
    { slug: 'cornwall', group: 'england', region: 'South West England', name: 'Cornwall’s Atlantic coast', days: '5–7 days', season: 'Apr–Jun, Sept', distance: 'Lupa works it out',
      intro: 'Surf beaches, harbour towns and cliffs from Tintagel down to the very tip of Britain.',
      tip: 'Cornish lanes are narrow and high-hedged. Add your van’s width in Roamulus and book summer pitches early.',
      stops: [
        ['Tintagel', 'Clifftop castle ruins tied to the legend of King Arthur.'],
        ['Padstow', 'A busy fishing harbour on the Camel estuary.'],
        ['St Ives', 'Bright beaches, galleries and that famous light.'],
        ['Land’s End', 'The western tip of mainland England.'],
        ['The Lizard', 'The most southerly point of mainland Britain.'] ] },
    { slug: 'wales', group: 'wales', region: 'Wales', name: 'Cardigan Bay to Eryri', days: '6–8 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Up the Welsh coast from colourful Aberaeron to the Llŷn Peninsula and the mountains of Eryri.',
      tip: 'Some mountain passes in Eryri are steep and narrow. Roamulus warns you when a road does not suit your van.',
      stops: [
        ['Aberaeron', 'A harbour town of painted Georgian houses.'],
        ['Aberystwyth', 'Seafront, pier and a cliff railway.'],
        ['Barmouth', 'Long sandy beach and a wooden bridge over the estuary.'],
        ['Aberdaron', 'A fishing village at the end of the Llŷn Peninsula.'],
        ['Llanberis', 'Base for Yr Wyddfa (Snowdon) and its mountain railway.'],
        ['Conwy', 'A walled town with a medieval castle on the estuary.'] ] },
    { slug: 'causeway', group: 'ireland', region: 'Northern Ireland', name: 'Causeway Coastal Route', days: '4–6 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'From Belfast up the Glens of Antrim and along the north coast to the walled city of Derry~Londonderry.',
      tip: 'The Torr Head road is steep and very narrow with tight bends, so most vans are better on the main A2. Ferries from Cairnryan and Liverpool land in Belfast.',
      stops: [
        ['Belfast', 'Ferry port and the start. Give the Titanic Quarter a morning.'],
        ['Carrickfergus', 'A Norman castle on the shore of Belfast Lough.'],
        ['Glenarm', 'The first of the Glens of Antrim, with a castle and walled garden.'],
        ['Cushendun', 'A seaside village of white cottages, with caves along the shore.'],
        ['Carrick-a-Rede', 'A rope bridge to a tiny island high above the sea. Book a time slot ahead.'],
        ['Giant’s Causeway', 'Tens of thousands of basalt columns stepping down into the sea.'],
        ['Dunluce Castle', 'Ruins on the very edge of a sea cliff.'],
        ['Derry~Londonderry', 'Walk the full circuit of the city walls, then cross the Peace Bridge.'] ] },
    { slug: 'normandy', group: 'abroad', region: 'France · by ferry', name: 'Normandy and Brittany', days: '8–12 days', season: 'May–Sept', distance: 'Lupa works it out',
      intro: 'Over the Channel to the D-Day coast, Mont-Saint-Michel and the pink rocks of northern Brittany.',
      tip: 'France has aires for motorhomes all over. Check the Crit’Air rules before driving into big cities. Lupa works the ferry check-in into your day.',
      stops: [
        ['Caen', 'Ferry port for crossings from Portsmouth, and a fine city to start.'],
        ['D-Day beaches', 'The Normandy landing beaches and their memorials.'],
        ['Bayeux', 'Home of the Bayeux Tapestry.'],
        ['Mont-Saint-Michel', 'The abbey on its tidal island.'],
        ['Saint-Malo', 'A walled port city on the Emerald Coast.'],
        ['Pink Granite Coast', 'Rose-coloured rocks around Ploumanac’h.'] ] },
    { slug: 'picos', group: 'abroad', region: 'Spain · by ferry', name: 'Cantabria and the Picos de Europa', days: '7–10 days', season: 'May–Jun, Sept', distance: 'Lupa works it out', loop: true,
      intro: 'Ferry to Santander, then medieval villages, a wild green coast and the limestone peaks of the Picos de Europa.',
      tip: 'The road up to the Lakes of Covadonga closes to private vehicles at busy times. Park in Cangas de Onís and take the bus up.',
      stops: [
        ['Santander', 'Ferry port for sailings from Portsmouth and Plymouth, with city beaches to start.'],
        ['Santillana del Mar', 'A cobbled medieval village close to the Altamira cave museum.'],
        ['Comillas', 'A seaside town with El Capricho, an early villa by Gaudí.'],
        ['Llanes', 'A fishing port with small coves and the painted Cubes of Memory on the harbour wall.'],
        ['Cangas de Onís', 'Gateway to the Picos, with a tall medieval bridge over the river Sella.'],
        ['Lakes of Covadonga', 'Two mountain lakes, Enol and Ercina, high above the shrine of Covadonga.'],
        ['Fuente Dé', 'A cable car climbs about 750 metres straight up the cliff face.'],
        ['Potes', 'A stone town where rivers meet, and a last stop before the coast.'] ] }
  ];
  T.forEach(function (t) { t.stops.forEach(function (s, i) { s.splice(1, 0, XY[t.slug][i][0], XY[t.slug][i][1]); }); });
  var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  var slugs = T.map(function (t) { return t.slug; });
  var maps = null, Z = 1, camX = 50, camY = 50;
  var fromHash = slugs.indexOf(location.hash.slice(1));
  var state = { trip: fromHash >= 0 ? fromHash : 0, stop: 0 };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var NS = 'http://www.w3.org/2000/svg';
  var svgEl = function (tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; };
  var map = $('trip-map'), cam = $('map-cam');

  // filters
  var groups = [['all', 'All trips'], ['scotland', 'Scotland'], ['england', 'England'], ['wales', 'Wales'], ['ireland', 'Ireland'], ['abroad', 'By ferry']];
  var filt = $('trip-filter');
  groups.forEach(function (g) {
    var n = g[0] === 'all' ? T.length : T.filter(function (t) { return t.group === g[0]; }).length;
    var b = el('button', 'fchip'); b.type = 'button'; b.setAttribute('aria-pressed', g[0] === 'all' ? 'true' : 'false');
    b.appendChild(document.createTextNode(g[1] + ' ')); b.appendChild(el('span', 'n', String(n)));
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(filt.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      Array.prototype.forEach.call(cards.children, function (c, i) { c.hidden = !(g[0] === 'all' || T[i].group === g[0]); });
    });
    filt.appendChild(b);
  });

  // cards, each with a little map of its route
  T.forEach(function (t, i) {
    var b = el('button', 'trip-card card'); b.type = 'button';
    var th = svgEl('svg', { 'class': 'thumb', viewBox: '0 0 100 100', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' });
    th.appendChild(svgEl('path', { 'class': 'th-land', d: '' }));
    th.appendChild(svgEl('path', { 'class': 'th-route', d: pathFor(t) }));
    b.appendChild(th);
    b.appendChild(el('span', 't-num', (i < 9 ? '0' : '') + (i + 1)));
    b.appendChild(el('span', 't-region', t.region));
    b.appendChild(el('span', 't-name', t.name));
    b.appendChild(el('span', 't-sub', t.days + ' · ' + t.stops.length + ' stops'));
    b.addEventListener('click', function () {
      stopTour(); if (state.trip === i) return; state.trip = i; state.stop = 0; render(true);
      if (history.replaceState) history.replaceState(null, '', '#' + slugs[i]);
      if (map.getBoundingClientRect().top > window.innerHeight * 0.6) map.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    });
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    cards.appendChild(b);
  });

  function paintMap() {
    if (!maps) return;
    var m = maps.trips[slugs[state.trip]];
    $('land').setAttribute('d', m.d); $('land-glow').setAttribute('d', m.d);
    var txt = $('sea'); txt.textContent = m.sea[0]; txt.setAttribute('x', m.sea[1]); txt.setAttribute('y', m.sea[2]);
    var bx = maps.locator.box[slugs[state.trip]], r = $('loc-box');
    r.setAttribute('x', bx[0]); r.setAttribute('y', bx[1]); r.setAttribute('width', bx[2]); r.setAttribute('height', bx[3]);
    paintScale();
  }
  function paintScale() {
    if (!maps) return;
    var m = maps.trips[slugs[state.trip]];
    var mi = Z > 1.5 ? ({ 1: 1, 2: 1, 5: 2, 10: 5, 20: 10, 25: 10, 50: 20, 100: 50 }[m.mi] || m.mi) : m.mi;
    $('scale-bar').style.width = (m.w * mi / m.mi * Z).toFixed(1) + '%';
    $('scale-lbl').textContent = mi + (mi === 1 ? ' mile' : ' miles');
  }
  fetch((document.querySelector('link[rel=stylesheet][href*="redesign.css"]').getAttribute('href') || '').replace('redesign.css', 'trip-maps.json'))
    .then(function (r) { return r.json(); }).then(function (j) {
      maps = j;
      $('loc-land').setAttribute('d', j.locator.d);
      Array.prototype.forEach.call(cards.children, function (c, i) { c.querySelector('.th-land').setAttribute('d', j.trips[slugs[i]].d); });
      paintMap();
    }).catch(function () {});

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

  // the camera: zoom the map in on a point, or out to the whole route
  function setCam(x, y, z, smooth) {
    Z = z; camX = x; camY = y;
    var w = map.clientWidth, h = map.clientHeight;
    var tx = Math.min(0, Math.max(w * (1 - z), w * 0.5 - x / 100 * w * z));
    var ty = Math.min(0, Math.max(h * (1 - z), h * 0.5 - y / 100 * h * z));
    cam.classList.toggle('glide', !!smooth && !still);
    cam.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + z + ')';
    cam.style.setProperty('--z', z);
    map.classList.toggle('zoomed', z > 1);
    paintScale();
    if (!smooth || still) declutter();
  }
  cam.addEventListener('transitionend', function (e) { if (e.target === cam) declutter(); });
  window.addEventListener('resize', raf(function () { setCam(camX, camY, Z, false); }));

  // keep stop names from sitting on top of each other
  function declutter() {
    var pins = Array.prototype.slice.call(document.querySelectorAll('#trip-pins .pin'));
    var order = [state.stop].concat(pins.map(function (p, i) { return i; }).filter(function (i) { return i !== state.stop; }));
    var placed = pins.map(function (p) { var r = p.querySelector('.dot').getBoundingClientRect(); return r; });
    var box = map.getBoundingClientRect();
    var hit = function (a, b) { return a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 2 && a.bottom > b.top - 2; };
    order.forEach(function (i) {
      var l = pins[i] && pins[i].querySelector('.lbl'); if (!l) return;
      l.classList.remove('hide');
      var s = pins[i]._side, sides = [s, s === 'r' ? 'l' : 'r'], ok = false;
      for (var k = 0; k < 2 && !ok; k++) {
        l.classList.remove('l', 'r'); l.classList.add(sides[k]);
        var r = l.getBoundingClientRect();
        ok = r.left >= box.left && r.right <= box.right && !placed.some(function (p) { return hit(r, p); });
        if (ok) placed.push(r);
      }
      if (!ok) { l.classList.remove('l', 'r'); l.classList.add(s); if (i !== state.stop) l.classList.add('hide'); }
    });
  }

  function render(draw) {
    var t = T[state.trip];
    Array.prototype.forEach.call(cards.children, function (b, i) { b.setAttribute('aria-pressed', i === state.trip ? 'true' : 'false'); });
    var d = pathFor(t);
    var g = $('route-glow');
    g.setAttribute('d', d); $('route-line').setAttribute('d', d);
    if (draw) { vanT = 0; paintMap(); setCam(50, 50, 1, true); measure(); }
    if (draw && !still && g.getTotalLength) {
      var len = Math.ceil(g.getTotalLength());
      g.classList.remove('draw'); g.style.strokeDasharray = len; g.style.strokeDashoffset = len;
      void g.getBoundingClientRect();
      g.classList.add('draw'); g.style.strokeDashoffset = 0;
    }
    ['region', 'name', 'intro', 'tip', 'days', 'season', 'distance'].forEach(function (k) { $('t-' + k).textContent = t[k]; });
    $('t-count').textContent = 'Trip ' + (state.trip + 1) + ' of ' + T.length;

    var pins = $('trip-pins'), list = $('trip-stops');
    pins.textContent = ''; list.textContent = '';
    t.stops.forEach(function (s, i) {
      var on = i === state.stop;
      var pick = function (e) { stopTour(); var kind = e.currentTarget.className.indexOf('pin') >= 0 ? 'pin' : 'stop'; state.stop = i; render(); setCam(s[1], s[2], 1.9, true); var n = document.querySelectorAll(kind === 'pin' ? '#trip-pins .pin' : '#trip-stops .stop')[i]; if (n) n.focus({ preventScroll: true }); };

      var p = el('button', 'pin'); p.type = 'button';
      p.style.left = s[1] + '%'; p.style.top = s[2] + '%';
      p.setAttribute('aria-label', s[0]); p.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { var pu = el('span', 'pulse'); pu.setAttribute('aria-hidden', 'true'); p.appendChild(pu); }
      var dot = el('span', 'dot'); dot.setAttribute('aria-hidden', 'true'); p.appendChild(dot);
      p._side = s[1] < 60 ? 'r' : 'l';
      var lbl = el('span', 'lbl ' + p._side, s[0]); lbl.setAttribute('aria-hidden', 'true'); p.appendChild(lbl);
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
    declutter();
  }

  // where along the drawn road each stop sits, so the van can drive stop to stop
  var stopLen = [], routeLen = 0;
  function measure() {
    var path = $('route-line'); stopLen = []; routeLen = path.getTotalLength ? path.getTotalLength() : 0;
    if (!routeLen) return;
    var N = 600, pts = [];
    for (var k = 0; k <= N; k++) { var q = path.getPointAtLength(routeLen * k / N); pts.push([q.x, q.y]); }
    var from = 0;
    T[state.trip].stops.forEach(function (s) {
      var best = from, bd = 1e9;
      for (var k = from; k <= N; k++) { var d = Math.pow(pts[k][0] - s[1], 2) + Math.pow(pts[k][1] - s[2], 2); if (d < bd) { bd = d; best = k; } if (bd < 0.05 && d > 4) break; }
      stopLen.push(routeLen * best / N); from = best;
    });
  }

  // play the route: the camera follows the van from stop to stop
  var tour = { on: false }, playBtn = $('t-play');
  var ease = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  function tourLeg(now) {
    var to = tour.i < stopLen.length ? stopLen[tour.i] : routeLen;
    tour.from = vanT; tour.to = Math.max(to, vanT); tour.t0 = now; tour.phase = 'drive';
    tour.dur = Math.max(700, Math.min(3200, (tour.to - tour.from) * 38));
  }
  function startTour() {
    if (still || !routeLen) { return; }
    tour.on = true; tour.i = 0; vanT = 0; state.stop = 0; render();
    playBtn.setAttribute('aria-pressed', 'true'); playBtn.lastChild.textContent = 'Stop'; playBtn.querySelector('path').setAttribute('d', 'M4 4h8v8H4z');
    map.classList.add('touring');
    tourLeg(performance.now()); tour.phase = 'hold'; tour.t0 = performance.now() - 1200;
    var s = T[state.trip].stops[0]; setCam(s[1], s[2], 2.1, true);
    if (!vanLive) requestAnimationFrame(drive);
  }
  function stopTour(zoomOut) {
    if (!tour.on) return;
    tour.on = false; map.classList.remove('touring');
    playBtn.setAttribute('aria-pressed', 'false'); playBtn.lastChild.textContent = 'Play the route'; playBtn.querySelector('path').setAttribute('d', 'M4 2.5v11l9-5.5z');
    if (zoomOut) setCam(50, 50, 1, true);
  }
  if (playBtn) {
    if (still) playBtn.hidden = true;
    playBtn.addEventListener('click', function () { if (tour.on) stopTour(true); else startTour(); });
  }
  $('t-whole').addEventListener('click', function () { stopTour(); setCam(50, 50, 1, true); });
  $('t-share').addEventListener('click', function () {
    var b = this, url = location.origin + location.pathname + '#' + slugs[state.trip];
    var done = function () { b.lastChild.textContent = 'Link copied'; setTimeout(function () { b.lastChild.textContent = 'Copy link'; }, 2200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { location.hash = slugs[state.trip]; });
    else location.hash = slugs[state.trip];
  });

  // a little van drives the route
  var van = $('van'), vanLive = true, vanT = 0, vanLast = 0;
  if (van && !still) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vanLive = es[0].isIntersecting; if (vanLive) requestAnimationFrame(drive); else stopTour(true); }).observe(map);
    var drive = function (now) {
      if (!vanLive || document.hidden) return;
      var path = $('route-line'), len = path.getTotalLength ? path.getTotalLength() : 0;
      if (len) {
        var dt = vanLast ? Math.min(64, now - vanLast) : 16; vanLast = now;
        if (tour.on) {
          if (tour.phase === 'drive') {
            var u = Math.min(1, (now - tour.t0) / tour.dur);
            vanT = tour.from + (tour.to - tour.from) * ease(u);
            if (u >= 1) {
              if (tour.i >= stopLen.length) { vanT = 0; stopTour(true); }
              else { state.stop = tour.i; render(); tour.phase = 'hold'; tour.t0 = now; }
            }
          } else if (now - tour.t0 > 2600) {
            tour.i++;
            if (tour.i >= stopLen.length && !T[state.trip].loop) { stopTour(true); }
            else tourLeg(now);
          }
        } else vanT = (vanT + dt * 0.012) % len;
        var p = path.getPointAtLength(vanT), q = path.getPointAtLength(Math.min(len, vanT + 1.2));
        var dx = q.x - p.x, dy = q.y - p.y;
        if (Math.abs(dx) > 0.05) van.classList.toggle('left', dx < 0);
        var tilt = Math.max(-18, Math.min(18, Math.atan2(dy, Math.abs(dx) + 0.001) * 57.3 * 0.5)) * (dx < 0 ? -1 : 1);
        van.style.transform = 'translate3d(' + (p.x / 100 * map.clientWidth).toFixed(1) + 'px,' + (p.y / 100 * map.clientHeight).toFixed(1) + 'px,0) scale(' + (1 / Math.sqrt(Z)).toFixed(3) + ') rotate(' + tilt.toFixed(1) + 'deg)';
        if (tour.on && tour.phase === 'drive') setCam(p.x, p.y, 2.1, false);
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
      if (!n) return; e.preventDefault(); stopTour();
      var count = T[state.trip].stops.length;
      state.stop = (state.stop + n + count) % count; render();
      var s = T[state.trip].stops[state.stop]; setCam(s[1], s[2], 1.9, true);
      var sel = id === 'trip-pins' ? '#trip-pins .pin' : '#trip-stops .stop';
      document.querySelectorAll(sel)[state.stop].focus({ preventScroll: true });
    });
  });
  window.addEventListener('hashchange', function () { var i = slugs.indexOf(location.hash.slice(1)); if (i >= 0 && i !== state.trip) { stopTour(); state.trip = i; state.stop = 0; render(true); } });
  render(true);
})();
