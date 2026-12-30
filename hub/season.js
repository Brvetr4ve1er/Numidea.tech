/* Numedia Labs — a Lanterne season (hub/season.js, 2026-12-14, thread « Make the Lanterne courses really teach »).
   The casebook of hub/lanterne/saison-01.html (built by scripts/lib/saison.mjs): one episode and one page at a time, the
   address saying which (#ep06-p3; #ep06 is its first page), the pages' passed tests ticked, the cards of the case earned,
   the calibration's five questions (no score kept: they only say where to start), and the printed field manual.
   A test is passed as everywhere in the Librairie: the best kept score of its transfer at two thirds or more, read from
   the book's own key ('numidea-lanterne-<book>-ms', written by hub/lesson.js). Every access to storage in try/catch; text
   goes in by textContent only. Without this script every page reads in order. */
(function () {
  'use strict';
  var d = document, book = d.querySelector('[data-s1]'); if (!book) return;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var el = function (tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  var eps = $$('[data-s1-ep]'), ids = eps.map(function (e) { return e.getAttribute('data-s1-ep'); });
  if (!eps.length) return;
  book.setAttribute('data-s1-on', '');

  // Optional investigation. Resolve from this script for all three locale roots.
  var locale = d.documentElement.lang.split('-')[0];
  var cases = { en: 'Night case · The Missing 48,000 DA', fr: 'Enquête · Les 48 000 DA disparus', ar: 'تحقيق ليلي · لغز الـ 48 ألف دج' };
  if (d.currentScript && cases[locale]) {
    var entry = el('a', 'btn btn--amber', cases[locale]);
    entry.href = new URL('case48/?lang=' + locale, d.currentScript.src).href;
    var row = el('p', 's1-row');
    row.appendChild(entry);
    book.insertBefore(row, book.firstChild);
  }

  /* ---- passed tests, from the books' own keys ---- */
  var keys = {};
  var ms = function (b) { if (keys[b] === undefined) { try { keys[b] = JSON.parse(localStorage.getItem('numidea-lanterne-' + b + '-ms') || 'null') || {}; } catch (e) { keys[b] = {}; } } return keys[b]; };
  var passed = function (b, id) {
    var r = ms(b)[id], t = r && r.tr; if (!t || !t.n) return false;
    return Math.max(t.s || 0, t.b || 0) >= Math.ceil(t.n * 2 / 3);
  };
  function paint() {
    keys = {};
    $$('[data-s1-page][data-ms]').forEach(function (a) { var ok = passed(a.getAttribute('data-book'), a.getAttribute('data-ms')); $('.s1-ok', a).hidden = !ok; a.classList.toggle('is-passed', ok); });
    var cards = $$('[data-s1-card]'), got = 0;
    cards.forEach(function (c) { var ok = passed(c.getAttribute('data-book'), c.getAttribute('data-ms')); c.classList.toggle('is-got', ok); if (ok) got++; });
    var all = $$('[data-s1-page][data-ms]'), done = all.filter(function (a) { return a.classList.contains('is-passed'); }).length;
    $$('[data-s1-count]').forEach(function (n) { n.textContent = got + ' / ' + cards.length; });
    $$('[data-s1-bar]').forEach(function (n) { n.style.setProperty('--s1-fill', all.length ? (done / all.length) : 0); });
  }

  /* ---- one episode, its pages as a zine: a two-page spread that turns at the spine on wide screens, one page per
     screen in a swipe strip on phones, one page at a time in between ---- */
  var cur = null, wideQ = matchMedia('(min-width:1100px)'), phoneQ = matchMedia('(max-width:959px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
  var rtl = d.documentElement.dir === 'rtl';
  var mode = function () { return wideQ.matches ? 'spread' : phoneQ.matches ? 'strip' : 'page'; };
  /* the leaf: the outgoing page folds to the spine, then the incoming one unfolds from it (no page is copied, so missions keep their state) */
  function turn(out, inn, fwd, done) {
    if (still.matches || !out || !inn || !out.animate) { done(); return; }
    var sgn = (fwd ? -1 : 1) * (rtl ? -1 : 1), ease = 'cubic-bezier(.3,.1,.2,1)';
    out.style.transformOrigin = (fwd !== rtl) ? 'left center' : 'right center';
    var a = out.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (90 * sgn) + 'deg)' }], { duration: 260, easing: ease });
    a.onfinish = function () {
      out.style.transformOrigin = '';
      done();
      inn.style.transformOrigin = (fwd !== rtl) ? 'right center' : 'left center';
      var b = inn.animate([{ transform: 'rotateY(' + (-90 * sgn) + 'deg)' }, { transform: 'rotateY(0deg)' }], { duration: 300, easing: ease });
      b.onfinish = function () { inn.style.transformOrigin = ''; };
    };
  }
  function mark(sec, ep, pg) {
    $$('[data-s1-page]', sec).forEach(function (a) { var on = a.getAttribute('data-s1-page') === ep + '-' + pg; if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  }
  function show(ep, pg, focus) {
    if (ids.indexOf(ep) < 0) { ep = ids[0]; pg = 1; }
    var sec = d.getElementById('ep' + ep), box = $('.s1-pages', sec), pages = $$('.s1-page', sec), m = mode();
    if (!(pg >= 1 && pg <= pages.length)) pg = 1;
    var prev = cur;
    eps.forEach(function (e) { e.hidden = e !== sec; });
    box.classList.add('is-set'); box.classList.toggle('is-spread', m === 'spread'); box.classList.toggle('is-strip', m === 'strip');
    var apply = function () {
      pages.forEach(function (p, i) {
        p.classList.remove('is-l', 'is-r', 'is-alone');
        if (m === 'strip') { p.hidden = false; return; }
        var pv = $('.s1-pnav a.btn:not(.btn--amber)', p); if (pv) { pv.hidden = false; pv.setAttribute('href', '#ep' + ep + '-p' + i); }
        if (m === 'spread') {
          var s0 = pg - ((pg - 1) % 2); p.hidden = !(i === s0 - 1 || i === s0); if (!p.hidden) p.classList.add(i === s0 - 1 ? 'is-l' : 'is-r'); if (i === s0 - 1 && s0 === pages.length) p.classList.add('is-alone');
          /* a spread turns two pages at a time: the right page's « previous » goes back a whole spread */
          if (i === s0 && pv) { if (s0 > 1) pv.setAttribute('href', '#ep' + ep + '-p' + (s0 - 2)); else pv.hidden = true; }
          return;
        }
        p.hidden = i !== pg - 1;
      });
    };
    if (m === 'spread' && prev && prev.ep === ep && prev.m === 'spread') {
      var a0 = prev.pg - ((prev.pg - 1) % 2), b0 = pg - ((pg - 1) % 2);
      if (a0 !== b0) { var fwd = b0 > a0; turn(pages[fwd ? Math.min(a0, pages.length - 1) : a0 - 1], pages[fwd ? b0 - 1 : Math.min(b0, pages.length - 1)], fwd, apply); }
      else apply();
    } else apply();
    $$('[data-s1-tab]').forEach(function (t) {
      var on = t.getAttribute('data-s1-tab') === ep; if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
      /* a phone's tab row scrolls: the open episode's tab is brought to the middle of it, the page itself not moved */
      if (on) { var nav = t.parentNode, a = t.getBoundingClientRect(), r = nav.getBoundingClientRect(); nav.scrollLeft += a.left - r.left - (r.width - a.width) / 2; }
    });
    mark(sec, ep, pg);
    cur = { ep: ep, pg: pg, m: m };
    if (m === 'strip') { var tgt = pages[pg - 1]; box.scrollTo({ left: tgt.offsetLeft - box.offsetLeft - (box.clientWidth - tgt.offsetWidth) / 2, behavior: still.matches || !prev ? 'auto' : 'smooth' }); }
    if (focus) { var h = $('.s1-page__h', pages[pg - 1]); if (h) { h.focus({ preventScroll: true }); var top = sec.getBoundingClientRect().top + scrollY - 16; if (top < scrollY) window.scrollTo({ top: top }); } }
  }
  /* a swipe in the strip moves the address and the page list, not the page */
  $$('.s1-pages').forEach(function (box) {
    var t = 0;
    box.addEventListener('scroll', function () {
      if (!box.classList.contains('is-strip')) return;
      clearTimeout(t); t = setTimeout(function () {
        var sec = box.closest('.s1-ep'), ep = sec.getAttribute('data-s1-ep'), pages = $$('.s1-page', box), mid = box.scrollLeft + box.clientWidth / 2, best = 0, bd = 1e9;
        pages.forEach(function (p, i) { var c = p.offsetLeft - box.offsetLeft + p.offsetWidth / 2, dd = Math.abs(c - mid); if (dd < bd) { bd = dd; best = i; } });
        if (cur && cur.ep === ep && cur.pg !== best + 1) { cur.pg = best + 1; mark(sec, ep, best + 1); history.replaceState(null, '', '#ep' + ep + '-p' + (best + 1)); }
      }, 120);
    }, { passive: true });
  });
  [wideQ, phoneQ].forEach(function (q) { (q.addEventListener ? q.addEventListener('change', function () { if (cur) show(cur.ep, cur.pg, false); }) : q.addListener(function () { if (cur) show(cur.ep, cur.pg, false); })); });
  function route(focus) {
    var m = /^#ep(\d\d)(?:-p(\d))?$/.exec(location.hash);
    if (m) return show(m[1], +(m[2] || 1), focus);
    if (!cur) show(ids[0], 1, false);
  }
  addEventListener('hashchange', function () { route(true); });
  route(false);

  /* ---- the calibration: a pick shows its reason, five picks give the score and where to start; nothing is kept ---- */
  var cal = $('[data-s1-cal]');
  if (cal) {
    var qs = $$('.s1-cal__q', cal), res = $('[data-s1-res]');
    qs.forEach(function (q) {
      var ok = +q.getAttribute('data-ok'), bs = $$('button', q);
      bs.forEach(function (b, j) {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          if (q.hasAttribute('data-done')) return;
          q.setAttribute('data-done', j === ok ? '1' : '0');
          bs.forEach(function (x, i) { x.disabled = true; x.setAttribute('aria-pressed', String(x === b)); if (i === ok) x.setAttribute('data-v', 'right'); else if (x === b) x.setAttribute('data-v', 'wrong'); });
          $('.s1-cal__why', q).hidden = false;
          var answered = qs.filter(function (x) { return x.hasAttribute('data-done'); });
          if (answered.length < qs.length) return;
          var right = answered.filter(function (x) { return x.getAttribute('data-done') === '1'; }).length, miss = {};
          answered.forEach(function (x) { if (x.getAttribute('data-done') === '0') { var t = x.getAttribute('data-tag'); miss[t] = (miss[t] || 0) + 1; } });
          var go = right === qs.length ? 'all' : (miss['06'] || 0) >= (miss['00'] || 0) ? '06' : '00';
          $('[data-s1-score]', res).textContent = right + ' / ' + qs.length;
          $$('[data-go]', res).forEach(function (p) { p.hidden = p.getAttribute('data-go') !== go; });
          res.hidden = false;
          var a = $$('[data-s1-page$="-3"]').filter(function (x) { return x.closest('#ep00'); })[0];
          if (a) { $('.s1-ok', a).hidden = false; a.classList.add('is-passed'); }
        });
      });
    });
  }

  /* ---- Kūro's beats: the pose swaps (its pop is CSS, still under reduced motion) and the line changes ---- */
  function pose(fig, i, text) {
    var img = $('[data-s1-pose]', fig), ps = (fig.getAttribute('data-poses') || '').split(' ');
    if (img && ps[i] && img.getAttribute('src').indexOf(ps[i] + '.webp') < 0) {
      img.setAttribute('src', img.getAttribute('src').replace(/[a-z0-9-]+\.webp$/, ps[i] + '.webp'));
      fig.classList.remove('is-beat'); void fig.offsetWidth; fig.classList.add('is-beat');
    }
    if (text != null) $('[data-s1-say]', fig).textContent = text;
  }

  /* ---- the tamper toy (EP.01 « Break the Chain »): four blocks, each fingerprint made from the one before; change the
     deposit and every later block breaks; recalculate your copy and the two witness copies still refuse it. The
     fingerprint is a short FNV-1a, a teaching stand-in for a real hash, said so nowhere it would matter. ---- */
  var fp = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
  $$('[data-s1-chain]').forEach(function (box) {
    var blks = $$('[data-blk]', box), inp = $('input[data-amt]', box), fix = $('[data-s1-fix]', box), fig = $('[data-s1-beat]', box);
    var st = $('[data-s1-st]', box), end = $('[data-s1-end]', box), say = {}, start = $('[data-s1-say]', fig).textContent;
    $$('[data-s1-say] [data-k]', box).forEach(function (n) { say[n.getAttribute('data-k')] = n.textContent; });
    var txt = blks.map(function (b) { return $('.s1-blk__t', b).textContent; });
    /* amounts read with the page's grouping: a narrow space in French and Arabic (Western digits), a comma in English */
    var lang = d.documentElement.lang || 'fr', grp = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, lang.indexOf('en') === 0 ? ',' : '\u202f'); };
    $$('b[data-amt]', box).forEach(function (n) { n.textContent = grp(n.getAttribute('data-amt')); });
    var amt = function (i) { var b = blks[i], a = $('[data-amt]', b); return a.tagName === 'INPUT' ? String(Math.max(0, Math.round(+a.value || 0))) : a.getAttribute('data-amt'); };
    var chain = function (amts) { var prev = '00000000', out = []; amts.forEach(function (a, i) { var h = fp(prev + '|' + txt[i] + '|' + a); out.push({ prev: prev, h: h }); prev = h; }); return out; };
    var orig = chain(blks.map(function (b, i) { return i === 1 ? inp.defaultValue : amt(i); }));
    var kept = orig.map(function (x) { return x.prev; }), fixed = false;
    function draw() {
      var amts = blks.map(function (b, i) { return amt(i); }), now = chain(amts), broke = -1, mine;
      /* the copy as stored: each block keeps the « previous » it was written with until the copy is recalculated */
      blks.forEach(function (b, i) {
        var prev = fixed ? now[i].prev : kept[i], h = fp(prev + '|' + txt[i] + '|' + amts[i]);
        var bad = i > 0 && prev !== (fixed ? now[i - 1].h : fp(kept[i - 1] + '|' + txt[i - 1] + '|' + amts[i - 1]));
        if (bad && broke < 0) broke = i;
        $('[data-prev]', b).textContent = prev; $('[data-hash]', b).textContent = h;
        b.classList.toggle('is-bad', broke >= 0 && i >= broke); mine = h;
      });
      var changed = amts[1] !== inp.defaultValue, last = orig[orig.length - 1].h;
      $$('[data-wit]', box).forEach(function (w) { w.textContent = last; });
      $$('[data-wit-v]', box).forEach(function (w) { var ok = broke < 0 && mine === last; w.textContent = ok ? say.ok : say.bad; w.parentNode.classList.toggle('is-bad', !ok); });
      fix.disabled = !(broke >= 0);
      var step = broke >= 0 ? 1 : changed ? 2 : 0;
      box.setAttribute('data-step', String(step));
      pose(fig, step, step === 0 ? start : step === 1 ? say.say2 : say.say3);
      st.textContent = step === 1 ? say.say2 : step === 2 ? say.refused : '';
      if (step === 2) end.hidden = false;
    }
    inp.addEventListener('input', function () { fixed = false; draw(); });
    fix.addEventListener('click', function () { fixed = true; kept = chain(blks.map(function (b, i) { return amt(i); })).map(function (x) { return x.prev; }); draw(); fixed = false; });
    draw();
  });

  /* ---- the field manual: the episode's passed tests (their method and Kūro's answer, in the page's language) and its
     card once earned; printed on its own ---- */
  var W = function (k) { var n = $('[data-s1-w="' + k + '"]'); return n ? n.textContent : ''; };
  function manual(ep) {
    var box = $('[data-s1-manual]'), sec = d.getElementById('ep' + ep), M = window.LANT_MSB || {};
    box.textContent = ''; box.setAttribute('data-ep', ep);
    box.appendChild(el('p', 's1-manual__k', W('manual') + ' · EP.' + ep));
    var h = $('.s1-ep__h', sec); box.appendChild(el('h2', null, h ? h.textContent : ''));
    var sub = $('.s1-ep__sub', sec); if (sub) box.appendChild(el('p', 's1-manual__sub', sub.textContent));
    $$('[data-s1-page][data-ms]', sec).forEach(function (a) {
      var b = a.getAttribute('data-book'), id = a.getAttribute('data-ms'), L = M[b], m = L && L.missions && L.missions[id];
      if (!m || !passed(b, id)) return;
      var s = el('section', 's1-manual__ms');
      s.appendChild(el('h3', null, m.title));
      s.appendChild(el('p', 's1-manual__goal', m.goal));
      s.appendChild(el('h4', null, W('method')));
      var ul = el('ul'); (m.method || []).forEach(function (x) { var li = el('li'); li.appendChild(el('b', null, x.h + ' ')); li.appendChild(d.createTextNode(x.t)); ul.appendChild(li); }); s.appendChild(ul);
      if (m.transfer && m.transfer.model) { s.appendChild(el('h4', null, W('model'))); s.appendChild(el('p', null, m.transfer.model)); }
      box.appendChild(s);
    });
    var card = d.getElementById('card-' + ep);
    if (card && card.classList.contains('is-got')) {
      var c = el('section', 's1-manual__card');
      c.appendChild(el('h3', null, $('.s1-card__h', card).textContent));
      c.appendChild(el('p', null, W('def') + ' ' + $('.s1-card__def span', card).textContent));
      c.appendChild(el('p', null, W('recall') + ' ' + $('.s1-card__rc span', card).textContent));
      box.appendChild(c);
    }
  }
  $$('[data-s1-print]').forEach(function (b) {
    b.addEventListener('click', function () { manual(b.getAttribute('data-s1-print')); d.body.classList.add('s1-printing'); window.print(); });
  });
  addEventListener('afterprint', function () { d.body.classList.remove('s1-printing'); });

  paint();
  d.addEventListener('numidea:mission', function () { setTimeout(paint, 0); });
  addEventListener('storage', paint);
})();
