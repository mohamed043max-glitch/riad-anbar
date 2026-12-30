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
    rv.forEach(function (el, i) {
      if (el.classList.contains('room-panel')) {
        el.setAttribute('data-rv', 'right');
      } else if (el.tagName === 'FIGURE') {
        el.setAttribute('data-rv', i % 2 ? 'photo' : 'rise');
      }
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.06 });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- room photographs uncovered as their panel arrives ---------- */
  var figs = Array.prototype.slice.call(document.querySelectorAll('.room-fig'));
  figs.forEach(function (f) {
    f.setAttribute('data-side', 'right');
    if (reduce) return;
    var c = document.createElement('span');
    c.className = 'fig-curtain';
    c.setAttribute('aria-hidden', 'true');
    f.appendChild(c);
  });
  if (!reduce && figs.length && 'IntersectionObserver' in window) {
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var f = e.target;
        f.classList.add('fig-in');
        fio.unobserve(f);
        setTimeout(function () {
          var c = f.querySelector('.fig-curtain');
          if (c && c.parentNode) c.parentNode.removeChild(c);
        }, 1600);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    figs.forEach(function (f) { fio.observe(f); });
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

    if (wordStage && wordSpans.length) {
      var wr = wordStage.getBoundingClientRect();
      if (wr.bottom > -300 && wr.top < vh + 300) {
        var wp = (vh - wr.top) / (vh + wr.height);
        wp = Math.max(0, Math.min(1, wp));
        var shift = (small ? 54 : 148) * (wp - 0.5) * 2;
        var sc = 1 + 0.06 * wp;
        wordSpans[0].style.transform = 'translate3d(' + shift.toFixed(1) + 'px,0,0) scale(' + sc.toFixed(4) + ')';
        wordSpans[1].style.transform = 'translate3d(' + (-shift).toFixed(1) + 'px,0,0) scale(' + sc.toFixed(4) + ')';
        if (wordImg) { wordImg.style.transform = 'scale(' + (1 + 0.09 * wp).toFixed(4) + ')'; }
      }
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  var wordStage = document.querySelector('.word-stage');
  var wordMark = document.querySelector('.word-mark');
  var wordSpans = wordMark ? wordMark.querySelectorAll('span') : [];
  var wordPhoto = document.querySelector('.word-photo');
  var wordImg = wordPhoto ? wordPhoto.querySelector('img') : null;
  if (!reduce && wordStage && wordSpans.length) {
    plx.push({ el: document.createElement('i'), speed: 0, mode: 'noop' });
    plx.pop();
  }
  if (!reduce && plx.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    frame();
  }

  /* ---------- hero: water ripple on a press, water morph on a view change ---------- */
  var hero = document.querySelector('.hero');
  var heroMedia = document.querySelector('.hero-media');
  var heroImg = document.querySelector('.hero-media img');
  var heroViews = document.querySelectorAll('.hv');
  var viewLabel = document.getElementById('viewLabel');
  var VIEWS = [
    { d: 'assets/img/hero-2000.webp', m: 'assets/img/hero-p-1200.webp', label: 'The courtyard' },
    { d: 'assets/img/house-2000.webp', m: 'assets/img/house-1400.webp', label: 'The roof' },
    { d: 'assets/img/room1-2000.webp', m: 'assets/img/room1-1400.webp', label: 'Chambre Olive' },
    { d: 'assets/img/dining-2000.webp', m: 'assets/img/dining-1400.webp', label: 'The table' }
  ];
  var RIP_MAX = 5, RIP_LIFE = 3.0, TILE = 24, MORPH = 1.15, CYCLE = 4.6;
  var ripples = [];
  var viewIdx = 0, morph = null, morphP = 0, mo = null, sweepDir = 1;
  window.__rippleLog = [];
  window.__hero = { get index() { return viewIdx; }, get morphing() { return !!morph; } };

  function onControl(t) {
    return !!(t && t.closest && t.closest('a, button, input, select, textarea, label, form'));
  }

  if (hero && heroMedia && heroImg && !reduce) {
    var cvs = document.createElement('canvas');
    cvs.className = 'hero-ripple';
    cvs.setAttribute('aria-hidden', 'true');
    heroMedia.appendChild(cvs);
    var ctx = cvs.getContext('2d');
    var isSmallScreen = window.matchMedia('(max-width: 700px)').matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var isSmall = window.matchMedia('(max-width: 700px)').matches;
    var imgs = [], W = 0, H = 0, ready = false, raf = 0;

    function urlFor(i) { return isSmall ? VIEWS[i].m : VIEWS[i].d; }
    function load(i) {
      if (imgs[i]) { return imgs[i]; }
      var im = new Image();
      im.decoding = 'async';
      im.src = urlFor(i);
      im.addEventListener('load', function () { if (i === viewIdx) { ready = false; buildSource(); } kick(); });
      imgs[i] = im;
      return im;
    }

    function buildSource() {
      var r = hero.getBoundingClientRect();
      var nw = Math.round(r.width), nh = Math.round(r.height);
      if (nw < 8 || nh < 8) { return; }
      W = nw; H = nh;
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
      cvs.style.width = W + 'px'; cvs.style.height = H + 'px';
      var im = imgs[viewIdx];
      if (!im || !im.naturalWidth) { return; }
      ready = true;
      cvs.classList.add('is-live');
      paint(performance.now() / 1000);
    }

    function cover(im) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var sc = Math.max(cvs.width / iw, cvs.height / ih) * 1.10;
      return { sc: sc, ox: (cvs.width - iw * sc) / 2, oy: (cvs.height - ih * sc) * 0.42 };
    }

    var pre = [];
    function prepRipples(now) {
      pre.length = 0;
      for (var i = 0; i < ripples.length; i++) {
        var r = ripples[i], age = now - r.t;
        if (age < 0 || age > RIP_LIFE) { continue; }
        var S = Math.max(0.42, Math.min(1.2, W / 1440));
        pre.push({ x: r.x * W, y: r.y * H, front: age * 300 * S, S: S, decay: Math.exp(-age * 0.55), big: r.big || 1 });
      }
    }

    function field(cx, cy) {
      var dx = 0, dy = 0;
      for (var i = 0; i < pre.length; i++) {
        var r = pre[i];
        var vx = cx - r.x, vy = cy - r.y;
        var dist = Math.sqrt(vx * vx + vy * vy) || 0.001;
        var t = (dist - r.front) / (168 * r.S);
        var ring = Math.sin((dist - r.front) / (62 * r.S)) * Math.exp(-t * t) * r.decay;
        var amp = 22 * r.big * r.S * ring;
        dx += (vx / dist) * amp;
        dy += (vy / dist) * amp;
      }
      if (morphP > 0 && mo) {
        var k = Math.pow(1 - morphP, 1.35);
        var mdx = cx - mo.ox, mdy = cy - mo.oy;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        var near = Math.exp(-mdist / (mo.maxR * 0.55)) * 1.6 + 0.25;
        var A = Math.min(30, W * 0.021) * Math.min(1.7, near);
        dx += Math.sin(cy * 0.0135 + morphP * 6.0) * A * k;
        dy += Math.cos(cx * 0.0110 + morphP * 5.0) * A * 0.6 * k;
      }
      return { x: dx, y: dy };
    }

    var lat = null, LC = 0, LR = 0, T = 0;
    function buildLattice() {
      T = TILE * dpr;
      LC = Math.ceil(cvs.width / T); LR = Math.ceil(cvs.height / T);
      var need = (LC + 1) * (LR + 1) * 2;
      if (!lat || lat.length < need) { lat = new Float32Array(need); }
      var gw = LC + 1;
      for (var j = 0; j <= LR; j++) {
        var cy = Math.min(j * T, cvs.height) / dpr;
        for (var i = 0; i <= LC; i++) {
          var d = field(Math.min(i * T, cvs.width) / dpr, cy);
          lat[j * gw + i] = d.x * dpr;
          lat[need / 2 + j * gw + i] = d.y * dpr;
        }
      }
    }

    function drawPass(im, m, alpha, sweep) {
      if (!im || !im.naturalWidth) { return; }
      var gw = LC + 1, off = (gw) * (LR + 1), gx = lat, gy = lat;
      for (var jj = 0; jj < LR; jj++) {
        var y = jj * T, h = Math.min(T, cvs.height - y), a = alpha;
        if (sweep === null) { ctx.globalAlpha = a; }
        for (var ii = 0; ii < LC; ii++) {
          var x = ii * T, w = Math.min(T, cvs.width - x);
          if (sweep !== null) {
            // the new view sweeps in from one edge of the frame, the boundary curling like water
            var u = (x + w * 0.5) / cvs.width;
            var edge = Math.sin((y + h * 0.5) * 0.0075 * dpr + sweep * 7.5) * 0.045
                     + Math.sin((y + h * 0.5) * 0.019 * dpr - sweep * 5.0) * 0.02;
            var q = mo && mo.dir > 0 ? (1 - u) : u;
            a = (sweep * 1.2 - (q + edge)) / 0.20;
            a = a > 1 ? 1 : (a < 0 ? 0 : a);
            if (a <= 0.004) { continue; }
            ctx.globalAlpha = a;
          }
          var k0 = jj * gw + ii, k1 = k0 + 1, k2 = k0 + gw, k3 = k2 + 1;
          var dxl = (gx[k0] + gx[k2]) * 0.5, dxr = (gx[k1] + gx[k3]) * 0.5;
          var dyt = (gy[off + k0] + gy[off + k1]) * 0.5, dyb = (gy[off + k2] + gy[off + k3]) * 0.5;
          ctx.drawImage(im, (x - m.ox) / m.sc, (y - m.oy) / m.sc, w / m.sc, h / m.sc,
            x + dxl, y + dyt, Math.max(1, w + dxr - dxl), Math.max(1, h + dyb - dyt));
        }
      }
      ctx.globalAlpha = 1;
    }

    function paint(now) {
      if (!ready) { return; }
      var p = 0;
      if (morph) {
        p = (now - morph.t0) / MORPH;
        if (p >= 1) { viewIdx = morph.to; morph = null; p = 0; }
      }
      morphP = morph ? p : 0;
      prepRipples(now);
      buildLattice();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      var from = imgs[viewIdx];
      if (morph) {
        var oxp = morph.ox * cvs.width, oyp = morph.oy * cvs.height;
        mo = {
          dir: morph.dir, ox: oxp, oy: oyp,
          maxR: Math.sqrt(Math.max(oxp, cvs.width - oxp) * Math.max(oxp, cvs.width - oxp) +
                          Math.max(oyp, cvs.height - oyp) * Math.max(oyp, cvs.height - oyp))
        };
      }
      drawPass(from, cover(from), 1, null);
      if (morph) {
        var to = imgs[morph.to];
        drawPass(to, cover(to), 1, p);
      }
      morphP = 0;
    }

    function kick() { if (!raf) { raf = requestAnimationFrame(step); } }
    function step() {
      raf = 0;
      var now = performance.now() / 1000;
      for (var i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].t > RIP_LIFE) { ripples.splice(i, 1); }
      }
      if (ready) { paint(now); }
      if (ripples.length || morph) { kick(); }
    }

    function spawn(clientX, clientY, big) {
      var r = hero.getBoundingClientRect();
      if (!r.width) { return; }
      var p = { x: (clientX - r.left) / r.width, y: (clientY - r.top) / r.height };
      ripples.push({ x: p.x, y: p.y, t: performance.now() / 1000, big: big || 1 });
      if (ripples.length > RIP_MAX) { ripples.shift(); }
      window.__rippleLog.push({ x: p.x, y: p.y, clientX: clientX, clientY: clientY });
      kick();
    }

    function show(i, clientX, clientY) {
      if (i === viewIdx || morph) { return; }
      load(i);
      var hr = hero.getBoundingClientRect();
      sweepDir = -sweepDir;
      morph = {
        dir: sweepDir,
        to: i, t0: performance.now() / 1000,
        ox: hr.width ? Math.max(0, Math.min(1, (clientX - hr.left) / hr.width)) : 0.5,
        oy: hr.height ? Math.max(0, Math.min(1, (clientY - hr.top) / hr.height)) : 0.5
      };
      spawn(clientX, clientY, 2.4);
      if (viewLabel) { viewLabel.textContent = VIEWS[i].label; }
      heroViews.forEach(function (b, n) { b.classList.toggle('is-on', n === i); });
      kick();
    }

    var cycleTimer = 0, heroOnScreen = true, autoOn = true;
    function centreOf(b) { var r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function cycle() {
      clearTimeout(cycleTimer);
      cycleTimer = window.setTimeout(function () {
        if (!autoOn || document.hidden || !heroOnScreen) { cycle(); return; }
        if (morph) { cycleTimer = window.setTimeout(cycle, 400); return; }
        var n = (viewIdx + 1) % VIEWS.length, c = centreOf(heroViews[n]);
        show(n, c.x, c.y);
        cycle();
      }, CYCLE * 1000);
    }
    heroViews.forEach(function (b) {
      b.addEventListener('click', function () {
        var c = centreOf(b);
        show(parseInt(b.getAttribute('data-view'), 10), c.x, c.y);
        cycle();
      });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { heroOnScreen = es[0].isIntersecting; }, { threshold: 0.15 }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { cycle(); } });
    cycle();

    load(0);
    if (heroImg.complete) { buildSource(); } else { heroImg.addEventListener('load', buildSource); }
    window.addEventListener('load', function () {
      window.setTimeout(function () { load(1); load(2); load(3); }, 1200);
    });
    window.addEventListener('resize', function () { ready = false; buildSource(); }, { passive: true });

    hero.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || onControl(e.target)) { return; }
      spawn(e.clientX, e.clientY);
    }, { passive: true });
    hero.addEventListener('touchstart', function (e) {
      if (!e.touches || !e.touches[0] || onControl(e.target)) { return; }
      spawn(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
  } else if (heroViews.length) {
    heroViews.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = parseInt(b.getAttribute('data-view'), 10), v = VIEWS[i];
        if (!v) { return; }
        var small = window.matchMedia('(max-width: 700px)').matches;
        var src = heroMedia ? heroMedia.querySelector('picture source') : null;
        if (src) { src.setAttribute('srcset', small ? v.m : v.d); }
        if (heroImg) { heroImg.removeAttribute('srcset'); heroImg.src = small ? v.m : v.d; }
        if (viewLabel) { viewLabel.textContent = v.label; }
        heroViews.forEach(function (x, n) { x.classList.toggle('is-on', n === i); });
      });
    });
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
