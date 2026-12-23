/* assets/bar/hud-fx.js — the HUD bar's live layer, with hud-fx.css (owner, 2026-12-18: the bar "feels like it's
   lacking something"; what it lacked was la Galerie's life). Loaded once the page is idle by carry.js or bar.js.
   1. a slow light across the bar (CSS);
   2. a door's word decodes when it is pointed at or focused, and the current door decodes once on arrival.
   The link keeps its name for assistive tech while its letters run. Nothing moves under reduced motion or the
   comfort switch; nothing decodes in Arabic (the letters are not a code there). */
(function () {
  'use strict';
  var d = document, H = d.documentElement;
  if (window.nlbFx) return; window.nlbFx = 1;
  var bars = [].slice.call(d.querySelectorAll('.navbar .nav-inner,.st-nav,.mast,.nlb-hud,.gx-top'));
  if (!bars.length) return;
  var ar = (H.lang || '').slice(0, 2) === 'ar' || H.dir === 'rtl';
  var still = function () { return H.hasAttribute('data-calm') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var mk = function (tag, cls) { var e = d.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; };

  bars.forEach(function (bar) {
    if (bar.classList.contains('gx-top')) return;   // la Galerie has its own light
    if (getComputedStyle(bar).position === 'static') bar.style.position = 'relative';
    bar.appendChild(mk('span', 'hx-sweep'));
  });

  /* one fixed bar at a time on phones (site plan step 6): once a lesson's own bar (.mini) sticks to the top,
     the bottom tabs step aside, and come back as soon as it lets go */
  var mini = d.querySelector('.mini'), tabs = d.querySelector('.m-tabs');
  if (mini && tabs) {
    var raf = 0, chk = function () { raf = 0; H.classList.toggle('hx-read', mini.offsetHeight > 0 && mini.getBoundingClientRect().top <= 1 && window.scrollY > 0); };
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(chk); }, { passive: true }); chk();
  }

  /* the decode: letters run from a code alphabet into the word, left to right, in about a third of a second */
  if (ar) return;
  var CODE = '▪▫/\\<>_#01NMD×+';
  var run = function (s) {
    if (still() || s.dataset.hxOn) return;
    var word = s.dataset.hxWord || (s.dataset.hxWord = s.textContent), n = word.length, f = 0, F = 14;
    var a = s.closest('a,button'); if (a && !a.hasAttribute('aria-label')) { a.setAttribute('aria-label', word); a.dataset.hxLab = '1'; }
    s.dataset.hxOn = '1'; s.classList.add('hx-run');
    var step = function () {
      f++;
      var k = Math.floor(n * f / F), out = word.slice(0, k);
      for (var i = k; i < n; i++) out += word[i] === ' ' ? ' ' : CODE[(Math.random() * CODE.length) | 0];
      s.textContent = out;
      if (f < F) setTimeout(step, 24);
      else { s.textContent = word; s.classList.remove('hx-run'); delete s.dataset.hxOn; delete s.dataset.hxWord; if (a && a.dataset.hxLab) { a.removeAttribute('aria-label'); delete a.dataset.hxLab; } }
    };
    step();
  };
  var target = function (e) {
    var a = e.target.closest && e.target.closest('.cmd-bar .cmd-slab');
    return a && bars.some(function (b) { return b.contains(a); }) && a.querySelector('span:last-child');
  };
  d.addEventListener('pointerover', function (e) { var s = target(e); if (s && !(e.relatedTarget && s.parentNode.contains(e.relatedTarget))) run(s); });
  d.addEventListener('focusin', function (e) { var s = target(e); if (s) run(s); });
  bars.forEach(function (b) { var c = b.querySelector('.cmd-bar .cmd-slab[aria-current] span:last-child'); if (c) setTimeout(function () { run(c); }, 300); });
})();
