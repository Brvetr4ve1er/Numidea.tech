/* ============================================================
   Numedia Labs — the home hero's motion (2026-12-05).
   carry.js loads this after the first paint; the hero is whole without it
   (assets/hero/hero.css). Every motion here ends: the ASCII rain settles,
   the terminal makes one round of its four cartridges, the letter writes
   itself once, Yasser breathes once on arrival and once on hover.
   Reduced motion: nothing moves, everything shows in its final state.
   The terminal adapts « Pip-Boy » from Uiverse.io:
   From Uiverse.io by Gidarx - https://uiverse.io/Gidarx/moody-falcon-73
   MIT License, Copyright (c) Gidarx (Gidarx)
   ============================================================ */
(function () {
  'use strict';
  var hero = document.querySelector('.nh');
  if (!hero || hero.__nh) return;
  hero.__nh = 1;
  var me = document.currentScript;
  if (me && me.src && !document.querySelector('link[href*="hero/hero-motion.css"]')) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = me.src.replace(/hero\.js(\?|$)/, 'hero-motion.css$1'); document.head.appendChild(l);
  }
  /* the client handheld (styles.css "a handheld"): the pad moves the frame over the two-by-two logos, OK follows the
     framed link; hover and focus move it too, and the arrow keys once a logo has the focus */
  var fz = document.querySelector('.fz');
  if (fz) {
    var cls = [].slice.call(fz.querySelectorAll('.cl')), no = fz.querySelector('.fz-n'), at = 0;
    var pick = function (n) { at = n; cls.forEach(function (c, k) { c.classList.toggle('on', k === n); }); no.textContent = '0' + (n + 1) + '/04'; };
    /* up 0, right 1, down 2, left 3; two by two and wrapping, only the axis counts (so Arabic needs nothing) */
    var step = function (d) { return at ^ (d % 2 ? 1 : 2); };
    cls.forEach(function (c, k) {
      c.addEventListener('pointerenter', function () { pick(k); });
      c.addEventListener('focus', function () { pick(k); });
      c.addEventListener('keydown', function (e) {
        var d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
        if (d < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); cls[step(d)].focus();
      });
    });
    fz.querySelector('.fz-pad').addEventListener('click', function (e) {
      if (e.target.tagName === 'B') cls[at].click();
      else if (e.target.tagName === 'I') pick(step([].indexOf.call(this.children, e.target)));
    });
    pick(0);
  }
  /* the home intro (hub/intro.js) covers the hero first: the motion starts when it ends, not under it */
  var D = document.documentElement;
  if (D.classList.contains('nx-intro-on') || D.classList.contains('nx-intro-pending')) document.addEventListener('intro:done', start, { once: true });
  else start();
  function start() {
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WIDE = matchMedia('(min-width: 960px)');
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var raf = window.requestAnimationFrame.bind(window);

  /* 0. the arrival: one preset, played by the motion player (both after this script; none of it under reduced motion) */
  if (!RM && me && me.src) {
    var mURL = function (p) { return me.src.replace(/hero\/hero\.js(\?|$)/, p + '$1'); };
    var go = function () {
      window.NLMotion.load(mURL('motion/presets/hero-arrival.json')).then(function (p) { window.NLMotion.create(hero, p); }).catch(function () {});
    };
    if (window.NLMotion) go();
    else { var ms = document.createElement('script'); ms.src = mURL('motion/motion.js'); ms.async = true; ms.onload = go; document.head.appendChild(ms); }
  }

  /* 1. Yasser breathes when the pointer reaches him (on arrival, the preset breathes him) */
  var yas = hero.querySelector('.nh-base .nh-yas');
  function breath() {
    if (RM || !yas) return;
    yas.classList.remove('is-breath'); void yas.offsetWidth; yas.classList.add('is-breath');
  }

  /* 2. the ink spotlight and the depth: wide screens with a fine pointer only */
  var fig = hero.querySelector('.nh-fig');
  if (fig && FINE && !RM) {
    var base = fig.querySelector('.nh-base');
    var ink = base.cloneNode(true);
    ink.className = 'nh-l nh-ink';
    ink.querySelectorAll('img,source').forEach(function (n) { n.removeAttribute('fetchpriority'); });
    base.after(ink);
    hero.classList.add('is-lens');
    var layers = [].slice.call(fig.querySelectorAll('.nh-n1,.nh-n2,.nh-yas'));
    var depth = function (el) { return el.classList.contains('nh-yas') ? 10 : el.classList.contains('nh-n1') ? -4 : -3; };
    var tx = 0, ty = 0, cx = 0, cy = 0, r = 0, rT = 0, sx = -999, sy = -999, ticking = 0;
    var tick = function () {
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12; r += (rT - r) * 0.18;
      layers.forEach(function (el) { var d = depth(el); el.style.translate = (cx * d).toFixed(2) + 'px ' + (cy * d).toFixed(2) + 'px'; });
      hero.style.setProperty('--sr', r.toFixed(1) + 'px');
      if (Math.abs(tx - cx) + Math.abs(ty - cy) + Math.abs(rT - r) > 0.05) raf(tick); else ticking = 0;
    };
    hero.addEventListener('pointermove', function (e) {
      if (!WIDE.matches) return;
      var b = fig.getBoundingClientRect();
      tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5);
      sx = e.clientX - b.left; sy = e.clientY - b.top;
      hero.style.setProperty('--sx', sx + 'px'); hero.style.setProperty('--sy', sy + 'px');
      rT = e.target.closest('.offer-h,.offer-body,.nt,.nh-letter') ? 0 : 120;
      if (!ticking) { ticking = 1; raf(tick); }
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; rT = 0; if (!ticking) { ticking = 1; raf(tick); } });
    fig.addEventListener('pointerenter', breath);
  }

  /* 3. the project terminal: a cartridge picks the project (its screen print in crt/; its label from lab/ sits on the cartridge), the tab bar picks the view; one round, then it rests */
  var nt = hero.querySelector('.nt');
  if (nt) {
    var carts = [].slice.call(nt.querySelectorAll('.nt-cart'));
    var tabs = [].slice.call(nt.querySelectorAll('.nt-bot button'));
    var shot = nt.querySelector('.nt-projet'), img = shot.querySelector('img');
    var vals = nt.querySelectorAll('.nt-list b');
    var cap = nt.querySelector('.nt-cap');
    var ci = 0, auto = true, rounds = 0;
    var data = carts.map(function (a) {
      var k = a.getAttribute('data-k'), card = document.getElementById('w-' + k) || document.createElement('div');
      var t = card.querySelector('h3 a'), cat = card.querySelector('.cat'), gain = card.querySelector('.gain span'), live = card.querySelector('.actions a');
      return {
        k: k,
        name: t ? t.firstChild.textContent.trim() : a.textContent,
        cat: cat ? cat.textContent : '',
        gain: gain ? gain.textContent : '',
        live: live ? live.href : '',
        sheet: t ? t.getAttribute('href') : '',
        alt: (card.querySelector('.thumb img') || {}).alt || ''
      };
    });
    var replay = function (c) { if (RM) return; nt.classList.remove(c); void nt.offsetWidth; nt.classList.add(c); };
    var fill = function () {
      var d = data[ci];
      nt.querySelector('.nt-no').textContent = ('0' + (ci + 1)).slice(-2);
      vals[0].textContent = d.name; vals[1].textContent = d.cat; vals[2].textContent = d.gain;
      cap.firstChild.textContent = d.name; cap.lastChild.textContent = d.cat;
      if (d.sheet) { shot.setAttribute('href', d.sheet); nt.querySelector('.nt-sheet').setAttribute('href', d.sheet); }
      if (d.live) nt.querySelector('.nt-go').setAttribute('href', d.live);
      carts.forEach(function (a, i) { if (i === ci) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    var insert = function (i) {
      ci = i;
      var d = data[i], im = new Image();
      im.src = img.getAttribute('src').replace(/crt\/[a-z]+\./, 'crt/' + d.k + '.');
      (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () {
        img.src = im.src; if (d.alt) img.alt = d.alt; fill(); replay('on');
      });
    };
    var tab = function (t) {
      nt.setAttribute('data-tab', t);
      var on = tabs.filter(function (b) { return b.getAttribute('data-t') === t; })[0];
      nt.querySelector('.nt-title').textContent = on ? on.textContent : t;
      tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === on)); });
      replay('sw');
    };
    carts.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); auto = false; insert(i); }); });
    tabs.forEach(function (b) { b.addEventListener('click', function () { auto = false; tab(b.getAttribute('data-t')); }); });
    fill();
    data.slice(1).forEach(function (d) { var p = new Image(); p.src = img.getAttribute('src').replace(/crt\/[a-z]+\./, 'crt/' + d.k + '.'); });
    var cycle = function () {
      if (RM) return;
      setTimeout(function () {
        if (!auto || rounds >= data.length - 1 || document.hidden) return;
        rounds++; insert((ci + 1) % data.length); cycle();
      }, 5200);
    };
    setTimeout(cycle, 2600);
  }

  /* 4. the letter (its greeting and its seal arrive with the preset): the button (or a tap) pulls out the contract */
  var letter = document.querySelector('.nh-letter');   // in the contact section since the restraint pass (2026-12-13)
  if (letter) {
    var invB = letter.querySelector('.nh-inv-b');
    var invShut = invB.textContent;   // the button names what it does: « Voir les conditions » / « Masquer les conditions » (hero.invBx)
    var setInv = function (on) {
      letter.classList.toggle('is-inv', on); invB.setAttribute('aria-expanded', String(on));
      var L = window.I18N || {}; invB.textContent = on ? (L['hero.invBx'] || invShut) : (L['hero.invB'] || invShut);
    };
    invB.addEventListener('click', function () { setInv(!letter.classList.contains('is-inv')); });
    letter.addEventListener('keydown', function (e) { if (e.key === 'Escape' && letter.classList.contains('is-inv')) { setInv(false); invB.focus(); } });
    document.addEventListener('pointerdown', function (e) { if (letter.classList.contains('is-inv') && !letter.contains(e.target)) setInv(false); }, { passive: true });
  }

  /* 5. the ASCII rain on the paper: about 4.5 s at 20 fps, then it settles into a still grid;
        on a fine pointer the lens repaints only while the pointer moves */
  var cv = hero.querySelector('.nh-ascii');
  if (cv && cv.getContext) {
    var cx2 = cv.getContext('2d'), DPR = Math.min(2, window.devicePixelRatio || 1);
    var G = '·+:01NUMIDEA<>/{}نوميديا', CELL = 22, W = 0, H = 0, cols = 0, rows = 0, heads = [], lx = -999, ly = -999, t0 = 0, rain = !RM;
    var css = getComputedStyle(hero);
    var C_DOT = css.getPropertyValue('--nl-line').trim() || '#937F6B', C_RED = css.getPropertyValue('--nl-red').trim() || '#A34135';
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var size = function () {
      var b = cv.getBoundingClientRect(); W = b.width; H = b.height;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cx2.setTransform(DPR, 0, 0, DPR, 0, 0);
      cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
      heads = []; for (var i = 0; i < cols; i++) heads.push(-rnd() * rows);
    };
    var draw = function (now) {
      var t = (now - t0) / 1000;
      cx2.clearRect(0, 0, W, H);
      cx2.font = '12px ' + (css.getPropertyValue('--font-mono') || 'monospace');
      cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
        var x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
        var band = Math.sin(r * 0.35 + c * 0.12) > 0.55;
        var dx = x - lx, dy = y - ly, near = dx * dx + dy * dy < 180 * 180;
        var g = band ? '+' : '·', col = C_DOT, a = band ? 0.35 : 0.22;
        if (rain) {
          var h = heads[c] + t * 14, d = h - r;
          if (d >= 0 && d < 7) { g = G[(c * 7 + r * 13 + Math.floor(t * 8)) % G.length]; a = 0.55 - d * 0.07; if (d < 1) col = C_RED; }
        }
        if (near) { col = C_RED; a = Math.max(a, 0.5); if ((c + r) % 3 === 0) g = G[(c + r) % G.length]; }
        cx2.globalAlpha = a; cx2.fillStyle = col; cx2.fillText(g, x, y);
      }
      cx2.globalAlpha = 1;
    };
    var last = 0, loop = function (now) {
      if (now - last > 48) { last = now; draw(now); }
      if (now - t0 < 4500) raf(loop); else { rain = false; draw(now); }
    };
    size();
    t0 = performance.now();
    if (rain) raf(loop); else draw(t0);
    var rt = 0;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); draw(performance.now()); }, 150); }, { passive: true });
    if (FINE && !RM) {
      var pend = 0;
      hero.addEventListener('pointermove', function (e) {
        var b = cv.getBoundingClientRect(); lx = e.clientX - b.left; ly = e.clientY - b.top;
        if (!rain && !pend) { pend = 1; raf(function () { pend = 0; draw(performance.now()); }); }
      }, { passive: true });
      hero.addEventListener('pointerleave', function () { lx = ly = -999; if (!rain) draw(performance.now()); });
    }
  }
  }
})();
