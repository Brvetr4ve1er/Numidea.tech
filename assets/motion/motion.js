/* ============================================================
   Numidea Labs — the motion player (2026-12-18). One reusable component:
   a sequence is a JSON preset (assets/motion/presets/<id>.json), a list of
   tracks that move one paint-only property of one element through timed
   keys; this file plays it.

   What it guarantees, by construction:
   - Deterministic. What an element looks like at time t is a pure function
     of the preset and t (frame() below): the same preset gives the same
     frame at the same t on every run, whether the clock reached t by
     playing or by seek(). The only randomness is a per-track jitter drawn
     from the preset's seed, once, when the preset is compiled.
   - No layout shift. It writes only translate, rotate, scale, opacity,
     filter and clip-path, which move pixels and never boxes. A preset that
     names a layout property is refused (tools/motion-lab/validate.js, run
     by npm run check).
   - The page is whole without it. Every track starts and ends at the
     element's rest state, so what the HTML and CSS paint with JavaScript
     off is the sequence's last frame; when it ends, the inline styles it
     wrote are removed. Reduced motion: it never starts.
   - The CTA stays usable. A preset names its guards (the call to action);
     a track whose element is a guard, holds one or sits inside one is
     dropped, with a console warning, so no frame can hide, move or cover
     the button.

   NLMotion.create(root, preset, opts) → player
     opts.autoplay (default true), opts.rate (1), opts.force (play even
     under reduced motion: the tuning editor only).
     player.play() .pause() .seek(ms) .setRate(r) .setPreset(p) .destroy()
     player.time, player.duration, player.playing, player.on(event, fn):
     'frame' (t), 'end', 'play', 'pause'.
   NLMotion.load(url) → Promise of the preset (JSON).
   NLMotion.compile(preset) and NLMotion.frame(compiled, t) are pure.
   NLMotion.players: every live player by preset id (for the editor and the
   tests; a page never reads it).

   With ?motionlab in the page address a player does not start on its own:
   the editor (tools/motion-lab/, never published) drives its clock. That
   query check is the editor's only trace in this file.
   ============================================================ */
(function () {
  'use strict';
  if (window.NLMotion) return;

  /* -------- easing -------- */
  // a cubic Bézier from (0,0) to (1,1) through (x1,y1) (x2,y2): Newton, then bisection
  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    var X = function (t) { return ((ax * t + bx) * t + cx) * t; };
    var Y = function (t) { return ((ay * t + by) * t + cy) * t; };
    var dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x, i, d;
      for (i = 0; i < 8; i++) { d = X(t) - x; if (Math.abs(d) < 1e-6) return Y(t); var s = dX(t); if (Math.abs(s) < 1e-6) break; t -= d / s; }
      var lo = 0, hi = 1; t = x;
      for (i = 0; i < 40; i++) { d = X(t); if (Math.abs(d - x) < 1e-6) break; if (d < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return Y(t);
    };
  }
  // the site's named curves (tokens.css --m-ease-*), plus the CSS keywords
  var NAMED = {
    linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'in': [0.42, 0, 1, 1], out: [0, 0, 0.58, 1], inOut: [0.42, 0, 0.58, 1],
    enter: [0.22, 1, 0.36, 1], exit: [0.55, 0, 1, 0.45], snap: [0.23, 1, 0.32, 1], back: [0.34, 1.56, 0.64, 1]
  };
  function easing(e) {
    if (e == null) e = 'linear';
    if (typeof e === 'string' && NAMED[e]) e = NAMED[e];
    if (e && e.length === 4) { if (e[0] === 0 && e[1] === 0 && e[2] === 1 && e[3] === 1) return function (x) { return x; }; return bezier(e[0], e[1], e[2], e[3]); }
    if (e && typeof e === 'object' && e.steps > 0) { var n = e.steps; return function (x) { return x >= 1 ? 1 : Math.floor(x * n) / n; }; }
    return function (x) { return x; };
  }

  /* -------- properties: each has a rest value and a writer -------- */
  // x, y px; rotate deg; scale, sx, sy factors; opacity 0-1; brightness factor; clip 0-1 (1 = all shown, reveals from the inline start)
  var REST = { x: 0, y: 0, rotate: 0, scale: 1, sx: 1, sy: 1, opacity: 1, brightness: 1, clip: 1 };

  // a deterministic generator (mulberry32) for the seed's jitter
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* compile: the preset into sorted segments with their easing functions. Pure (no DOM). */
  function compile(p) {
    var r = rng(p.seed == null ? 1 : p.seed);
    var tracks = (p.tracks || []).map(function (tr) {
      var j = tr.jitter ? (r() * 2 - 1) * tr.jitter : 0;
      var keys = tr.keys.map(function (k) { return { t: Math.max(0, k.t + j), v: k.v, e: easing(k.ease) }; })
        .sort(function (a, b) { return a.t - b.t; });
      return { target: tr.target, prop: tr.prop, keys: keys };
    });
    return { id: p.id, duration: p.duration, root: p.root, guard: p.guard || [], tracks: tracks };
  }

  // a track's value at time t: before the first key, the first value; after the last, the last
  function value(tr, t) {
    var k = tr.keys, n = k.length;
    if (t <= k[0].t) return k[0].v;
    if (t >= k[n - 1].t) return k[n - 1].v;
    for (var i = 1; i < n; i++) if (t < k[i].t) {
      var a = k[i - 1], b = k[i], span = b.t - a.t;
      return a.v + (b.v - a.v) * (span > 0 ? b.e((t - a.t) / span) : 1);
    }
    return k[n - 1].v;
  }

  /* frame: what each target looks like at time t, as {target: {prop: value}}. Pure. */
  function frame(c, t) {
    var out = {};
    for (var i = 0; i < c.tracks.length; i++) {
      var tr = c.tracks[i], o = out[tr.target] || (out[tr.target] = {});
      o[tr.prop] = value(tr, t);
    }
    return out;
  }

  var fx = function (n) { return Math.round(n * 1000) / 1000; };
  /* the inline styles for one target's values, composed over what its stylesheet gives it (base). Pure. */
  function styles(v, base, rtl) {
    var s = {};
    if ('x' in v || 'y' in v) s.translate = fx(base.tx + (v.x || 0)) + 'px ' + fx(base.ty + (v.y || 0)) + 'px';
    if ('rotate' in v) s.rotate = fx(base.r + v.rotate) + 'deg';
    if ('scale' in v || 'sx' in v || 'sy' in v) {
      var k = 'scale' in v ? v.scale : 1;
      s.scale = fx(base.sx * k * ('sx' in v ? v.sx : 1)) + ' ' + fx(base.sy * k * ('sy' in v ? v.sy : 1));
    }
    if ('opacity' in v) s.opacity = String(fx(base.o * v.opacity));
    if ('brightness' in v) s.filter = (base.f && base.f !== 'none' ? base.f + ' ' : '') + 'brightness(' + fx(v.brightness) + ')';
    if ('clip' in v) { var cut = fx((1 - v.clip) * 100) + '%'; s.clipPath = rtl ? 'inset(0 0 0 ' + cut + ')' : 'inset(0 ' + cut + ' 0 0)'; }
    return s;
  }

  /* the element's own values, read once at start (and on resize), so a track adds to them rather than replacing them */
  function readBase(el) {
    var cs = getComputedStyle(el), b = { tx: 0, ty: 0, r: 0, sx: 1, sy: 1, o: 1, f: '' };
    var t = cs.translate; if (t && t !== 'none') { var p = t.split(' '); b.tx = parseFloat(p[0]) || 0; b.ty = parseFloat(p[1]) || 0; }
    var r = cs.rotate; if (r && r !== 'none') b.r = parseFloat(r) || 0;
    var s = cs.scale; if (s && s !== 'none') { var q = s.split(' '); b.sx = parseFloat(q[0]); b.sy = q[1] != null ? parseFloat(q[1]) : b.sx; }
    b.o = parseFloat(cs.opacity); if (isNaN(b.o)) b.o = 1;
    b.f = cs.filter;
    return b;
  }

  var PROPS = { translate: 'translate', rotate: 'rotate', scale: 'scale', opacity: 'opacity', filter: 'filter', clipPath: 'clip-path' };
  var players = {};

  function create(root, preset, opts) {
    opts = opts || {};
    var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LAB = /[?&]motionlab\b/.test(location.search);
    var c, els, ev = {}, t = 0, rate = opts.rate || 1, playing = false, last = 0, id = 0, dead = false;
    var rtl = (root.closest('[dir]') || document.documentElement).getAttribute('dir') === 'rtl';
    var emit = function (n, a) { (ev[n] || []).forEach(function (f) { try { f(a); } catch (x) { if (window.console) console.error(x); } }); };

    // the targets, minus any that would touch a guard
    function bind() {
      var guards = [];
      c.guard.forEach(function (g) { [].push.apply(guards, root.querySelectorAll(g)); });
      els = {};
      c.tracks = c.tracks.filter(function (tr) {
        var list = els[tr.target] || (els[tr.target] = [].slice.call(root.querySelectorAll(tr.target)));
        var bad = list.some(function (el) { return guards.some(function (g) { return g === el || g.contains(el) || el.contains(g); }); });
        if (bad && window.console) console.warn('nl-motion ' + c.id + ': track ' + tr.target + ' ' + tr.prop + ' touches the call to action; dropped');
        return !bad && list.length;
      });
      Object.keys(els).forEach(function (k) { els[k] = els[k].map(function (el) { return { el: el, base: readBase(el) }; }); });
    }
    function clear() {
      Object.keys(els || {}).forEach(function (k) { els[k].forEach(function (o) { for (var p in PROPS) o.el.style.removeProperty(PROPS[p]); }); });
    }
    function rebase() { clear(); Object.keys(els).forEach(function (k) { els[k].forEach(function (o) { o.base = readBase(o.el); }); }); paint(); }
    function paint() {
      var f = frame(c, t);
      for (var k in f) {
        var list = els[k]; if (!list) continue;
        for (var i = 0; i < list.length; i++) {
          var s = styles(f[k], list[i].base, rtl);
          for (var p in s) list[i].el.style.setProperty(PROPS[p], s[p]);
        }
      }
      emit('frame', t);
    }
    function tick(now) {
      if (!playing || dead) return;
      t = Math.min(c.duration, t + (now - last) * rate); last = now;
      paint();
      if (t >= c.duration) { playing = false; if (!LAB && !opts.hold) clear(); emit('end', t); return; }
      id = requestAnimationFrame(tick);
    }
    var resizeT = 0;
    function onResize() { clearTimeout(resizeT); resizeT = setTimeout(function () { if (els) rebase(); }, 120); }

    var api = {
      get time() { return t; }, get duration() { return c.duration; }, get playing() { return playing; }, get id() { return c.id; },
      play: function () {
        if (dead || playing) return api;
        if (t >= c.duration) t = 0;
        playing = true; last = performance.now(); paint(); id = requestAnimationFrame(tick); emit('play', t); return api;
      },
      pause: function () { if (!playing) return api; playing = false; cancelAnimationFrame(id); emit('pause', t); return api; },
      seek: function (ms) { t = Math.max(0, Math.min(c.duration, +ms || 0)); last = performance.now(); paint(); return api; },
      setRate: function (r) { rate = Math.max(0.05, Math.min(4, +r || 1)); return api; },
      setPreset: function (p) { var was = t; clear(); c = compile(p); bind(); t = Math.min(was, c.duration); paint(); return api; },
      on: function (n, f) { (ev[n] || (ev[n] = [])).push(f); return api; },
      sample: function (ms) { return frame(c, ms); },
      rest: function () { api.pause(); t = c.duration; clear(); return api; },
      destroy: function () { api.pause(); clear(); dead = true; removeEventListener('resize', onResize); if (players[c.id] === api) delete players[c.id]; }
    };

    c = compile(preset);
    if (RM && !opts.force && !LAB) { players[c.id] = api; t = c.duration; dead = true; return api; }   // reduced motion: the page stays as painted
    bind();
    players[c.id] = api;
    addEventListener('resize', onResize, { passive: true });
    if (opts.autoplay !== false && !LAB) {
      if (document.hidden) { t = c.duration; }                         // a background tab: no sequence to come back to
      else Promise.resolve().then(function () { if (!dead && t === 0) api.play(); });   // after the caller's on() calls, before the next frame
    }
    return api;
  }

  function load(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });
  }

  window.NLMotion = { create: create, load: load, compile: compile, frame: frame, styles: styles, easing: easing, REST: REST, players: players, version: 1 };
  try { document.dispatchEvent(new CustomEvent('nlmotion:ready')); } catch (x) {}
})();
