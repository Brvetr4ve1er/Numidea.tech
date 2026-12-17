/* Numidea Labs — a Lanterne season (hub/season.js, 2026-12-14, thread « Make the Lanterne courses really teach »).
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

  /* ---- one episode, one page ---- */
  var cur = null;
  function show(ep, pg, focus) {
    if (ids.indexOf(ep) < 0) { ep = ids[0]; pg = 1; }
    var sec = d.getElementById('ep' + ep), pages = $$('.s1-page', sec);
    if (!(pg >= 1 && pg <= pages.length)) pg = 1;
    eps.forEach(function (e) { e.hidden = e !== sec; });
    pages.forEach(function (p, i) { p.hidden = i !== pg - 1; });
    $$('[data-s1-tab]').forEach(function (t) {
      var on = t.getAttribute('data-s1-tab') === ep; if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
      /* a phone's tab row scrolls: the open episode's tab is brought to the middle of it, the page itself not moved */
      if (on) { var nav = t.parentNode, a = t.getBoundingClientRect(), r = nav.getBoundingClientRect(); nav.scrollLeft += a.left - r.left - (r.width - a.width) / 2; }
    });
    $$('[data-s1-page]', sec).forEach(function (a) { var on = a.getAttribute('data-s1-page') === ep + '-' + pg; if (on) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    cur = { ep: ep, pg: pg };
    if (focus) { var h = $('.s1-page__h', pages[pg - 1]); if (h) { h.focus({ preventScroll: true }); var top = sec.getBoundingClientRect().top + scrollY - 16; if (top < scrollY) window.scrollTo({ top: top }); } }
  }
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
