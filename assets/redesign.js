// roamulus.com redesign: the small bits that move. No libraries.
(function () {
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  // Home: night / dawn button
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

  // Home: lantern glow follows the pointer
  var hero = $('hero'), glow = $('glow');
  if (hero && glow && !still) {
    var frame = 0;
    hero.addEventListener('pointermove', function (e) {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        var r = hero.getBoundingClientRect();
        var x = Math.round((e.clientX - r.left) / r.width * 100), y = Math.round((e.clientY - r.top) / r.height * 100);
        glow.style.background = 'radial-gradient(420px circle at ' + x + '% ' + y + '%, rgba(240,184,89,.18), transparent 70%)';
      });
    });
  }

  // Home: the five milestones
  var steps = document.querySelectorAll('#steps .step');
  if (steps.length) {
    var cur = 0, auto = !still, shot = $('step-shot'), num = $('step-num');
    var show = function (i) {
      cur = i;
      steps.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      shot.src = steps[i].dataset.shot; shot.alt = steps[i].dataset.alt; num.textContent = steps[i].dataset.num;
    };
    steps.forEach(function (b, i) { b.addEventListener('click', function () { auto = false; show(i); }); });
    show(0);
    // only step on while the section is on screen
    var visible = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe($('route'));
    }
    setInterval(function () { if (auto && visible && !document.hidden) show((cur + 1) % steps.length); }, 5000);
  }

  // Features: questions open and close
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

  // Trips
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
  var state = { trip: 0, stop: 0 };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  T.forEach(function (t, i) {
    var b = el('button', 'trip-card card'); b.type = 'button';
    b.appendChild(el('span', 't-region', t.region));
    b.appendChild(el('span', 't-name', t.name));
    b.appendChild(el('span', 't-sub', t.days + ' · ' + t.season));
    b.addEventListener('click', function () { state.trip = i; state.stop = 0; render(); });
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

  function render() {
    var t = T[state.trip];
    Array.prototype.forEach.call(cards.children, function (b, i) { b.setAttribute('aria-pressed', i === state.trip ? 'true' : 'false'); });
    var d = pathFor(t);
    $('route-glow').setAttribute('d', d); $('route-line').setAttribute('d', d);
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
  render();
})();
