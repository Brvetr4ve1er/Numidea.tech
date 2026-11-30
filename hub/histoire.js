/* ============================================================
   « La dernière page » (hub/histoire.html, 2026-11-30): the card and the camera.

   The card: the one thing touched in the story. Lit, it is saved on this device
   (localStorage numidea-card {v:1, lit:<time>}): the room lights, the lenses show
   the way, the ending changes, and the lamp mark keeps its meaning elsewhere on
   the site (« look closer »). Unlit, the story still reads to its end and says
   where the card waits. Without this script the page reads lit (the sheet's dark
   room lives under .ht--js only).

   The camera: each [data-cam] panel gets --cp (0 to 1) while it crosses the
   screen; the sheet turns it into a push, a pull or a slide. Only panels on
   screen are measured (an IntersectionObserver), nothing runs off screen, and
   under reduced motion (or the site's motion-off) --cp is never written, so each
   panel holds its composed end framing.
   ============================================================ */
(function () {
  var d = document, W = window, html = d.documentElement;
  var root = d.querySelector('.ht'); if (!root) return;
  var KEY = 'numidea-card';
  var store = function (v) { try { if (v === undefined) return JSON.parse(W.localStorage.getItem(KEY) || 'null'); W.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { return null; } };
  var saved = store();
  root.classList.add('ht--js');
  root.setAttribute('data-lit', saved && saved.v === 1 && saved.lit ? '1' : '0');

  var btn = d.querySelector('[data-card]'), live = d.querySelector('[data-card-live]');
  var lit = function () { return root.getAttribute('data-lit') === '1'; };
  function syncBtn() {
    if (!btn) return;
    btn.setAttribute('aria-pressed', lit() ? 'true' : 'false');
    btn.disabled = lit();
  }
  syncBtn();
  if (btn) btn.addEventListener('click', function () {
    if (lit()) return;
    root.setAttribute('data-lit', '1');
    store({ v: 1, lit: Date.now() });
    syncBtn();
    // say what changed, in the page's language: the caption that just appeared
    var cap = d.querySelector('.ht-card .ht-lit-only');
    if (live && cap) { live.textContent = ''; W.setTimeout(function () { live.textContent = cap.textContent; }, 60); }
  });
  [].forEach.call(d.querySelectorAll('[data-card-up]'), function (b) {
    b.addEventListener('click', function () {
      var c = d.getElementById('la-carte'); if (!c) return;
      c.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
      if (btn) btn.focus({ preventScroll: true });
    });
  });

  /* the camera */
  var RM = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function still() { return (RM && RM.matches) || html.classList.contains('motion-off'); }
  var cams = [].slice.call(d.querySelectorAll('[data-cam]'));
  if (!cams.length || !('IntersectionObserver' in W)) return;
  var on = [], raf = 0;
  function frame() {
    raf = 0;
    if (still()) { cams.forEach(function (c) { c.style.removeProperty('--cp'); }); return; }
    var vh = W.innerHeight || html.clientHeight;
    on.forEach(function (c) {
      var r = c.getBoundingClientRect();
      // 0 as the panel's top enters the bottom of the screen, 1 when its centre reaches 40% from the top
      var p = (vh - r.top) / (vh * 0.6 + r.height * 0.5);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      c.style.setProperty('--cp', p.toFixed(3));
    });
  }
  function ask() { if (!raf) raf = W.requestAnimationFrame(frame); }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var i = on.indexOf(e.target);
      if (e.isIntersecting && i < 0) on.push(e.target);
      if (!e.isIntersecting && i > -1) on.splice(i, 1);
    });
    ask();
  }, { rootMargin: '10% 0px' });
  cams.forEach(function (c) { io.observe(c); });
  W.addEventListener('scroll', ask, { passive: true });
  W.addEventListener('resize', ask);
  if (RM && RM.addEventListener) RM.addEventListener('change', ask);
})();
