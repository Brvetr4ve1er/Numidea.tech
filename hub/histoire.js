/* ============================================================
   « Le fil d'or », episode 0 (hub/histoire.html, 2026-11-30, rewritten 2026-12-04): the card, the thread, the camera.

   The card: the one thing touched in the story. Lit, it is saved on this device
   (localStorage numidea-card {v:1, lit:<time>}): the room lights, the lenses show
   the way, the map in panel 10 and the ending change. Unlit, the story still reads to its end with
   no instruction at all (the blank map in panel 10 is the only hint). Without this
   script the page reads lit (the sheet's dark room lives under .ht--js only).

   The thread: lit, a gold line (.ht-thread) runs from the card to the end, in the
   gutters, behind the panels. Its ends are measured here (--t0, --th) and it draws
   itself down as you read (--tp); still under reduced motion.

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
    // say what changed, in the page's language: Kūro's answer, the balloon that just appeared
    var said = d.querySelector('.ht-card .ht-b--k');
    if (live && said) { live.textContent = ''; W.setTimeout(function () { live.textContent = said.textContent; }, 60); }
    thread();
  });

  /* the thread: from the card's centre to the top of the ending */
  var line = d.querySelector('.ht-thread'), card = d.getElementById('la-carte'), end = d.querySelector('.ht-end');
  var t0 = 0, th = 0;
  function thread() {
    if (!line || !card || !end) return;
    var top = root.getBoundingClientRect().top;
    var c = card.getBoundingClientRect(), e = end.getBoundingClientRect();
    t0 = c.top + c.height / 2 - top; th = Math.max(0, e.top - top - t0);
    line.style.setProperty('--t0', Math.round(t0) + 'px');
    line.style.setProperty('--th', Math.round(th) + 'px');
    draw();
  }
  function draw() {
    if (!line || !th) return;
    if (still()) { line.style.removeProperty('--tp'); return; }
    var vh = W.innerHeight || html.clientHeight, top = root.getBoundingClientRect().top;
    var p = (vh * 0.6 - top - t0) / th;
    line.style.setProperty('--tp', (p < 0 ? 0 : p > 1 ? 1 : p).toFixed(3));
  }
  if (line) {
    thread();
    if ('ResizeObserver' in W) new ResizeObserver(thread).observe(root); else W.addEventListener('resize', thread);
    W.addEventListener('scroll', function () { if (lit()) W.requestAnimationFrame(draw); }, { passive: true });
  }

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
