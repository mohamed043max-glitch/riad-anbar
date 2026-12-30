/* Riad Anbar — behaviour: reveal, parallax, hours scrubber, enquiry. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 860px)').matches;

  /* ---------- reveal on scroll ---------- */
  var rv = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- nav state ---------- */
  var nav = document.getElementById('nav');
  var lastStuck = false;
  function navState() {
    var stuck = window.scrollY > 40;
    if (stuck !== lastStuck) { nav.classList.toggle('is-stuck', stuck); lastStuck = stuck; }
  }
  navState();

  /* ---------- menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var menu = document.getElementById('menuPanel');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
    } else {
      menu.classList.remove('is-open');
      window.setTimeout(function () { menu.hidden = true; }, 380);
    }
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });

  /* ---------- parallax ---------- */
  var plx = [];
  document.querySelectorAll('[data-plx]').forEach(function (el) {
    var speed = parseFloat(el.getAttribute('data-plx')) || 0;
    if (el.classList.contains('room-fig')) {
      plx.push({ el: el.querySelector('img'), speed: speed, mode: 'img' });
    } else if (el.classList.contains('table-media')) {
      plx.push({ el: el, speed: speed, mode: 'bg' });
    } else {
      plx.push({ el: el, speed: speed, mode: 'el' });
    }
  });
  var heroMedia = document.querySelector('.hero-media');

  var ticking = false;
  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    navState();

    if (heroMedia && !reduce && window.scrollY < vh * 1.2) {
      heroMedia.style.transform = 'translate3d(0,' + (window.scrollY * 0.18).toFixed(1) + 'px,0)';
    }

    for (var i = 0; i < plx.length; i++) {
      var p = plx[i];
      var r = p.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var progress = (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
      var amp;
      if (p.mode === 'img') amp = r.height * 0.07;
      else if (p.mode === 'bg') amp = r.height * 0.09;
      else amp = small ? 46 : 104;
      var y = progress * amp * (p.speed < 0 ? -1 : 1) * Math.abs(p.speed) / Math.max(Math.abs(p.speed), 0.06);
      p.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  if (!reduce && plx.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    frame();
  }

  /* ---------- hero: a press sends a ripple out from that point ---------- */
  var hero = document.querySelector('.hero');
  var heroMedia = document.querySelector('.hero-media');
  var heroImg = document.querySelector('.hero-media img');
  var RIP_MAX = 5, RIP_LIFE = 3.0, TILE = 48;
  var ripples = [];
  window.__rippleLog = [];
  window.__ripples = ripples;

  function onControl(t) {
    return !!(t && t.closest && t.closest('a, button, input, select, textarea, label, form'));
  }

  if (hero && heroMedia && heroImg && !reduce) {
    var cvs = document.createElement('canvas');
    cvs.className = 'hero-ripple';
    cvs.setAttribute('aria-hidden', 'true');
    heroMedia.appendChild(cvs);
    var ctx = cvs.getContext('2d');
    var src = document.createElement('canvas');
    var sctx = src.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var texImg = new Image();
    texImg.decoding = 'async';
    texImg.src = heroImg.currentSrc || heroImg.src;
    texImg.addEventListener('load', function () { ready = false; buildSource(); });
    var W = 0, H = 0, raf = 0, ready = false;

    function buildSource() {
      if (!ctx || !sctx) { return; }
      var r = hero.getBoundingClientRect();
      var nw = Math.round(r.width), nh = Math.round(r.height);
      if (nw < 8 || nh < 8) { return; }
      if (ready && nw === W && nh === H) { return; }
      W = nw; H = nh;
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
      cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
      src.width = cvs.width; src.height = cvs.height;
      var sImg = (texImg.complete && texImg.naturalWidth) ? texImg : heroImg;
      var iw = sImg.naturalWidth || 1600, ih = sImg.naturalHeight || 1000;
      if (!iw || !ih) { return; }
      var sc = Math.max(cvs.width / iw, cvs.height / ih) * 1.10;
      var dw = iw * sc, dh = ih * sc;
      sctx.clearRect(0, 0, src.width, src.height);
      try { sctx.drawImage(sImg, (src.width - dw) / 2, (src.height - dh) * 0.42, dw, dh); }
      catch (err) { return; }
      ready = true;
      cvs.classList.add('is-live');
      draw(performance.now() / 1000);
    }

    function field(cx, cy, now) {
      var dx = 0, dy = 0;
      for (var i = 0; i < ripples.length; i++) {
        var r = ripples[i];
        var age = now - r.t;
        if (age < 0 || age > RIP_LIFE) { continue; }
        var vx = cx - r.x * W, vy = cy - r.y * H;
        var dist = Math.sqrt(vx * vx + vy * vy) || 0.001;
        var front = age * 300;
        var band = Math.exp(-Math.pow((dist - front) / 112, 2));
        var ring = Math.sin((dist - front) / 30) * band * Math.exp(-age * 0.55);
        var amp = 26 * ring;
        dx += (vx / dist) * amp;
        dy += (vy / dist) * amp;
      }
      return { x: dx, y: dy };
    }

    function draw(now) {
      if (!ready) { return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      var T = TILE * dpr;
      for (var y = 0; y < src.height; y += T) {
        for (var x = 0; x < src.width; x += T) {
          var w = Math.min(T + 2, src.width - x);
          var h = Math.min(T + 2, src.height - y);
          var d = field((x + w / 2) / dpr, (y + h / 2) / dpr, now);
          ctx.drawImage(src, x, y, w, h, x + d.x * dpr, y + d.y * dpr, w, h);
        }
      }
    }

    function ring(x, y) {
      var el = document.createElement('i');
      el.className = 'hero-ring';
      el.style.left = (x * 100) + '%';
      el.style.top = (y * 100) + '%';
      heroMedia.appendChild(el);
      window.setTimeout(function () { if (el.parentNode) { el.parentNode.removeChild(el); } }, 1600);
    }

    function kick() { if (!raf) { raf = requestAnimationFrame(step); } }
    function step() {
      raf = 0;
      var now = performance.now() / 1000;
      for (var i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].t > RIP_LIFE) { ripples.splice(i, 1); }
      }
      if (ready) { draw(now); }
      if (ripples.length) { kick(); }
    }

    function spawn(clientX, clientY) {
      if (!ready) { buildSource(); }
      var r = hero.getBoundingClientRect();
      if (!r.width) { return; }
      var p = { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
      ripples.push({ x: p.x, y: p.y, t: performance.now() / 1000 });
      if (ripples.length > RIP_MAX) { ripples.shift(); }
      window.__rippleLog.push({ x: p.x, y: p.y, clientX: clientX, clientY: clientY });
      if (!ready) { ring(p.x, p.y); }
      kick();
    }

    if (heroImg.complete) { buildSource(); }
    else { heroImg.addEventListener('load', buildSource); }
    window.addEventListener('resize', function () { ready = false; buildSource(); }, { passive: true });

    hero.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || onControl(e.target)) { return; }
      spawn(e.clientX, e.clientY);
    }, { passive: true });
    hero.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches[0] || onControl(e.target)) { return; }
      spawn(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
  }

  /* ---------- hours ---------- */
  var stops = [
    { t: '06:40', h: 'Before the city wakes',
      p: 'Coffee is on the roof from half past six. The call to prayer reaches us from the Koutoubia a little before seven, and the swifts start on the courtyard about the same time. Nobody will knock on your door.' },
    { t: '13:00', h: 'The hour to be still',
      p: 'At the hottest part of the day the courtyard is in shade and the pool holds the cold. Lunch is cold plates, fruit, and nothing that needs an oven. The medina empties; the house does not.' },
    { t: '18:30', h: 'The roof, when the Atlas goes pink',
      p: 'Ten minutes before sunset the light comes off the mountains and the whole medina turns the colour of the walls. Bring a glass up. In July the mountains are a rumour; in January they are a white line behind the city.' },
    { t: '21:30', h: 'Dinner, one sitting',
      p: 'Thursday and Saturday, four courses at eight. The menu is decided at the market that morning, so tell us at breakfast what you do not eat. Afterwards, tea on the roof until the last lamp goes out at eleven.' }
  ];
  var figs = Array.prototype.slice.call(document.querySelectorAll('.h-fig'));
  var ticks = Array.prototype.slice.call(document.querySelectorAll('.h-tick'));
  var timeEl = document.getElementById('hTime');
  var titleEl = document.getElementById('hTitle');
  var bodyEl = document.getElementById('hBody');
  var progEl = document.getElementById('hProgress');

  function setStop(i) {
    if (i === setStop.current) return;
    setStop.current = i;
    figs.forEach(function (f, n) { f.classList.toggle('is-on', n === i); });
    ticks.forEach(function (t, n) {
      t.classList.toggle('is-on', n === i);
      t.setAttribute('aria-selected', String(n === i));
    });
    var s = stops[i];
    timeEl.textContent = s.t;
    titleEl.textContent = s.h;
    bodyEl.textContent = s.p;
    if (!reduce) {
      timeEl.classList.remove('is-swap');
      void timeEl.offsetWidth;
      timeEl.classList.add('is-swap');
    }
    var t = ticks[i];
    progEl.style.left = t.offsetLeft + 'px';
    progEl.style.width = t.offsetWidth + 'px';
  }
  setStop.current = -1;
  ticks.forEach(function (t) {
    t.addEventListener('click', function () { setStop(parseInt(t.getAttribute('data-i'), 10)); });
  });
  setStop(0);
  window.addEventListener('resize', function () {
    var t = ticks[setStop.current];
    if (t) { progEl.style.left = t.offsetLeft + 'px'; progEl.style.width = t.offsetWidth + 'px'; }
  }, { passive: true });

  /* keyboard: left / right between hours */
  document.querySelector('.h-track').addEventListener('keydown', function (e) {
    var i = setStop.current;
    if (e.key === 'ArrowRight') { e.preventDefault(); setStop(Math.min(3, i + 1)); ticks[setStop.current].focus(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setStop(Math.max(0, i - 1)); ticks[setStop.current].focus(); }
  });

  /* ---------- booking bar -> enquiry ---------- */
  var form = document.getElementById('form');
  document.getElementById('bookbar').addEventListener('submit', function (e) {
    e.preventDefault();
    var arrive = document.getElementById('bbArrive').value;
    var guests = document.getElementById('bbGuests').value.replace(' guests', '').replace(' guest', '');
    if (arrive) { form.querySelector('[name="arrival"]').value = arrive; }
    var leave = document.getElementById('bbLeave').value;
    if (arrive && leave) {
      var nights = Math.round((new Date(leave) - new Date(arrive)) / 86400000);
      if (nights > 0) {
        var sel = form.querySelector('[name="nights"]');
        for (var i = 0; i < sel.options.length; i++) {
          if (parseInt(sel.options[i].value, 10) === nights) { sel.selectedIndex = i; break; }
          if (nights >= 7 && sel.options[i].value === '7 or more') { sel.selectedIndex = i; break; }
        }
      }
    }
    var g = form.querySelector('[name="guests"]');
    for (var j = 0; j < g.options.length; j++) {
      if (g.options[j].value === guests) { g.selectedIndex = j; break; }
    }
    document.getElementById('enquire').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(function () { form.querySelector('[name="name"]').focus({ preventScroll: true }); }, reduce ? 0 : 700);
  });

  /* ---------- enquiry form ---------- */
  var done = document.getElementById('formDone');
  var err = document.getElementById('fErr');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.querySelector('[name="name"]');
    var email = form.querySelector('[name="email"]');
    var arrival = form.querySelector('[name="arrival"]');
    var ok = name.value.trim() && /.+@.+\..+/.test(email.value) && arrival.value;
    if (!ok) {
      err.hidden = false;
      (!name.value.trim() ? name : !/.+@.+\..+/.test(email.value) ? email : arrival).focus();
      return;
    }
    err.hidden = true;
    document.getElementById('doneMail').textContent = email.value.trim();
    form.hidden = true;
    done.hidden = false;
  });

  /* ---------- year ---------- */
  var note = document.querySelector('.footer-note');
  if (note) { note.setAttribute('data-built', '2026'); }
})();
