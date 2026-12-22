/* ============================================================
   Numedia Labs — Kūro's marks (the Zelda-feel plan, slice Z2, 2026-11-28).

   Small oddities Kūro left across the site: a paw print in a margin, a
   crooked stamp, a little lantern. Tapping one finds it: it pops, the
   dock's Yasser laughs and Kūro looks smug, and it never comes back on this
   device. Nobody is told how many there are, and nothing is lost by missing
   one (the plan's rule: no total, no reward that matters, a joke at the end).

   The glance: when the visitor has been still for a while, Yasser's eyes turn
   toward a mark that is on screen and not yet found, or else toward a link to
   a page of the site this device has not opened yet. Once per target and per
   visit, never while he talks, never while the dock is away. Only where a dock
   answers W.__castLook (cast.js): since 2026-12-15 no page loads the dock, so
   the glance waits, idle.

   Loaded by assets/carry.js once the page is idle (cast.js loaded it before
   2026-12-15, when the hidden dock stopped loading), with its own sheet,
   marks.css, fetched only where a mark or the passport is. Marks sit in
   the document's own coordinates (absolute children of <body>), so they move
   nothing in the page. Saved in localStorage `numidea-marks` {v:1, f:{id:t}};
   pages seen in `numidea-pages` {v:1, p:{path:1}}.
   ============================================================ */
(function () {
  var d = document, W = window, html = d.documentElement;
  if (W.__numideaMarks) return; W.__numideaMarks = 1;
  if (!d.body || !d.querySelector) return;
  var me = d.currentScript || d.querySelector('script[src*="cast/marks.js"]');
  var SHEET = (me ? me.src : '/assets/cast/marks.js').replace(/marks\.js(\?.*)?$/, 'marks.css$1');

  var store = function (k, v) { try { if (v === undefined) return JSON.parse(W.localStorage.getItem(k) || 'null'); W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motionOn = function () { return !RM && !html.classList.contains('motion-off'); };
  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; };
  var path = location.pathname.replace(/^\/(en|ar)\//, '/').replace(/index\.html$/, '');

  /* every page this device has opened, for the glance toward the ones it has not */
  var seen = store('numidea-pages'); if (!seen || seen.v !== 1 || typeof seen.p !== 'object') seen = { v: 1, p: {} };
  if (!seen.p[path]) { seen.p[path] = 1; store('numidea-pages', seen); }

  /* the marks: page (path), anchor (a selector on that page), where on the anchor's box (x, y as fractions), kind, tilt.
     Re-seated 2026-12-08 (owner's visual-sweep pick): each spot is clear of every line of text and every link at 390,
     1440 and Arabic 360, so a trace sits in a margin or on a section's seam, never on words or a footer's link grid.
     2026-12-15: the home's three and the price guide's two are gone with the cast there (carry.js no longer brings it to
     those pages, owner approved); left in, « every trace » (found() === MARKS.length) could never be reached. */
  var MARKS = [
    { id: 'studio-wedge', page: '/hub/', sel: '#wedge', x: .98, y: 0, k: 'paw', r: -14 },
    { id: 'studio-preview', page: '/hub/', sel: '#preview', x: .02, y: 1, k: 'stamp', r: 7 },
    { id: 'scene-index', page: '/scene/', sel: '#others', x: 1, y: .5, k: 'paw', r: 40 },
    { id: 'comptoir-sign', page: '/comptoir/', sel: 'header.c-sign', x: .12, y: .88, k: 'paw', r: -30 },
    { id: 'shelf-passport', page: '/hub/lanterne/', sel: '#passeport', x: .96, y: 0, k: 'paw', r: 12 },
    { id: 'shelf-foot', page: '/hub/lanterne/', sel: 'footer.st-foot', x: .04, y: .96, k: 'lamp', r: -6 },
    { id: 'bible-kuro', page: '/hub/bible/', sel: '#kuro', x: .96, y: .04, k: 'paw', r: 22 },
    { id: 'bible-day', page: '/hub/bible/', sel: '#day', x: .3, y: 1, k: 'stamp', r: -12 }
  ];
  var WORDS = {
    fr: { mark: 'Une trace de Kūro', found: 'Trouvé. Kūro fait semblant de rien.', all: 'Toutes les traces. Kūro s’est endormi sur votre passeport.', tally: 'Traces de Kūro trouvées : {n}' },
    en: { mark: 'A trace of Kūro', found: 'Found. Kūro pretends it was nothing.', all: 'Every trace. Kūro fell asleep on your passport.', tally: 'Kūro’s traces found: {n}' },
    ar: { mark: 'أثر من كورو', found: 'وجدته. كورو يتظاهر بأن شيئًا لم يحدث.', all: 'كل الآثار. نام كورو على جواز سفرك.', tally: 'آثار كورو التي وجدتها: {n}' }
  };
  var w = function (k) { return (WORDS[lang()] || WORDS.fr)[k]; };

  var got = store('numidea-marks'); if (!got || got.v !== 1 || typeof got.f !== 'object') got = { v: 1, f: {} };
  var found = function () { return Object.keys(got.f).filter(function (id) { return MARKS.some(function (m) { return m.id === id; }); }).length; };

  /* the drawings: our own felt-tip shapes on a 32 x 32 box */
  var NS = 'http://www.w3.org/2000/svg';
  var SHAPES = {
    paw: ['M16 17c-5 0-8 4-8 7 0 2 2 3 4 3h8c2 0 4-1 4-3 0-3-3-7-8-7z', 'M6 13a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0zM11 7a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0zM16.4 7a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0zM21 13a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0z'],
    stamp: ['M4 4h24v24H4zM8 8h16v16H8z', 'M12 20c0-3 2-6 4-6s4 3 4 6z'],
    lamp: ['M13 4h6l2 4H11zM11 8h10v14H11zM9 22h14v4H9z', 'M16 12c2 2 2 4 2 5a2 2 0 0 1-4 0c0-1 0-3 2-5z']
  };
  function draw(k) {
    var sv = d.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 32 32'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('focusable', 'false');
    SHAPES[k].forEach(function (p, i) { var pa = d.createElementNS(NS, 'path'); pa.setAttribute('d', p); if (k === 'stamp' && i === 0) pa.setAttribute('fill-rule', 'evenodd'); sv.appendChild(pa); });
    return sv;
  }

  /* a short tink, only when the visitor turned sound on (the Find's button, hub/game.js: numidea-sound) */
  var ac = null;
  function tink() {
    var on = false; try { on = W.localStorage.getItem('numidea-sound') === 'on'; } catch (e) {}
    var AC = W.AudioContext || W.webkitAudioContext; if (!on || !AC || !motionOn()) return;
    try {
      ac = ac || new AC(); var t0 = ac.currentTime + 0.02, out = ac.createGain(); out.gain.value = 0.14; out.connect(ac.destination);
      [[1318.5, 0], [1975.5, 0.07]].forEach(function (n) {
        var g = ac.createGain(), o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(1, t0 + n[1] + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 0.4);
        o.connect(g); g.connect(out); o.start(t0 + n[1]); o.stop(t0 + n[1] + 0.45);
      });
    } catch (e) {}
  }

  /* the look of the marks lives in marks.css (.ck-*): asked for once, and the marks go in when it has come (or failed),
     never as bare buttons before it */
  function sheet(then) {
    var l = d.querySelector('link[href*="cast/marks.css"]');
    if (l && (l.sheet || l.__done)) return then();
    if (!l) { l = d.createElement('link'); l.rel = 'stylesheet'; l.href = SHEET; d.head.appendChild(l); }
    var once = function () { l.__done = 1; if (once.done) return; once.done = 1; then(); };
    l.addEventListener('load', once); l.addEventListener('error', once);
  }
  var live = null, here = [];
  function say(text) {
    if (!live) { live = d.createElement('p'); live.className = 'ck-live'; live.setAttribute('aria-live', 'polite'); d.body.appendChild(live); }
    live.textContent = text;
  }

  /* on a dark band the ink would vanish: the first painted background up the tree decides (paper-coloured mark there) */
  function dark(a) {
    for (var n = a; n && n.nodeType === 1; n = n.parentNode) {
      var c = getComputedStyle(n).backgroundColor, v = c && c.match(/[\d.]+/g);
      if (v && (v.length < 4 || +v[3] > .5)) return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 < .45;
    }
    return false;
  }
  function place(m) {
    var a = d.querySelector(m.sel); if (!a) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'ck-mark ck-mark--' + m.k;
    b.setAttribute('aria-label', w('mark')); b.title = w('mark'); b.setAttribute('data-ck', m.id);
    b.style.setProperty('--ck-r', m.r + 'deg');
    b.appendChild(draw(m.k));
    if (dark(a)) b.classList.add('ck-mark--on-dark');
    b.addEventListener('click', function () { find(m, b); });
    var inside = getComputedStyle(a).contentVisibility === 'auto';
    (inside ? a : d.body).appendChild(b);
    here.push({ m: m, a: a, b: b, in: inside });
  }
  /* Inside its anchor (2026-11-30): a section with content-visibility:auto (the Studio's, hub/) is laid out for real
     only as it nears the screen, frame after frame for a quarter second around the network going quiet, and each pass
     moved the marks anchored to it (20 to 780px); re-placed by script 120ms later, that was a write after load, the
     reduced-motion watch's « script still moving things » (keys.mjs hub/ rm). Such a section is the containing block of
     its absolute children (layout containment), so the mark goes inside it and its height is a percentage: it follows
     the section with no script. Only its start/end clamp is in pixels, and that moves with the width alone. Every other
     anchor keeps the mark in <body>, placed by script as before. The numbers are the same either way: the drawing's
     centre at (x, y) of the anchor's box, kept 12px inside the start edge and 62px inside the end edge of the page. */
  var set = function (e, k, v) { if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); };
  function put() {
    var sx = W.scrollX || 0, sy = W.scrollY || 0, rtl = html.getAttribute('dir') === 'rtl';
    here.forEach(function (h) {
      var r = h.a.getBoundingClientRect(); if (!r.width && !r.height) { if (!h.b.hidden) h.b.hidden = true; return; }
      if (h.b.hidden) h.b.hidden = false;
      var x = rtl ? 1 - h.m.x : h.m.x;
      /* kept 8px inside the page edge: a mark past it (tilted, it spans ~45px) would make a phone scroll sideways.
         2026-11-28: the button is a 44px target now (marks.css, the 32px drawing inside a 6px pad, vbugs SMALLTAP), so the
         centre stays where the drawing was and the clamp leaves room for the tilted 44px box (about 62px, 9px past the box on
         each side: 2026-11-29, at 8px from the start edge it ran 1px past an Arabic phone's edge, audit « scene ar m ») */
      var vw = html.clientWidth;
      if (h.in) {
        var ox = Math.round(r.left + h.a.clientLeft);
        set(h.b, 'left', 'clamp(' + (12 - ox) + 'px, calc(' + +(x * 100).toFixed(2) + '% - 22px), ' + (vw - 62 - ox) + 'px)');
        set(h.b, 'top', 'calc(' + +(h.m.y * 100).toFixed(2) + '% - 22px)');
        return;
      }
      var lx = Math.min(Math.max(r.left + r.width * x - 22, 12), vw - 62);
      // a re-place after the page settles can land a rounding pixel away: leave a mark that is already there alone
      var L = Math.round(lx + sx), T = Math.round(r.top + sy + r.height * h.m.y - 22);
      if (h.L == null || Math.abs(L - h.L) > 1) { h.L = L; h.b.style.left = L + 'px'; }
      if (h.T == null || Math.abs(T - h.T) > 1) { h.T = T; h.b.style.top = T + 'px'; }
    });
  }
  function find(m, b) {
    if (got.f[m.id]) return;
    got.f[m.id] = Date.now(); store('numidea-marks', got);
    tink();
    var all = found() === MARKS.length;
    say(all ? w('all') : w('found'));
    try { d.dispatchEvent(new CustomEvent('numidea:mark', { detail: { id: m.id, all: all } })); } catch (e) {}
    // the found mark goes: the keyboard moves on to what follows it in the page, not back to BODY (2026-11-29 review)
    if (d.activeElement === b) {
      var fs = [].filter.call(d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,summary,[tabindex]:not([tabindex="-1"])'), function (x) { return x !== b && x.offsetParent !== null; });
      var nx = fs.filter(function (x) { return b.compareDocumentPosition(x) & 4; })[0] || fs[fs.length - 1];
      if (nx) try { nx.focus({ preventScroll: true }); } catch (e) {}
    }
    b.disabled = true; b.classList.add('is-found');
    setTimeout(function () { b.remove(); here = here.filter(function (h) { return h.b !== b; }); tally(); }, motionOn() ? 520 : 0);
  }

  /* the passport (the Librairie's #passeport): how many found, never out of how many; Kūro asleep there once all are */
  function tally() {
    var pp = d.getElementById('passeport'); if (!pp) return;
    var n = found(), p = pp.querySelector('.ck-tally');
    if (!n) { if (p) p.remove(); return; }
    if (!p) { p = d.createElement('p'); p.className = 'ck-tally'; pp.appendChild(p); }
    p.textContent = w('tally').replace('{n}', n);
    p.classList.toggle('is-all', n === MARKS.length);
  }

  var mine = MARKS.filter(function (m) { return m.page === path && !got.f[m.id]; });
  var start = function () { mine.forEach(place); put(); tally(); };
  if (mine.length || d.getElementById('passeport')) sheet(start); else start();
  var pT = 0, again = function () { if (pT) return; pT = setTimeout(function () { pT = 0; put(); }, 120); };
  W.addEventListener('resize', again, { passive: true });
  if (W.ResizeObserver) new ResizeObserver(again).observe(d.body);
  W.addEventListener('load', put);
  new MutationObserver(function () { here.forEach(function (h) { h.b.setAttribute('aria-label', w('mark')); h.b.title = w('mark'); }); tally(); put(); }).observe(html, { attributes: true, attributeFilter: ['lang', 'dir'] });

  /* ---- the glance ---- */
  var quiet = Date.now(), looked = {};
  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { W.addEventListener(e, function () { quiet = Date.now(); }, { passive: true }); });
  var inView = function (r) { return r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40 && r.right > 0 && r.left < innerWidth; };
  function target() {
    for (var i = 0; i < here.length; i++) {
      var h = here[i], r = h.b.getBoundingClientRect();
      if (!looked['m:' + h.m.id] && inView(r)) return { key: 'm:' + h.m.id, r: r };
    }
    var links = d.querySelectorAll('main a[href], nav a[href]');
    for (var j = 0; j < links.length; j++) {
      var a = links[j], u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { continue; }
      if (u.origin !== location.origin) continue;
      var p = u.pathname.replace(/^\/(en|ar)\//, '/').replace(/index\.html$/, '');
      if (p === path || seen.p[p] || !/\/$/.test(p)) continue;
      var ra = a.getBoundingClientRect();
      if (!looked['p:' + p] && inView(ra)) return { key: 'p:' + p, r: ra };
    }
    return null;
  }
  setInterval(function () {
    if (d.hidden || Date.now() - quiet < 7000 || !W.__castLook) return;
    var tg = target(); if (!tg) return;
    if (W.__castLook(tg.r)) looked[tg.key] = 1;
  }, 3000);
})();
