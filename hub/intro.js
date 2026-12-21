/* hub/intro.js: the shared intro overlay (markup: hub/src/lanterne/shelf.html). data-once session|local|always;
   html.nx-intro-pending is set by the head script from <html data-intro="key:once">. Ends on the clip's end, Skip,
   tap, Esc or data-max ms; reduced motion shows the poster for data-still ms. Fires "intro:done" {key, skipped};
   window.NumideaIntro.play(key) replays. */
(function () {
  'use strict';
  var d = document.documentElement;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = 'numidea-intro-';
  function store(once) { try { return once === 'local' ? localStorage : sessionStorage; } catch (e) { return null; } }
  function seen(el) {
    var once = el.getAttribute('data-once') || 'session', s;
    if (once === 'always' || !(s = store(once))) return false;
    try { return s.getItem(K + el.getAttribute('data-intro')) === '1'; } catch (e) { return false; }
  }
  function mark(el) { var s = store(el.getAttribute('data-once') || 'session'); try { if (s) s.setItem(K + el.getAttribute('data-intro'), '1'); } catch (e) {} }
  var live = null;

  function run(el, force) {
    if (live) return;
    if (!force && seen(el)) { d.classList.remove('nx-intro-pending'); return; }
    var key = el.getAttribute('data-intro');
    var v = el.querySelector('video'), img = el.querySelector('.nx-intro__poster');
    var bar = el.querySelector('[data-intro-bar]'), skip = el.querySelector('[data-intro-skip]');
    var max = +el.getAttribute('data-max') || 10000, still = +el.getAttribute('data-still') || 1500;
    var back = document.activeElement, inerted = [], timer = 0, over = false, raf = 0;
    live = el;
    mark(el);
    el.hidden = false;
    el.classList.remove('is-out', 'is-playing');
    d.classList.add('nx-intro-on');
    d.classList.remove('nx-intro-pending');
    var hush = function (c) { if (c.nodeType === 1 && c !== el && c.tagName !== 'SCRIPT' && !c.inert) { c.inert = true; inerted.push(c); } };
    for (var c = document.body.firstElementChild; c; c = c.nextElementSibling) hush(c);
    /* the chat dock and the cast arrive after this runs: they go inert too while the overlay is up */
    var mo = new MutationObserver(function (rs) { rs.forEach(function (r) { r.addedNodes.forEach(hush); }); });
    mo.observe(document.body, { childList: true });
    if (skip) skip.focus({ preventScroll: true });

    function progress() {
      if (over || !v || !bar) return;
      if (v.duration) bar.style.transform = 'scaleX(' + Math.min(1, v.currentTime / v.duration) + ')';
      raf = requestAnimationFrame(progress);
    }
    function end(skipped) {
      if (over) return; over = true;
      clearTimeout(timer); cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      el.removeEventListener('click', onClick);
      mo.disconnect();
      /* a stepped-away chat dock stays inert: its own code brings it back when it slides in */
      inerted.forEach(function (n) { if (!(n.classList && n.classList.contains('is-away'))) n.inert = false; });
      el.classList.add('is-out');
      d.classList.remove('nx-intro-on');
      var gone = function () {
        el.hidden = true;
        if (v) { v.pause(); try { v.currentTime = 0; } catch (e) {} }
        live = null;
      };
      if (rm) gone(); else setTimeout(gone, 420);
      if (back && back !== document.body && document.contains(back)) back.focus({ preventScroll: true });
      else {
        /* nothing had focus before the overlay: leave it at the page's start, so the next Tab reaches the skip link (not the first stop inside <main>) */
        var bd = document.body, had = bd.hasAttribute('tabindex');
        if (!had) bd.setAttribute('tabindex', '-1');
        bd.focus({ preventScroll: true });
        if (!had) bd.removeAttribute('tabindex');
      }
      document.dispatchEvent(new CustomEvent('intro:done', { detail: { key: key, skipped: !!skipped } }));
    }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); end(true); } }
    function onClick(e) { if (e.target.closest && e.target.closest('a')) return; end(true); }
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', onClick);

    if (rm || !v || !(v.getAttribute('src') || v.querySelector('source[src]'))) {
      if (bar) bar.style.transform = 'scaleX(1)';
      timer = setTimeout(function () { end(false); }, still);
      return;
    }
    v.muted = true; v.playsInline = true; v.loop = false;
    v.addEventListener('playing', function () { el.classList.add('is-playing'); }, { once: true });
    v.addEventListener('ended', function () { end(false); }, { once: true });
    v.addEventListener('error', function () { timer = setTimeout(function () { end(false); }, still); }, { once: true });
    var p = v.play();
    if (p && p.catch) p.catch(function () { clearTimeout(timer); timer = setTimeout(function () { end(false); }, still); });
    timer = setTimeout(function () { end(false); }, max);
    raf = requestAnimationFrame(progress);
  }

  window.NumideaIntro = {
    play: function (key) { var el = document.querySelector('.nx-intro[data-intro="' + String(key).replace(/"/g, '') + '"]'); if (el) run(el, true); }
  };
  function boot() { var el = document.querySelector('.nx-intro[data-intro]'); if (el) run(el, false); else d.classList.remove('nx-intro-pending'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
