/* Numedia Labs · the game menu's "En scène" card as a live preview of the room you point at (2026-11-28).
   assets/carry.js loads this file where the game menu is (the Studio's first screen since 2b0f95e), once the page is idle
   (cast.js did before 2026-12-15); its rules are in npc.css, which it asks for if npc.js has not yet.
   The Studio's « L'Aperçu » card plays the atelier room. Each room moves for at most 5 s after a pick, then rests
   on its last frame (the site's motion cap); picking the card again plays it again. Until then (and without it) the card keeps
   the kit's pose and prop. Each room is built the first time it is picked, from art the site already has:
     travaux  a browser window cycling real client screens     tarifs   a receipt printing the three packages, a stamp
     atelier  the night window and a laptop typing code         lanterne three book covers fanning out, the visitor's rank
     bible    the five-view turnaround turning                   contact  a phone where a message arrives and he answers
   No prices anywhere (the home never types an amount). Words come from lines.json ("rooms"). Desktop only: the
   stacked layout hides the card. Reduced motion: every room shows its last frame, nothing cycles. */
(function () {
  'use strict';
  var d = document, W = window, html = d.documentElement;
  var root = d.querySelector('.nl-menu'), cut = root && root.querySelector('.nl-cut');
  if (!cut || W.__numideaRooms) return; W.__numideaRooms = 1;
  var me = d.currentScript || d.querySelector('script[src*="cast/rooms.js"]');
  var src = me ? me.src : '/assets/cast/rooms.js';
  var BASE = src.replace(/rooms\.js(\?.*)?$/, ''), Q = src.split('?')[1] ? '?' + src.split('?')[1] : '';
  var SITE = BASE.replace(/assets\/cast\/$/, '');                 // the site root, from this file's own address
  var RM = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; };
  var mk = function (tag, cls, parent, txt) { var n = d.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; if (parent) parent.appendChild(n); return n; };
  var img = function (path, cls, parent) { var i = mk('img', cls, parent); i.alt = ''; i.decoding = 'async'; i.src = SITE + path; return i; };

  var T = null, box, rooms = {}, cur = '', timers = [];
  // under 960 the stacked menu hides the card: nothing is fetched or built until the screen is wide enough
  // (2026-11-29 review: phones downloaded the rooms' art for a card they could not see)
  var wide = W.matchMedia('(min-width:960px)');
  if (!wide.matches) { var w8 = function () { if (!wide.matches) return; wide.removeEventListener ? wide.removeEventListener('change', w8) : wide.removeListener(w8); go(); }; wide.addEventListener ? wide.addEventListener('change', w8) : wide.addListener(w8); }
  else go();
  function go() {
  // its look is npc.css (the NPC's and the rooms' rules, out of cast.css since 2026-12-15): one link for npc.js and rooms.js
  var sheet = new Promise(function (ok) {
    var l = d.querySelector('link[href*="cast/npc.css"]');
    if (l && (l.sheet || l.__done)) return ok();   // already there, or already failed (then the parts come unstyled, as before)
    if (!l) { l = d.createElement('link'); l.rel = 'stylesheet'; l.href = BASE + 'npc.css' + Q; d.head.appendChild(l); }
    var end = function () { l.__done = 1; ok(); };
    l.addEventListener('load', end); l.addEventListener('error', end);
  });
  Promise.all([fetch(BASE + 'lines.json' + Q).then(function (r) { return r.json(); }), sheet]).then(function (a) {
    var L = a[0];
    T = function () { return (L[lang()] || L.fr).rooms; };
    if (!T()) return;
    box = mk('div', 'nl-rooms', cut); box.setAttribute('aria-hidden', 'true');
    cut.classList.add('rooms-on');
    var sync = function () { var a = root.querySelector('.nl-item.on'); show(a ? a.getAttribute('data-id') : 'tarifs'); };
    new MutationObserver(function () { if (wide.matches) sync(); }).observe(root.querySelector('nav') || root, { subtree: true, attributes: true, attributeFilter: ['class'] });
    new MutationObserver(function () { Object.keys(rooms).forEach(function (k) { rooms[k].remove(); }); rooms = {}; cur = ''; sync(); })
      .observe(html, { attributes: true, attributeFilter: ['lang'] });
    sync();
  }).catch(function () {});
  }

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function every(fn, ms) { var t = setInterval(fn, ms); timers.push(t); timers.push(setTimeout(function () { clearInterval(t); }, 5000 - ms)); }   // the 5 s cap
  function show(id) {
    if (id === 'apercu') id = 'atelier';
    if (!BUILD[id] || id === cur) return;
    cur = id; timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = [];
    Object.keys(rooms).forEach(function (k) { rooms[k].classList.remove('on'); });
    var r = rooms[id];
    if (!r) { r = rooms[id] = mk('div', 'nl-room r-' + id, box); BUILD[id].make(r, T()[id] || {}); }
    void r.offsetWidth; r.classList.add('on');
    BUILD[id].play(r);
  }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  var BUILD = {
    /* real client screens in a browser window, one after another */
    travaux: {
      make: function (r, t) {
        var win = mk('div', 'rm-win', r), bar = mk('div', 'rm-bar', win);
        mk('i', '', bar); mk('i', '', bar); mk('i', '', bar);
        r.url = mk('span', 'rm-url', bar);
        var view = mk('div', 'rm-view', win);
        r.shots = (t.sites || []).map(function (s) { var i = img('assets/work/' + s[0] + '/d1-720.webp', 'rm-shot', view); i.width = 720; i.height = 450; i.dataset.url = s[1]; return i; });
        mk('span', 'rm-cap', r, t.cap);
      },
      play: function (r) {
        var n = 0, step = function () {
          r.shots.forEach(function (s, i) { s.classList.toggle('on', i === n); });
          if (r.shots[n]) { r.url.textContent = r.shots[n].dataset.url; restart(r.shots[n], 'pan'); }
          n = (n + 1) % r.shots.length;
        };
        step(); if (!RM) every(step, 2400);
      }
    },
    /* a receipt prints the three packages, then a stamp lands */
    tarifs: {
      make: function (r, t) {
        var rc = r.rc = mk('div', 'rm-receipt', r);
        mk('b', 'rm-rh', rc, t.head);
        (t.tiers || []).forEach(function (x) { var l = mk('span', 'rm-rl', rc); mk('span', '', l, x); mk('i', 'rm-ok', l); });
        mk('span', 'rm-rf', rc, t.foot);
        r.stamp = mk('span', 'rm-stamp', r, t.stamp);
      },
      play: function (r) { restart(r.rc, 'print'); restart(r.stamp, 'slam'); }
    },
    /* the night window, and a laptop typing */
    atelier: {
      make: function (r, t) {
        var w = img('hub/img/studio/night/kuro-window-360.webp', 'rm-window', r); w.width = 360; w.height = 450;
        var lap = mk('div', 'rm-lap', r), scr = r.scr = mk('div', 'rm-scr', lap);
        (t.code || []).forEach(function (c, i) { var l = mk('span', 'rm-code', scr, c); l.style.setProperty('--n', i); l.style.setProperty('--w', c.length); });
        mk('i', 'rm-caret', scr);
        mk('div', 'rm-base', lap);
        mk('span', 'rm-cap', r, t.cap);
      },
      play: function (r) { restart(r.scr, 'type'); if (!RM) every(function () { restart(r.scr, 'type'); }, 4200); }
    },
    /* three covers fan out; the visitor's rank, read from the game's save */
    lanterne: {
      make: function (r, t) {
        var fan = r.fan = mk('div', 'rm-fan', r);
        ['argent-a1-600', 'marque-a1-600', 'jeu-a1-600'].forEach(function (c) { var i = img('hub/img/lanterne/plates/' + c + '.webp', 'rm-book', fan); i.width = 600; i.height = 800; });
        var rank = 1;
        try { var s = JSON.parse(localStorage.getItem('numidea-save') || 'null'); if (s && typeof s.rank === 'number' && s.rank >= 1 && s.rank <= 10) rank = Math.floor(s.rank); } catch (e) {}
        var bar = mk('div', 'rm-rank', r);
        mk('span', 'rm-rk', bar, String(t.rank || '').replace('{n}', rank));
        var tr = mk('span', 'rm-track', bar); r.fill = mk('i', '', tr); r.fill.style.setProperty('--p', rank / 10);
      },
      play: function (r) { restart(r.fan, 'open'); restart(r.fill, 'grow'); }
    },
    /* the model sheet turns: front, three-quarter, side, back */
    bible: {
      make: function (r, t) {
        var st = mk('div', 'rm-turn', r); mk('i', 'rm-disc', st);
        r.views = ['front', '34', 'side', '34back', 'back'].map(function (v) { var i = img('assets/kit/art/yasser/turn/' + v + '.webp', 'rm-view-y', st); i.width = 172; i.height = 402; return i; });
        mk('span', 'rm-cap', r, t.cap);
        r.dots = mk('span', 'rm-dots', r);
        r.views.forEach(function () { mk('i', '', r.dots); });
      },
      play: function (r) {
        var seq = [0, 1, 2, 3, 4, 3, 2, 1], n = 0, step = function () {
          var k = seq[n % seq.length];
          r.views.forEach(function (v, i) { v.classList.toggle('on', i === k); });
          [].forEach.call(r.dots.children, function (x, i) { x.classList.toggle('on', i === k); });
          n++;
        };
        step(); if (!RM) every(step, 420);
      }
    },
    /* a phone: a message arrives, he types, he answers himself */
    contact: {
      make: function (r, t) {
        var ph = mk('div', 'rm-phone', r), top = mk('div', 'rm-ptop', ph);
        mk('i', 'rm-av', top); mk('b', '', top, t.name);
        r.msgs = mk('div', 'rm-msgs', ph);
        r.t = t;
        mk('span', 'rm-cap', r, t.cap);
      },
      play: function (r) {
        var t = r.t, m = r.msgs; m.textContent = '';
        var add = function (cls, txt) { var b = mk('span', 'rm-b ' + cls, m, txt); return b; };
        if (RM) { add('in', t.hi); add('out', t.reply); return; }
        add('in', t.hi);
        later(function () { r.dots = add('out typing', '•••'); }, 700);
        later(function () { if (r.dots) r.dots.remove(); add('out', t.reply); }, 1900);
      }
    }
  };
})();
