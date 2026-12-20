/* ============================================================
   Numidea Labs: the books as a zine you leaf through.
   Loaded with `defer` by a book whose <body> carries data-zine, after
   book.js. Without it (or with "Défiler") the book is the long page of
   plates it always was; this file only reads that page and lays the same
   content out as printed pages:

   - a cover, the contents, the Arabic summary (right-to-left), then for
     every plate an opening page (number, title, text) and one page per
     picture, with its title and what it shows, then the way onward;
   - wide screens: a two-page spread and a 3D leaf turn (click a page,
     the arrows, the keys, a swipe); phones: one page per screen in a
     snap row;
   - right-to-left books (dir="rtl") open and turn the other way;
   - with reduced motion the leaf does not turn, the spread just changes.
   The reader's choice (leaf or scroll) is kept on this device only.
   No network request is made and nothing moves by itself.
   ============================================================ */
(function () {
  'use strict';
  var d = document, root = d.documentElement, B = d.body;
  if (!B || !B.hasAttribute('data-zine') || !('querySelector' in d)) return;
  var main = d.getElementById('main');
  if (!main) return;

  var LANG = (root.lang || 'fr').slice(0, 2);
  var TX = {
    fr: { read: 'Feuilleter le livre', scroll: 'Défiler', prev: 'Page précédente', next: 'Page suivante', go: 'Aller à', contents: 'Sommaire',
          cover: 'Couverture', page: 'p.', of: ' sur ', label: 'Le livre, page par page', strip: 'Faites glisser pour tourner les pages', end: 'Fin du livre', all: 'Toutes les pages', close: 'Fermer', start: 'Début', here: 'Vous êtes ici' },
    en: { read: 'Leaf through the book', scroll: 'Scroll', prev: 'Previous page', next: 'Next page', go: 'Go to', contents: 'Contents',
          cover: 'Cover', page: 'p.', of: ' of ', label: 'The book, page by page', strip: 'Swipe to turn the pages', end: 'End of the book', all: 'All the pages', close: 'Close', start: 'Start', here: 'You are here' },
    ar: { read: 'تصفّح الكتاب', scroll: 'تمرير', prev: 'الصفحة السابقة', next: 'الصفحة التالية', go: 'انتقل إلى', contents: 'الفهرس',
          cover: 'الغلاف', page: 'ص.', of: ' من ', label: 'الكتاب صفحةً صفحة', strip: 'اسحب لتقليب الصفحات', end: 'نهاية الكتاب', all: 'كل الصفحات', close: 'إغلاق', start: 'البداية', here: 'أنت هنا' }
  };
  var T = TX[LANG] || TX.en;
  var KEY = 'numidea.zine';
  var RTL = getComputedStyle(root).direction === 'rtl';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wideQ = window.matchMedia('(min-width:900px) and (min-height:560px)');

  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(e) { return (e && e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clone(n) {
    var c = n.cloneNode(true);
    [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    if (c.removeAttribute) c.removeAttribute('id');
    return c;
  }
  var bookName = txt(d.querySelector('.h1') && d.querySelector('.h1').firstChild) || txt(d.querySelector('h1'));

  /* ---------- 1. the pages, read from the plates ---------- */
  var pages = [], plates = [];
  function page(kind, tone, run, extra) {
    var p = el('article', 'zp zp--' + kind);
    p.setAttribute('data-tone', tone || 'dark');
    p.innerHTML = '<p class="zp__rh"><span>' + esc(run || bookName) + '</span><span class="zp__no"></span></p>';
    if (extra) p.appendChild(extra);
    pages.push(p);
    return p;
  }

  // cover
  (function () {
    var f = d.createDocumentFragment(), h = d.querySelector('.head');
    if (!h) return;
    var k = h.querySelector('.kick'), h1 = h.querySelector('h1'), lede = h.querySelector('.lede');
    if (k) f.appendChild(clone(k));
    if (h1) { var t = el('p', 'zp__title'); t.innerHTML = h1.innerHTML; f.appendChild(t); }
    if (lede) f.appendChild(clone(lede));
    var art = main.querySelector('.arc__i img, .vers__i img');
    if (art) { var a = el('div', 'zp__coverart'); a.appendChild(clone(art)); a.querySelector('img').alt = ''; f.insertBefore(a, f.firstChild); }
    page('cover', 'dark', T.cover, f);
  })();
  var contentsPage = page('toc', 'light', T.contents, el('ol', 'zp__toc'));
  var ar = d.getElementById('ar');
  if (ar) {
    var arp = page('ar', 'light', '', clone(ar.firstElementChild || ar));
    arp.setAttribute('lang', 'ar'); arp.setAttribute('dir', 'rtl');
    arp.querySelector('.zp__rh span').textContent = txt(ar.querySelector('h2'));
  }

  [].forEach.call(main.querySelectorAll('.plate[id]'), function (s) {
    var n = txt(s.querySelector('.plate__n')), t = txt(s.querySelector('.plate__t')), tag = txt(s.querySelector('.plate__tag'));
    var tone = s.getAttribute('data-tone') || 'dark', run = n + ' · ' + t;
    var body = s.querySelector('.plate__body') || s;
    var figs = [].slice.call(body.querySelectorAll('figure.arc__i, figure.vers__i'));
    var f = d.createDocumentFragment();
    f.appendChild(el('p', 'zp__n', esc(n)));
    f.appendChild(el('h2', 'zp__h', esc(t)));
    if (tag) f.appendChild(el('p', 'zp__tag', esc(tag) + (figs.length > 1 ? ' · ' + figs.length + ' ' + (LANG === 'fr' ? 'pages' : 'pages') : '')));
    var text = el('div', 'zp__text');
    [].forEach.call(body.children, function (c) {
      if (c.matches('ul.arc, .arc, .vers__w') || c.querySelector('figure.arc__i, figure.vers__i')) return;
      text.appendChild(clone(c));
    });
    if (text.children.length) f.appendChild(text);
    var open = page('open', tone, run, f);
    plates.push({ id: s.id, n: n, t: t, at: pages.length - 1 });
    figs.forEach(function (fig, i) {
      var g = clone(fig); g.className = 'zp__fig';
      var img = g.querySelector('img');
      if (img) { img.loading = 'lazy'; img.decoding = 'async'; }
      var p = page('pic', tone, run, g);
      p.querySelector('.zp__rh span').textContent = run + ' — ' + (i + 1) + T.of + figs.length;
    });
    open.setAttribute('data-plate', s.id);
  });

  (function () {
    var next = main.querySelector('.bk-next'), f = d.createDocumentFragment();
    if (next) f.appendChild(clone(next));
    page('end', 'hot', T.end, f);
  })();

  // contents, with page numbers
  plates.forEach(function (p) {
    var li = el('li', null, '<button type="button" data-at="' + p.at + '"><b>' + esc(p.n) + '</b><span>' + esc(p.t) + '</span><i>' + (p.at + 1) + '</i></button>');
    contentsPage.querySelector('.zp__toc').appendChild(li);
  });
  var N = pages.length;
  pages.forEach(function (p, i) {
    p.querySelector('.zp__no').textContent = i ? T.page + ' ' + (i + 1) : '';
    p.setAttribute('aria-label', (i + 1) + T.of + N);
  });
  if (N < 4) return;

  /* ---------- 2. the reader ---------- */
  // the reader is a <main> of its own: zine.js gives the hidden attribute to the one not shown
  var z = el('main', 'zn');
  z.id = 'zn';
  z.tabIndex = -1;   // the skip link's target while the reader is shown: it takes the focus as the plates did
  z.setAttribute('aria-label', T.label);
  z.setAttribute('aria-roledescription', LANG === 'fr' ? 'livre' : 'book');
  var opts = '<option value="0">' + esc(T.cover) + '</option><option value="1">' + esc(T.contents) + '</option>' +
    plates.map(function (p) { return '<option value="' + p.at + '">' + esc(p.n + ' · ' + p.t) + '</option>'; }).join('');
  z.innerHTML =
    '<div class="zn__bar">' +
      '<button type="button" class="zn__b zn__all" aria-haspopup="dialog"><span class="zn__grid" aria-hidden="true"></span><span class="zn__lab">' + T.all + '</span></button>' +
      '<label class="zn__pick"><span class="vh">' + T.go + '</span><select>' + opts + '</select></label>' +
      '<div class="zn__nav"><button type="button" class="zn__b zn__prev" aria-label="' + T.prev + '"><span aria-hidden="true">' + (RTL ? '→' : '←') + '</span></button>' +
      '<output class="zn__where" aria-live="polite"></output>' +
      '<button type="button" class="zn__b zn__next" aria-label="' + T.next + '"><span aria-hidden="true">' + (RTL ? '←' : '→') + '</span></button></div>' +
      '<button type="button" class="zn__b zn__off">' + T.scroll + ' <span aria-hidden="true">↓</span></button>' +
    '</div>' +
    '<div class="zn__stage"><div class="zn__book"><div class="zn__slot zn__slot--a"></div><div class="zn__slot zn__slot--b"></div></div></div>' +
    '<div class="zn__strip" tabindex="0" role="region" aria-label="' + T.strip + '"></div>' +
    '<input class="zn__range" type="range" min="1" max="' + N + '" value="1" aria-label="' + T.go + '">';
  main.parentNode.insertBefore(z, main);
  var book = z.querySelector('.zn__book'), slotA = z.querySelector('.zn__slot--a'), slotB = z.querySelector('.zn__slot--b');
  var strip = z.querySelector('.zn__strip'), where = z.querySelector('.zn__where'), sel = z.querySelector('select'), range = z.querySelector('.zn__range');
  var store = el('div', 'zn__store'); store.hidden = true; z.appendChild(store);
  pages.forEach(function (p) { store.appendChild(p); });

  // the way back in, in the header, for readers who chose to scroll
  var inBtn = el('button', 'btn zn-in', T.read + ' <span aria-hidden="true">' + (RTL ? '←' : '→') + '</span>');
  inBtn.type = 'button';
  var btns = d.querySelector('.head .btns');
  if (btns) btns.insertBefore(inBtn, btns.firstChild);

  var cur = 0, wide = false, busy = false;
  // spread k shows pages 2k-1 (a) and 2k (b); the cover is alone on the b side
  function spreadOf(i) { return Math.floor((i + 1) / 2); }
  function pa(k) { return pages[2 * k - 1] || null; }
  function pb(k) { return pages[2 * k] || null; }
  function put(slot, p) { slot.textContent = ''; if (p) slot.appendChild(p); slot.classList.toggle('is-empty', !p); }
  // a page's text that runs past its page scrolls: it then takes the keyboard focus too
  function reach() {
    requestAnimationFrame(function () {
      [].forEach.call(z.querySelectorAll('.zn__book .zp__text, .zn__strip .zp__text'), function (t) {
        if (t.scrollHeight > t.clientHeight + 1) t.setAttribute('tabindex', '0'); else t.removeAttribute('tabindex');
      });
    });
  }

  function status() {
    var lo = wide ? Math.max(1, 2 * spreadOf(cur)) : cur + 1, hi = wide ? Math.min(N, 2 * spreadOf(cur) + 1) : cur + 1;
    where.textContent = (lo === hi ? lo : lo + '–' + hi) + T.of + N;
    range.value = cur + 1;
    var at = 0;
    [0, 1].concat(plates.map(function (p) { return p.at; })).forEach(function (a) { if (a <= (wide ? Math.min(N - 1, 2 * spreadOf(cur)) : cur)) at = a; });
    sel.value = String(at);
    z.querySelector('.zn__prev').disabled = cur <= 0;
    z.querySelector('.zn__next').disabled = wide ? 2 * spreadOf(cur) >= N - 1 : cur >= N - 1;
    book.toggleAttribute('data-first', wide && spreadOf(cur) === 0);
    book.toggleAttribute('data-last', wide && !pb(spreadOf(cur)));
  }

  function drawSpread() {
    var k = spreadOf(cur);
    put(slotA, pa(k)); put(slotB, pb(k));
    status(); reach();
  }

  function turn(to) {
    to = Math.max(0, Math.min(N - 1, to));
    if (!wide) { cur = to; var p = pages[to]; if (p) strip.scrollTo({ left: p.offsetLeft - (strip.clientWidth - p.offsetWidth) / 2, behavior: reduce.matches ? 'auto' : 'smooth' }); status(); return; }
    var k0 = spreadOf(cur), k1 = spreadOf(to);
    if (k0 === k1 || busy) { cur = to; status(); return; }
    if (reduce.matches) { cur = to; drawSpread(); return; }
    busy = true;
    var fwd = k1 > k0;
    // the leaf: forward, it carries the current b page on its front and the new a page on its back
    var leaf = el('div', 'zn__leaf' + (fwd ? '' : ' is-back'));
    var front = el('div', 'zn__face zn__face--front'), back = el('div', 'zn__face zn__face--back');
    leaf.appendChild(front); leaf.appendChild(back);
    if (fwd) {
      if (pb(k0)) front.appendChild(pb(k0));
      if (pa(k1)) back.appendChild(pa(k1));
      put(slotB, pb(k1));
    } else {
      if (pa(k0)) back.appendChild(pa(k0));
      if (pb(k1)) front.appendChild(pb(k1));
      put(slotA, pa(k1));
    }
    book.appendChild(leaf);
    cur = to; status();
    book.toggleAttribute('data-first', k1 === 0); book.toggleAttribute('data-last', !pb(k1));
    // force a frame, then turn
    leaf.getBoundingClientRect();
    leaf.classList.add('is-turning');
    var done = false;
    function end() {
      if (done) return; done = true;
      leaf.remove(); busy = false; drawSpread();
    }
    leaf.addEventListener('transitionend', end);
    setTimeout(end, 1100);
  }

  function step(dir) { // dir +1 forward in reading order
    if (wide) { var k = spreadOf(cur) + dir; turn(k <= 0 ? 0 : 2 * k - 1); }
    else turn(cur + dir);
  }

  function layout() {
    var was = wide;
    wide = wideQ.matches;
    // the space left under the site's bar, for the page size
    var top = z.getBoundingClientRect().top + window.scrollY;
    z.style.setProperty('--avail', Math.max(320, window.innerHeight - Math.min(top, 160) - 120) + 'px');
    if (wide) {
      pages.forEach(function (p) { if (p.parentNode === strip) store.appendChild(p); });
      drawSpread();
    } else {
      put(slotA, null); put(slotB, null);
      pages.forEach(function (p) { strip.appendChild(p); });
      if (was !== wide) requestAnimationFrame(function () { var p = pages[cur]; strip.scrollLeft = p.offsetLeft - (strip.clientWidth - p.offsetWidth) / 2; });
      status(); reach();
    }
  }

  // phones: the page in view is the current one
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    if (wide) return;
    es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > .6) { cur = pages.indexOf(e.target); status(); } });
  }, { root: strip, threshold: [.6] }) : null;
  if (io) pages.forEach(function (p) { io.observe(p); });


  /* ---------- 2b. the overview: every page as a thumbnail, by section ---------- */
  var dlg = el('dialog', 'zo');
  dlg.setAttribute('aria-label', T.all);
  (function () {
    var groups = [{ t: T.start, from: 0 }].concat(plates.map(function (p) { return { t: p.n + ' · ' + p.t, from: p.at }; }));
    var html = '<div class="zo__hd"><h2 class="zo__h">' + T.all + ' <small>' + N + '</small></h2><button type="button" class="zn__b zo__x" aria-label="' + T.close + '"><span aria-hidden="true">×</span></button></div><div class="zo__bd">';
    groups.forEach(function (g, gi) {
      var to = gi + 1 < groups.length ? groups[gi + 1].from : N;
      html += '<section class="zo__s"><h3 class="zo__sh">' + esc(g.t) + ' <small>' + (to - g.from) + '</small></h3><ol class="zo__g">';
      for (var i = g.from; i < to; i++) {
        var p = pages[i], img = p.querySelector('.zp__fig img, .zp__coverart img'), cap = p.querySelector('.zp__fig figcaption b');
        var name = i === 0 ? bookName : cap ? txt(cap) : txt(p.querySelector('.zp__h, .zp__title, .bk-next__t, h2')) || txt(p.querySelector('.zp__rh span'));
        var face = img ? '<img src="' + esc(img.getAttribute('src')) + '" alt="" loading="lazy" decoding="async">'
          : '<span class="zo__t" data-tone="' + p.getAttribute('data-tone') + '">' + esc(txt(p.querySelector('.zp__n')) || '') + '<i>' + esc(name) + '</i></span>';
        html += '<li><button type="button" data-at="' + i + '"><span class="zo__f">' + face + '</span><span class="zo__c"><b>' + (i + 1) + '</b> ' + esc(name) + '</span></button></li>';
      }
      html += '</ol></section>';
    });
    dlg.innerHTML = html + '</div>';
  })();
  z.appendChild(dlg);
  function openAll() {
    var on = wide ? [Math.max(0, 2 * spreadOf(cur) - 1), Math.min(N - 1, 2 * spreadOf(cur))] : [cur, cur];
    [].forEach.call(dlg.querySelectorAll('button[data-at]'), function (b) {
      var i = +b.getAttribute('data-at');
      if (i >= on[0] && i <= on[1]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var c = dlg.querySelector('[aria-current]');
    if (c) { c.scrollIntoView({ block: 'center' }); c.focus(); }
  }
  function closeAll() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  z.querySelector('.zn__all').addEventListener('click', openAll);
  dlg.querySelector('.zo__x').addEventListener('click', closeAll);
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) { closeAll(); return; }
    var b = e.target.closest('button[data-at]');
    if (b) { closeAll(); turn(+b.getAttribute('data-at')); z.querySelector('.zn__all').focus(); }
  });

  /* ---------- 3. the controls ---------- */
  z.querySelector('.zn__prev').addEventListener('click', function () { step(-1); });
  z.querySelector('.zn__next').addEventListener('click', function () { step(1); });
  sel.addEventListener('change', function () { turn(+sel.value); });
  range.addEventListener('input', function () { turn(+range.value - 1); });
  contentsPage.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-at]'); if (b) { e.stopPropagation(); turn(+b.getAttribute('data-at')); }
  });
  // a click on a page turns it: the a side goes back, the b side goes on
  book.addEventListener('click', function (e) {
    if (e.target.closest('a, button, select, input')) return;
    if (e.target.closest('.zn__slot--a')) step(-1);
    else if (e.target.closest('.zn__slot--b')) step(1);
  });
  // a swipe on a wide touch screen
  var sx = null;
  book.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') sx = e.clientX; });
  book.addEventListener('pointerup', function (e) {
    if (sx == null) return; var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) step((dx < 0 ? 1 : -1) * (RTL ? -1 : 1));
  });
  d.addEventListener('keydown', function (e) {
    if (!B.classList.contains('zine-on') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest('input, select, textarea, [contenteditable], dialog')) return;
    var k = e.key, f = RTL ? -1 : 1;
    if (k === 'ArrowRight' || k === 'PageDown') { step(f * (k === 'PageDown' ? (RTL ? -1 : 1) : 1)); e.preventDefault(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { step(-f * (k === 'PageUp' ? (RTL ? -1 : 1) : 1)); e.preventDefault(); }
    else if (k === 'g' || k === 'G') { openAll(); e.preventDefault(); }
    else if (k === 'Home') { turn(0); e.preventDefault(); }
    else if (k === 'End') { turn(N - 1); e.preventDefault(); }
  });
  // the plates chip and the old #pNN links open the plate's first page
  function fromHash() {
    var id = (location.hash || '').slice(1), p = plates.filter(function (x) { return x.id === id; })[0];
    if (p) { turn(p.at); if (B.classList.contains('zine-on')) z.scrollIntoView({ block: 'start' }); }
  }
  window.addEventListener('hashchange', function () { if (B.classList.contains('zine-on')) fromHash(); });

  // the skip link leads to the reader while it is shown, to the first plate otherwise
  var skip = d.querySelector('a.skip'), skipTo = skip && skip.getAttribute('href');
  function set(on, save) {
    B.classList.toggle('zine-on', on);
    z.hidden = !on; main.hidden = on;
    if (skip) skip.setAttribute('href', on ? '#zn' : skipTo);
    if (save) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} }
    if (on) { layout(); }
  }
  z.querySelector('.zn__off').addEventListener('click', function () { set(false, true); inBtn.focus(); });
  inBtn.addEventListener('click', function () { set(true, true); z.scrollIntoView({ block: 'start' }); z.querySelector('.zn__next').focus(); });

  var pref = null; try { pref = localStorage.getItem(KEY); } catch (e) {}
  set(pref !== 'off', false);
  fromHash();
  (wideQ.addEventListener ? wideQ.addEventListener('change', layout) : wideQ.addListener(layout));
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (B.classList.contains('zine-on')) layout(); }, 150); });
})();
