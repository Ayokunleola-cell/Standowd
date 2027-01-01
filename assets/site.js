/* Standowd site behaviour: mobile menu, insight filters, contact form, copy link */
(function () {
  'use strict';
  // Old addresses ending in .html still open; show the clean address instead.
  if (/^http/.test(location.protocol) && /\.html$/.test(location.pathname)) {
    history.replaceState(history.state, '', location.pathname.replace(/(index)?\.html$/, '') + location.search + location.hash);
  }
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); }
  });

  // Insights filter
  var pills = document.querySelectorAll('[data-filter]');
  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      pills.forEach(function (p) { p.setAttribute('aria-pressed', String(p === pill)); });
      document.querySelectorAll('[data-topic]').forEach(function (card) {
        card.hidden = pill.dataset.filter !== 'all' && card.dataset.topic !== pill.dataset.filter;
      });
    });
  });

  function copy(text, button) {
    var label = button.textContent;
    function say(t) { button.textContent = t; setTimeout(function () { button.textContent = label; }, 2000); }
    if (!navigator.clipboard) { say('Copy is not available here'); return; }
    navigator.clipboard.writeText(text).then(function () { say('Copied'); }, function () { say('Could not copy'); });
  }

  // Article sharing
  var linkedin = document.getElementById('share-linkedin');
  if (linkedin) {
    linkedin.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(location.href);
    document.getElementById('share-email').href = 'mailto:?subject=' + encodeURIComponent(document.querySelector('h1').textContent) + '&body=' + encodeURIComponent(location.href);
    document.getElementById('share-copy').addEventListener('click', function () { copy(location.href, this); });
  }

  // Moving backgrounds. Each runs only while on screen, and stays still for visitors who turn animation off.
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  // Link bar on the services and industries pages: drifts left to right, and stops while someone is using it.
  var jump = document.querySelector('.jump');
  function marquee() {
    var wrap = jump.firstElementChild;
    var set = document.createElement('div');
    set.className = 'set';
    while (wrap.firstChild) set.appendChild(wrap.firstChild);
    wrap.appendChild(set);
    for (var i = 0; i < 3; i++) {
      var twin = set.cloneNode(true);
      twin.setAttribute('aria-hidden', 'true');
      twin.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
      wrap.appendChild(twin);
    }
    jump.classList.add('moving');
    jump.style.setProperty('--time', Math.round(set.offsetWidth / 45) + 's');
    jump.addEventListener('focusin', function (e) {
      if (!e.target.matches(':focus-visible')) return;
      jump.classList.add('keys');
      jump.scrollLeft += e.target.getBoundingClientRect().left - 24;
    });
    jump.addEventListener('focusout', function () { jump.classList.remove('keys'); jump.scrollLeft = 0; });
    var wait;
    jump.addEventListener('touchstart', function () { clearTimeout(wait); jump.classList.add('held'); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (n) {
      jump.addEventListener(n, function () { clearTimeout(wait); wait = setTimeout(function () { jump.classList.remove('held'); }, 2500); });
    });
  }
  if (jump && !still.matches) marquee();

  function backdrop(band, measure, draw) {
    if (!band || !window.IntersectionObserver || !window.ResizeObserver) return;
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setAttribute('aria-hidden', 'true');
    band.prepend(canvas);
    var w = 0, h = 0, time = 8, last = 0, frame = 0, visible = false;
    function paint() { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, time); }
    function tick(now) {
      frame = 0;
      time += Math.min(now - last, 50) / 1000; last = now;
      paint(); run();
    }
    function run() {
      if (!frame && visible && !still.matches) frame = requestAnimationFrame(tick);
    }
    new ResizeObserver(function () {
      var scale = Math.min(window.devicePixelRatio || 1, 1.25);
      w = band.clientWidth; h = band.clientHeight;
      canvas.width = w * scale; canvas.height = h * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      measure(w, h); paint();
    }).observe(band);
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) { last = performance.now(); run(); } else { cancelAnimationFrame(frame); frame = 0; }
    }).observe(band);
    still.addEventListener('change', run);
  }

  // Landing section: a field of dots rippling outward from the round photo
  (function () {
    var hero = document.querySelector('.hero');
    var colours = ['#ffd23f', '#ff8a3d', '#ff5c8a', '#ff9be8', '#8fe3ff', '#ffffff'];
    var GAP = 30, dots = [];
    backdrop(hero, function (w, h) {
      var a = hero.getBoundingClientRect(), b = hero.querySelector('.window img').getBoundingClientRect();
      var cx = b.left + b.width / 2 - a.left, cy = b.top + b.height / 2 - a.top;
      dots = colours.map(function () { return []; });
      for (var row = 0, y = 0; y < h + GAP; y += GAP * 0.87, row++) {
        for (var x = row % 2 ? GAP / 2 : 0; x < w + GAP; x += GAP) {
          var dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
          if (Math.hypot(dx / b.width, dy / b.height) < 0.5) continue; // keep dots off the photo
          var turn = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
          var c = Math.floor((turn * 2 + d / 520) * colours.length) % colours.length;
          dots[c].push([x, y, dx / d, dy / d, d, Math.sin(turn * Math.PI * 6)]);
        }
      }
    }, function (ctx, w, h, time) {
      dots.forEach(function (group, c) {
        ctx.fillStyle = colours[c];
        ctx.beginPath();
        group.forEach(function (p) {
          var wave = Math.sin(p[4] * 0.021 - time * 1.7 + p[5] * 0.7);
          var size = 2.6 + 3.9 * wave + 1.4 * Math.sin(p[4] * 0.008 - time * 0.6);
          if (size < 0.5) size = 0.5;
          var x = p[0] + p[2] * wave * 9, y = p[1] + p[3] * wave * 9;
          ctx.moveTo(x + size, y);
          ctx.arc(x, y, size, 0, 6.2832);
        });
        ctx.fill();
      });
    });
  })();

  // The effect shows brightest between a section's heading and its columns; this tells the CSS where that is
  function markOpening(band) {
    var top = band.getBoundingClientRect().top;
    band.style.setProperty('--open', band.querySelector('.head').getBoundingClientRect().bottom - top + 'px');
    band.style.setProperty('--close', band.querySelector('.cols').getBoundingClientRect().top - top + 'px');
  }

  // Safeguards: signals run along tracks and pass four checkpoints; now and then one is stopped
  (function () {
    var band = document.querySelector('.guard');
    var colours = ['#3df0cf', '#39c6ff', '#ffd23f', '#c39bff', '#ff6fb5'];
    var GAP = 24, TAIL = 90, gates = [], lanes = [];
    function rand(a, b) { var v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }
    function y(x, lane) { // each track shifts level, at 45 degrees, just after a checkpoint
      for (var s = gates.length; s > 0 && x < gates[s - 1]; s--);
      if (!s) return lane[0];
      var change = lane[s] - lane[s - 1];
      return lane[s - 1] + Math.sign(change) * Math.min(x - gates[s - 1], Math.abs(change));
    }
    function trace(ctx, lane, from, to) {
      ctx.moveTo(from, y(from, lane));
      gates.forEach(function (g, s) {
        [g, g + Math.abs(lane[s + 1] - lane[s])].forEach(function (x) { if (x > from && x < to) ctx.lineTo(x, y(x, lane)); });
      });
      ctx.lineTo(to, y(to, lane));
    }
    backdrop(band, function (w, h) {
      var items = Array.prototype.map.call(band.querySelectorAll('.cols > li'), function (li) { return li.getBoundingClientRect(); });
      var inRow = items[3].left > items[2].left && items[2].left > items[1].left;
      gates = items.map(function (r, i) { // between the columns when they sit in one row
        return inRow ? r.left - Math.min(24, r.left / 2) : w * (0.14 + 0.24 * i);
      });
      markOpening(band);
      lanes = [];
      for (var i = 0; i * GAP < h + GAP; i++) {
        var lane = [];
        for (var s = 0; s <= 4; s++) lane.push((i + Math.round(rand(i, s) * 4 - 2)) * GAP + GAP / 2);
        lanes.push(lane);
      }
    }, function (ctx, w, h, time) {
      var groups = colours.map(function () { return []; }), stopped = [], hits = [];
      lanes.forEach(function (lane, i) {
        for (var n = 0; n < 2; n++) {
          var speed = 85 + rand(i, n + 9) * 75, span = w + TAIL * 2;
          var run = time * speed + (rand(i, n + 20) + n * 0.5) * span;
          var lap = Math.floor(run / span), x = run % span, g = Math.floor(rand(i + lap, n + 3) * 4);
          if (rand(i * 3 + lap, n + 5) < 0.24 && x > gates[g] - 160) { // this one does not pass
            var age = (x - gates[g]) / speed;
            if (age < 1.8) stopped.push([lane, Math.max(0, x - TAIL), Math.min(x, gates[g]), age, gates[g]]);
          } else if (x - TAIL < w) {
            groups[(i + n * 2) % colours.length].push([lane, Math.max(0, x - TAIL), Math.min(x, w)]);
            gates.forEach(function (at) { if (x > at && x < at + 70) hits.push([at, y(at, lane), 1 - (x - at) / 70]); });
          }
        }
      });
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = '#8fa4ff'; ctx.globalAlpha = 0.24; ctx.lineWidth = 1;
      ctx.beginPath(); lanes.forEach(function (lane) { trace(ctx, lane, 0, w); }); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.38;
      ctx.beginPath(); gates.forEach(function (g) { ctx.moveTo(g, 0); ctx.lineTo(g, h); }); ctx.stroke();
      groups.forEach(function (group, c) {
        ctx.strokeStyle = ctx.fillStyle = colours[c];
        ctx.beginPath(); group.forEach(function (p) { trace(ctx, p[0], p[1], p[2]); });
        ctx.globalAlpha = 0.25; ctx.lineWidth = 7; ctx.stroke();
        ctx.globalAlpha = 0.95; ctx.lineWidth = 2.4; ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      hits.forEach(function (p) { // the checkpoint lights up as a signal passes
        ctx.globalAlpha = p[2]; ctx.beginPath(); ctx.arc(p[0], p[1], 3 + p[2] * 3, 0, 6.2832); ctx.fill();
      });
      ctx.strokeStyle = ctx.fillStyle = '#ff4747';
      stopped.forEach(function (p) {
        if (p[1] < p[2]) { ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.beginPath(); trace(ctx, p[0], p[1], p[2]); ctx.stroke(); }
        if (p[3] < 0) return;
        var fade = 1 - p[3] / 1.8, at = y(p[4], p[0]);
        ctx.globalAlpha = fade; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p[4], at, 6, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.arc(p[4], at, 8 + p[3] * 15, 0, 6.2832); ctx.stroke();
      });
    });
  })();

  // Streams of light squeeze through a bottleneck, then open out.
  // Used on the closing band and on 'From bottleneck to running system'.
  function streams(band, colours) {
    var centre = 0.5;
    var COUNT = 42, STEPS = 44;
    backdrop(band, function (w, h) {
      if (!band.matches('.order')) return;
      markOpening(band); // the narrow point sits between the heading and the steps
      centre = (parseFloat(band.style.getPropertyValue('--open')) + parseFloat(band.style.getPropertyValue('--close'))) / 2 / h;
    }, function (ctx, w, h, time) {
      function y(x, i) { // height of stream i at position x (0 to 1)
        var lane = i / (COUNT - 1) * 2 - 1, d = x - 0.6;
        var open = 0.035 + 0.75 * (1 - Math.exp(-d * d * (d > 0 ? 16 : 7)));
        var middle = centre + (centre === 0.5 ? 0.07 : 0.025) * Math.sin(x * 4 + time * 0.35);
        return h * (middle + open * (lane + 0.2 * Math.sin(x * 7 - time * 0.9 + i * 0.55)));
      }
      function trace(i, from, to) {
        for (var k = 0, n = Math.max(6, Math.ceil(STEPS * (to - from))); k <= n; k++) {
          var x = from + (to - from) * k / n;
          if (k) ctx.lineTo(x * w, y(x, i)); else ctx.moveTo(x * w, y(x, i));
        }
      }
      function layer(alpha, width, length) { // one stroke per colour keeps this cheap
        ctx.globalAlpha = alpha; ctx.lineWidth = width;
        colours.forEach(function (colour, c) {
          ctx.strokeStyle = colour;
          ctx.beginPath();
          for (var i = c; i < COUNT; i += colours.length) {
            // pulses travel along each stream at their own speed
            var head = (time * (0.07 + (i * 7 % 10) * 0.009) + i * 0.618) % 1.25;
            if (length) trace(i, head - length, head); else trace(i, 0, 1);
          }
          ctx.stroke();
        });
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      layer(0.38, 1.3, 0);
      layer(0.3, 6, 0.12);
      layer(0.95, 2.4, 0.1);
    });
  }
  streams(document.querySelector('.cta'), ['#ff2d2d', '#ff7a1a', '#ffc21a', '#ff3fa4', '#b45cff', '#39c6ff']);
  streams(document.querySelector('.order'), ['#ff2d2d', '#ff7a1a', '#ffc21a', '#ff3fa4', '#b45cff', '#39c6ff']);

  // Contact form: sends the message through Web3Forms (the key is in contact.html and is public).
  var form = document.getElementById('contact-form');
  if (!form) return;
  var button = form.querySelector('button[type="submit"]');
  var sent = document.getElementById('sent');
  var notSent = document.getElementById('not-sent');
  var lastMessage = '';
  function check(field) {
    var value = field.value.trim();
    var bad = field.type === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : !value;
    field.setAttribute('aria-invalid', String(bad));
    document.getElementById(field.id + '-err').hidden = !bad;
    return !bad;
  }
  var required = form.querySelectorAll('[required]');
  required.forEach(function (f) {
    f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') check(f); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (button.disabled) return;
    sent.hidden = notSent.hidden = true;
    var bad = Array.prototype.filter.call(required, function (f) { return !check(f); });
    if (bad.length) { bad[0].focus(); return; }
    var v = function (n) { return form.elements[n].value.trim(); };
    lastMessage = ['Name: ' + v('name'), 'Email: ' + v('email'), 'Company: ' + (v('company') || 'Not given'),
      'Industry: ' + (v('industry') || 'Not given'), '', v('message')].join('\n');
    var data = new FormData(form);
    data.set('subject', 'New enquiry from ' + v('name'));
    var label = button.textContent;
    button.textContent = 'Sending…';
    button.disabled = true;
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 20000);
    fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: data, signal: stop.signal })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw new Error(j.message); }); })
      .then(function () { form.reset(); sent.hidden = false; sent.focus(); }, function () { notSent.hidden = false; })
      .then(function () { clearTimeout(timer); button.textContent = label; button.disabled = false; });
  });
  document.getElementById('copy-message').addEventListener('click', function () { copy(lastMessage, this); });
})();
