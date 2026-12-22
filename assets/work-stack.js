/* ============================================================
   NUMEDIA LABS — Réalisations as a case stack (2026-12-07, owner)
   The owner's "Case Stack Scroll" (a React + GSAP component) rebuilt
   without either: the projects filed like folders in a drawer, the nearest
   facing you and the ones behind showing only their kraft tab, inside a CRT
   monitor with an index on one side and the project's dossier on the other.

   index.html holds the content: #ws .ws-dossier has one <article> per
   project (its dossier: facts from its sheet in scene/, links). Without this
   script they are simply listed. With it:
   - the stack (.ws-stage) is built from each article's data-shot, data-host
     and title; it is decorative (the whole screen is aria-hidden),
   - the index (.ws-ix) gets one button per article: the control a keyboard
     or screen-reader user uses (arrow keys move, aria-current marks it),
   - one dossier shows at a time (the others are hidden),
   - the page's own scroll rolls the stack while the section is pinned
     (sticky): it never takes the wheel or a swipe from the page, which the
     original did (it trapped anyone scrolling past it),
   - a link to #w-<slug> (the proof band's logos) selects that project.
   Under prefers-reduced-motion the stack moves without easing and the
   screen's blink and glitch are off (styles.css too).
   ============================================================ */
(function () {
  'use strict';
  /* data-shot paths are written from the site root (assets/work/…); /en/ and /ar/ share this file, so resolve them
     against the folder above this script (2026-12-21: on /en/ and /ar/ every capture 404ed and the CRT stayed black) */
  var me = document.currentScript && document.currentScript.src;
  var site = me ? new URL('../', me) : null;
  var at = function (p) { return p && site && !/^(\/|[a-z]+:)/i.test(p) ? new URL(p, site).href : p; };
  var root = document.getElementById('ws');
  if (!root || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;
  var dossier = root.querySelector('.ws-dossier');
  /* the palette swatches carry their colour as data-c (no inline style in the HTML: html-validate); the hex is in the sr-only text */
  [].forEach.call(dossier.querySelectorAll('.ws-sw i[data-c]'), function (i) { i.style.background = i.getAttribute('data-c'); });
  var arts = [].slice.call(dossier.querySelectorAll(':scope > article'));
  var n = arts.length;
  if (n < 2) return;
  var crt = root.querySelector('.ws-crt'), stage = root.querySelector('.ws-stage'), ix = root.querySelector('.ws-ix'), nav = root.querySelector('.ws-index');
  var ctl = root.querySelector('.ws-ctl');
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = function () { return mq.matches; };
  var pad = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
  var N = pad(n - 1);

  /* the cards and the index, from the articles */
  var titleOf = function (a) { var t = a.querySelector('.ws-t'); return t ? t.textContent : a.id; };
  var cards = arts.map(function (a, i) {
    var c = document.createElement('div');
    c.className = 'ws-card';
    var tab = document.createElement('span'); tab.className = 'ws-tab'; tab.dir = 'ltr';
    var em = document.createElement('em'); em.textContent = pad(i);
    var b = document.createElement('b'); b.textContent = titleOf(a);
    var h = document.createElement('span'); h.textContent = a.getAttribute('data-host') || titleOf(a);
    tab.appendChild(em); tab.appendChild(b); tab.appendChild(h);
    var shot = document.createElement('span'); shot.className = 'ws-shot';
    var img = document.createElement('img');
    img.alt = ''; img.width = 720; img.height = 450; img.decoding = 'async'; img.draggable = false;
    img.loading = 'lazy';
    var s1 = at(a.getAttribute('data-shot')), s2 = at(a.getAttribute('data-shot2'));
    if (s2) { img.srcset = s1 + ' 720w, ' + s2 + ' 1440w'; img.sizes = '(min-width:720px) 560px, 88vw'; }
    img.src = s1;
    shot.appendChild(img);
    c.appendChild(tab); c.appendChild(shot);
    stage.appendChild(c);
    return c;
  });
  // the index in two groups (sales page audit, 2026-12-09): client work first, then the studio's own
  // products and demos (data-st own|demo), each under a label (.ws-grp's two spans, baked per language)
  var grp = root.querySelector('.ws-grp'), grpSeen = {};
  var items = arts.map(function (a, i) {
    var g = /^(own|demo)$/.test(a.getAttribute('data-st') || '') ? 1 : 0;
    if (grp && !grpSeen[g] && grp.children[g]) {
      grpSeen[g] = 1;
      var h = document.createElement('li'); h.className = 'ws-ix-h'; h.setAttribute('aria-hidden', 'true');
      h.textContent = grp.children[g].textContent; ix.appendChild(h);
    }
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    var no = document.createElement('i'); no.textContent = pad(i);
    var t = document.createElement('span'); t.textContent = titleOf(a); t.dir = 'ltr';
    var st = a.querySelector('.ws-st');
    var sm = document.createElement('small'); sm.textContent = st ? st.textContent : '';
    t.appendChild(sm);
    b.appendChild(no); b.appendChild(t);
    b.setAttribute('aria-controls', a.id);
    li.appendChild(b); ix.appendChild(li);
    return b;
  });

  root.classList.add('ws--on');
  nav.hidden = false; crt.hidden = false; if (ctl) ctl.hidden = false;

  var S = { roll: 0, target: 0, cw: 400, ch: 260, front: -1 };
  var STEP = 20;   // vh of page scroll per project (30 until 2026-12-22: nine projects held the page for three and a half screens)

  /* restraint pass (2026-12-13, the owner took the recommended picks): the slanted 3D pile, the hover lift and the monitor's
     HUD are gone. The stage shows one flat capture, the chosen project's, as large as the screen allows;
     the page scroll still walks the projects while the section is pinned, and the index and dossier stay. */
  function size() {
    var w = stage.clientWidth, h = stage.clientHeight;
    var tab = 30;
    S.cw = Math.max(160, Math.min(w, ((h - tab) * 16) / 10));
    S.ch = S.cw * 10 / 16 + tab;
    crt.style.setProperty('--ws-cw', S.cw + 'px'); crt.style.setProperty('--ws-ch', S.ch + 'px'); crt.style.setProperty('--ws-tab', tab + 'px');
    root.style.setProperty('--ws-run', 'calc(100svh + ' + ((n - 1) * STEP) + 'svh)');
  }
  function show() {
    var i = Math.max(0, S.front);
    cards.forEach(function (c, k) { c.classList.toggle('ws-on', k === i); });
    arts.forEach(function (a, k) { a.classList.toggle('ws-now', k === i); });
    items.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    var w = want >= 0 ? want : i;
    if (pos) pos.textContent = pad(w) + ' / ' + N;
    if (ctl) { ctlP.setAttribute('aria-disabled', w <= 0 ? 'true' : 'false'); ctlN.setAttribute('aria-disabled', w >= n - 1 ? 'true' : 'false'); }
  }
  function scrollTarget() {
    var r = root.getBoundingClientRect(), run = root.offsetHeight - window.innerHeight;
    return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) * (n - 1) : 0;
  }
  var raf = 0, onScreen = false, want = -1;   // want: the project a click asked for while the page is still scrolling there
  var ctlP = ctl && ctl.querySelector('.ws-prev'), ctlN = ctl && ctl.querySelector('.ws-next'), pos = ctl && ctl.querySelector('.ws-pos');
  function tick() {
    raf = 0;
    S.roll = S.target = scrollTarget();
    var f = Math.min(n - 1, Math.max(0, Math.round(S.roll)));
    if (f !== S.front) { S.front = f; if (f === want) want = -1; show(); }
  }
  var kick = function () { if (!raf && onScreen) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; kick(); }).observe(root);
  window.addEventListener('scroll', kick, { passive: true });
  // the visitor's own wheel or swipe takes over from a click still scrolling to its project
  var drop = function (e) { if (want >= 0 && !(e.target.closest && e.target.closest('.ws-ctl,.ws-ix,.ws-card'))) { want = -1; show(); } };   // a tap on the controls is not a swipe
  window.addEventListener('wheel', drop, { passive: true });
  window.addEventListener('touchstart', drop, { passive: true });
  window.addEventListener('resize', function () { size(); kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(stage);

  /* go to project k: scroll the page to its place in the run */
  function go(k, instant) {
    k = Math.min(n - 1, Math.max(0, k));
    want = k === S.front ? -1 : k;
    show();
    var run = root.offsetHeight - window.innerHeight;
    var top = root.getBoundingClientRect().top + window.pageYOffset + run * k / (n - 1);
    window.scrollTo({ top: Math.round(top), behavior: instant || reduced() ? 'auto' : 'smooth' });
  }
  items.forEach(function (b, k) {
    b.addEventListener('click', function () { go(k); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : e.key === 'Home' ? -n : e.key === 'End' ? n : 0;
      if (!d) return;
      e.preventDefault();
      var j = Math.min(n - 1, Math.max(0, k + d));
      items[j].focus({ preventScroll: true }); go(j);
    });
  });
  if (ctl) {
    // from the project already asked for, so two quick clicks move two projects (they moved one: S.front lags the smooth scroll)
    var at = function () { return want >= 0 ? want : S.front; };
    ctlP.addEventListener('click', function () { go(at() - 1); });
    ctlN.addEventListener('click', function () { go(at() + 1); });
  }
  /* a click on the capture opens the project's sheet */
  cards.forEach(function (c, k) {
    c.addEventListener('click', function () { var a = arts[k].querySelector('h3 a'); if (a) a.click(); });
  });

  /* #w-<slug> (the proof band's client logos, an old link) selects that project */
  var byHash = function (h) { for (var i = 0; i < n; i++) if ('#' + arts[i].id === h) return i; return -1; };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#w-"]');
    if (!a) return;
    var i = byHash(a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault(); go(i);
  });
  size(); S.front = -1;
  var start = byHash(location.hash);
  if (start > 0) go(start, true);
  S.roll = S.target = scrollTarget();
  tick(); show();
})();
