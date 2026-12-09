/* The jump list and the game chip (2026-12-05, thread "navbar for all ages", round two, step 3).
   Loaded only when needed, by assets/carry.js: on the first « Chercher » (a [data-jump] button, or Ctrl/⌘K), or, for a
   player (a game key on this device), once the page is idle, for the chip. Nothing of it is on a first load.
   THE LIST: a modal <dialog> (everything behind it inert, Escape closes, focus back where it was) holding a combobox
   (WAI-ARIA 1.2: the field keeps focus, ↑ ↓ Home End move the active option, Enter opens it). Empty, it lists every
   page, so it can be browsed without typing; a word narrows it to the pages and sections that hold every word, accents,
   case and Arabic vowel marks ignored. The index is assets/nav/jump.<lang>.json, written by scripts/build-jump.mjs from
   the built pages: one fetch, on the first open, in the page's language.
   THE CHIP: rank and Encre, added up by the game's own core (hub/game.js: NumideaGameCore, loaded here for a player
   on a page that is not the Librairie's, whose atlases draw their own chip) from assets/nav/game.json. Shown once some
   Encre is earned: at the top of the list, at the top of the page's Menu, and as a seal on the « Chercher » button
   (aria-hidden: the chip in the list and the Menu is the one read out). It never moves the page: the Menu is closed
   when it lands, the seal sits over the button's corner. Words: here, in the three languages (textContent only). */
(function (W) {
  'use strict';
  var d = document, html = d.documentElement;
  var me = d.currentScript, src = me ? me.src : '';
  var ASSETS = src.replace(/nav\/jump\.js.*$/, ''), Q = (src.match(/\?[^#]*$/) || [''])[0], ROOT = ASSETS + '../';
  var WORDS = {
    fr: { h: 'Aller à une page', ph: 'Un mot : prix, banque, Kūro…', hint: '↑ ↓ pour choisir, Entrée pour ouvrir, Échap pour fermer.', close: 'Fermer', list: 'Pages du site',
      n0: 'Rien pour « {q} ». Essayez un autre mot, ou videz le champ pour tout voir.', n1: '1 page', nn: '{n} pages', all: 'Toutes les pages : {n}', here: 'Vous êtes ici', load: 'Chargement…', fail: 'La liste ne se charge pas. Le Menu mène aux mêmes pages.',
      k: { site: 'Le site', studio: 'L’Atelier', lib: 'La Lanterne', world: 'Le monde', book: 'Brand book', shop: 'Boutique', play: 'À voir' },
      chip: '{r} · {n} Encre', chipA: 'Votre rang : {r}, {n} Encre. Ouvrir le passeport.', next: 'Encore {n} pour le rang {k}' },
    en: { h: 'Go to a page', ph: 'A word: prices, bank, Kūro…', hint: '↑ ↓ to choose, Enter to open, Escape to close.', close: 'Close', list: 'Pages of the site',
      n0: 'Nothing for “{q}”. Try another word, or clear the field to see everything.', n1: '1 page', nn: '{n} pages', all: 'All pages: {n}', here: 'You are here', load: 'Loading…', fail: 'The list will not load. The Menu leads to the same pages.',
      k: { site: 'The site', studio: 'The Workshop', lib: 'The Lantern', world: 'The world', book: 'Brand book', shop: 'Shop', play: 'To see' },
      chip: '{r} · {n} Encre', chipA: 'Your rank: {r}, {n} Encre. Open the passport.', next: '{n} more for the next rank, {k}' },
    ar: { h: 'انتقل إلى صفحة', ph: 'كلمة: الأسعار، البنك، كورو…', hint: '↑ ↓ للاختيار، Enter للفتح، Escape للإغلاق.', close: 'إغلاق', list: 'صفحات الموقع',
      n0: 'لا شيء لـ «{q}». جرّب كلمة أخرى، أو امسح الحقل لترى كل الصفحات.', n1: 'صفحة واحدة', nn: '{n} صفحات', all: 'كل الصفحات: {n}', here: 'أنت هنا', load: 'جارٍ التحميل…', fail: 'تعذّر تحميل القائمة. القائمة الرئيسية تقود إلى الصفحات نفسها.',
      k: { site: 'الموقع', studio: 'الورشة', lib: 'الفانوس', world: 'العالم', book: 'دليل العلامة', shop: 'المتجر', play: 'للمشاهدة' },
      chip: '{r} · {n} حبر', chipA: 'رتبتك: {r}، {n} حبر. افتح الجواز.', next: '{n} أخرى للرتبة التالية، {k}' }
  };
  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2); return WORDS[l] ? l : 'fr'; };
  var w = function (k, v) { var s = WORDS[lang()][k]; return v ? String(s).replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; }) : s; };
  var num = function (n) { try { return n.toLocaleString(lang() === 'ar' ? 'ar-DZ-u-nu-latn' : lang()); } catch (e) { return String(n); } };
  var mk = function (tag, cls, parent, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  var css = null;
  var style = function () {
    if (css) return css;
    return (css = new Promise(function (ok) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = ASSETS + 'nav/jump.css' + Q; l.onload = l.onerror = function () { ok(); }; d.head.appendChild(l); }));
  };

  /* ---- the index ---- */
  var cache = {};
  var index = function (L) {
    return cache[L] || (cache[L] = fetch(ASSETS + 'nav/jump.' + L + '.json' + Q).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (rows) {
      var items = [];
      rows.forEach(function (r, i) {
        var page = { p: i, kind: r[0], url: ROOT + r[1], key: r[1].replace(/^(en|ar)\//, ''), title: r[2], line: r[3], sec: false };
        items.push(page);
        r[4].forEach(function (s) { items.push({ p: i, kind: r[0], url: ROOT + r[1] + s[0], title: s[1], line: r[2], sec: true }); });
      });
      items.forEach(function (it) { var al = it.sec ? '' : (ALIAS[it.key] || {})[L] || ''; it.n = fold(it.title + ' ' + al); it.hay = fold(it.title + ' ' + al + ' ' + it.line + ' ' + WORDS[L].k[it.kind]); });
      return items;
    }).catch(function (e) { delete cache[L]; throw e; }));
  };
  /* the words a visitor types for a door, where the page's own title does not hold them (the bar's names, and the
     plain ones: « prix » finds the price guide, not only a section titled « Les prix ») */
  var ALIAS = {
    'tarifs/': { fr: 'tarifs prix devis combien', en: 'prices pricing cost quote how much', ar: 'الأسعار سعر تكلفة كم' },
    '': { fr: 'accueil travaux réalisations contact', en: 'home work projects contact', ar: 'الرئيسية الأعمال تواصل' },
    'hub/': { fr: 'l’atelier studio services', en: 'the workshop studio services', ar: 'الورشة الاستوديو الخدمات' },
    'hub/lanterne/': { fr: 'la lanterne cours leçons passeport', en: 'the lantern courses lessons passport', ar: 'الفانوس دروس جواز' },
    'hub/bible/': { fr: 'la bible personnages', en: 'the bible characters', ar: 'الدفتر الشخصيات' }
  };
  /* accents, case, Arabic vowel marks and the letter forms a reader does not type apart */
  function fold(s) {
    return String(s).normalize('NFD').replace(/[̀-ًͯ-ٰٟـ]/g, '').toLowerCase()
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[’'`]/g, "'").replace(/œ/g, 'oe');
  }
  function find(items, q) {
    /* an Arabic word is looked up without its article and the small words glued to it (البنك → بنك, بالبنك → بنك) */
    var t = fold(q).split(/[\s,.;:!?«»"“”()·—-]+/).filter(Boolean).map(function (x) { return x.length > 3 ? x.replace(/^(?:[وفبك]?ال|لل)/, '') : x; });
    if (!t.length) return items.filter(function (it) { return !it.sec; });
    var out = [];
    items.forEach(function (it) {
      for (var i = 0; i < t.length; i++) if (it.hay.indexOf(t[i]) < 0) return;
      var inT = t.every(function (x) { return it.n.indexOf(x) > -1; });
      var at = it.n.indexOf(t[0]);
      var word = at === 0 || (at > 0 && /[\s'’(«]/.test(it.n.charAt(at - 1)));
      out.push({ it: it, s: (inT ? 0 : 4) + (word ? 0 : 2) + (it.sec ? 1 : 0) });
    });
    out.sort(function (a, b) { return a.s - b.s || a.it.p - b.it.p; });
    return out.slice(0, 40).map(function (x) { return x.it; });
  }
  var herePath = function () { return location.pathname.replace(/index\.html$/, ''); };
  var isHere = function (it) { var u; try { u = new URL(it.url, location.href); } catch (e) { return false; } return !it.sec && u.pathname.replace(/index\.html$/, '') === herePath(); };

  /* ---- the dialog ---- */
  var dlg = null, field, list, live, hint, top, chipSlot, opts = [], act = -1, from = null, items = null, seq = 0;
  function build() {
    dlg = mk('dialog', 'jp'); dlg.setAttribute('aria-labelledby', 'jp-h');
    top = mk('div', 'jp__top', dlg);
    mk('h2', 'jp__h', top).id = 'jp-h';
    var x = mk('button', 'jp__x', top); x.type = 'button';
    x.addEventListener('click', function () { dlg.close(); });
    chipSlot = mk('div', 'jp__chip', dlg);
    var lab = mk('div', 'jp__field', dlg);
    var ico = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); ico.setAttribute('viewBox', '0 0 24 24'); ico.setAttribute('aria-hidden', 'true'); ico.setAttribute('focusable', 'false'); ico.setAttribute('class', 'jp__i');
    ico.innerHTML = '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>';
    lab.appendChild(ico);
    field = mk('input', 'jp__in', lab);
    field.type = 'search'; field.id = 'jp-in'; field.autocomplete = 'off'; field.spellcheck = false; field.setAttribute('enterkeyhint', 'go');
    field.setAttribute('role', 'combobox'); field.setAttribute('aria-expanded', 'true'); field.setAttribute('aria-controls', 'jp-list');
    field.setAttribute('aria-autocomplete', 'list'); field.setAttribute('aria-labelledby', 'jp-h'); field.setAttribute('aria-describedby', 'jp-hint');
    hint = mk('p', 'jp__hint', dlg); hint.id = 'jp-hint';
    live = mk('p', 'jp__live', dlg); live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status');
    list = mk('ul', 'jp__list', dlg); list.id = 'jp-list'; list.setAttribute('role', 'listbox');
    field.addEventListener('input', function () { draw(); });
    field.addEventListener('keydown', key);
    list.addEventListener('mousemove', function (e) { var li = e.target.closest && e.target.closest('[role=option]'); if (li) { var i = opts.indexOf(li); if (i > -1 && i !== act) move(i, false); } });
    /* a click on the backdrop (the dialog box itself, outside its content) closes */
    dlg.addEventListener('click', function (e) { if (e.target === dlg) { var r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });
    dlg.addEventListener('close', function () { html.classList.remove('jp-open'); var f = from; from = null; if (f && f.isConnected && f.focus) f.focus(); });
    d.body.appendChild(dlg);
  }
  function words() {
    d.getElementById('jp-h').textContent = w('h');
    dlg.querySelector('.jp__x').textContent = w('close');
    field.placeholder = w('ph'); hint.textContent = w('hint'); list.setAttribute('aria-label', w('list'));
  }
  function key(e) {
    var n = opts.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (n) move(act < n - 1 ? act + 1 : 0, true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) move(act > 0 ? act - 1 : n - 1, true); }
    else if ((e.key === 'Home' || e.key === 'End') && n && (e.ctrlKey || !field.value)) { e.preventDefault(); move(e.key === 'Home' ? 0 : n - 1, true); }
    else if (e.key === 'Enter') { e.preventDefault(); if (act > -1 && opts[act]) go(opts[act].querySelector('a')); }
    /* Escape is the dialog's own (cancel), but a page's key handler may have taken it first: closed here as well */
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dlg.close(); }
  }
  function move(i, scroll) {
    if (opts[act]) opts[act].setAttribute('aria-selected', 'false');
    act = i;
    if (!opts[i]) { field.removeAttribute('aria-activedescendant'); return; }
    opts[i].setAttribute('aria-selected', 'true');
    field.setAttribute('aria-activedescendant', opts[i].id);
    if (scroll) opts[i].scrollIntoView({ block: 'nearest' });
  }
  function go(a) {
    if (!a) return;
    var same = a.pathname === location.pathname && a.hash;
    dlg.close();
    if (same) { location.hash = a.hash; var t = d.getElementById(a.hash.slice(1)); if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }
    else location.assign(a.href);
  }
  function draw() {
    list.textContent = ''; opts = []; act = -1; field.removeAttribute('aria-activedescendant');
    if (!items) return;
    var q = field.value.trim(), res = find(items, q), my = ++seq;
    res.forEach(function (it, i) {
      var li = mk('li', 'jp__o' + (it.sec ? ' jp__o--sec' : ''), list); li.id = 'jp-o' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      var a = mk('a', '', li); a.href = it.url; a.tabIndex = -1;
      a.addEventListener('click', function (e) { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go(a); } });
      mk('span', 'jp__k jp__k--' + it.kind, a, WORDS[lang()].k[it.kind]);
      mk('b', 'jp__t', a, it.title);
      if (it.line) mk('span', 'jp__l', a, it.line);
      if (isHere(it)) { li.classList.add('is-here'); mk('span', 'jp__here', a, w('here')); }
      opts.push(li);
    });
    if (res.length) move(0, false);
    /* the count, said after the reader pauses (not at every letter) */
    clearTimeout(draw.t);
    draw.t = setTimeout(function () { if (my !== seq) return; live.textContent = !q ? w('all', { n: res.length }) : res.length ? (res.length === 1 ? w('n1') : w('nn', { n: res.length })) : w('n0', { q: q }); }, 450);
    if (!res.length) mk('li', 'jp__none', list, w('n0', { q: q })).setAttribute('role', 'presentation');
  }
  function open(opener) {
    var L = lang();
    return style().then(function () {
      if (!dlg) build();
      if (dlg.open) return;
      words();
      from = opener && opener.focus ? opener : d.activeElement;
      /* opened from a Menu (its « Chercher une page »): the Menu closes first, and the list opens once it has handed
         focus back to its own button (the home's in the next frame), which is where focus returns after the list */
      var menus = shut();
      if (menus) return new Promise(function (ok) { requestAnimationFrame(function () { requestAnimationFrame(function () { from = d.activeElement !== d.body ? d.activeElement : from; ok(show(L)); }); }); });
      return show(L);
    });
  }
  function shut() {
    var n = 0, hm = d.querySelector('.mobile-menu.open .close');
    if (hm) { hm.click(); n++; }
    [].forEach.call(d.querySelectorAll('dialog.st-menu[open], dialog.menu[open]'), function (m) { m.close(); n++; });
    return n;
  }
  function show(L) {
    if (dlg.open) return;
    field.value = ''; items = null; list.textContent = ''; opts = []; act = -1;
    live.textContent = w('load');
    html.classList.add('jp-open');
    dlg.showModal(); field.focus();
    paintChips();
    return index(L).then(function (it) { if (lang() !== L) return; items = it; draw(); }, function () { live.textContent = w('fail'); });
  }

  /* ---- the chip ---- */
  var P = null, D = null;
  function core() {
    if (W.NumideaGameCore) return Promise.resolve(W.NumideaGameCore);
    return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = ROOT + 'hub/game.js' + Q; s.onload = function () { W.NumideaGameCore ? ok(W.NumideaGameCore) : no(); }; s.onerror = no; d.head.appendChild(s); });
  }
  function chip() {
    if (d.getElementById('game-data')) return Promise.resolve(null);   // the Librairie's atlases draw their own
    return Promise.all([core(), D ? D : fetch(ASSETS + 'nav/game.json' + Q).then(function (r) { if (!r.ok) throw r.status; return r.json(); })]).then(function (x) {
      var C = x[0]; D = x[1];
      var get = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
      var raw = null; try { raw = localStorage.getItem(C.KEY); } catch (e) {}
      var s = C.load(raw, D.ranks.length).s;
      P = C.compute(D, get, s);
      if (!(P.encre > 0)) { P = null; return null; }
      /* the sales pages (the home and the price guide, in FR, EN and AR): no rank and no seal until the visitor
         has really played (sales page audit, 2026-12-09: a cold buyer read « Copiste · 500 Encre » and a « 3 » on
         the search button as noise). Kūro's traces alone, often clicked by chance, don't count. */
      if (/^\/(?:(?:en|ar)\/)?(?:tarifs\/)?(?:index\.html)?$/.test(location.pathname) && !(P.encre - P.parts.seal * (D.pts.seal || 0) > 0)) { P = null; return null; }
      return style().then(paintChips);
    }).catch(function () { return null; });
  }
  function chipEl(cls) {
    var a = mk('a', 'jp-chip ' + cls); a.href = new URL(D.passport || '', ROOT + (lang() === 'fr' ? '' : lang() + '/') + 'hub/lanterne/').href;   // the passport, in the page's language
    a.setAttribute('data-jp-chip', '');
    var seal = mk('span', 'jp-chip__seal', a, String(P.rank)); seal.setAttribute('aria-hidden', 'true');
    /* the rank by its name, as the Librairie's chip says it (game.json names, from lant.ui.game.r.N) */
    var nm = function (r) { return ((D.names || {})[lang()] || [])[r - 1] || String(r); };
    mk('span', 'jp-chip__t', a, w('chip', { r: nm(P.rank), n: num(P.encre) }));
    var nx = P.next ? w('next', { n: num(P.next.left), k: nm(P.next.rank) }) : '';
    if (nx) mk('span', 'jp-chip__n', a, nx);
    a.style.setProperty('--p', String(P.p));
    a.setAttribute('aria-label', w('chipA', { r: nm(P.rank), n: num(P.encre) }) + (nx ? ' ' + nx + '.' : ''));
    return a;
  }
  function paintChips() {
    if (!P) return;
    if (chipSlot) { chipSlot.textContent = ''; chipSlot.appendChild(chipEl('jp-chip--list')); }
    /* the Menu's: the first row under its top bar (the home's .mobile-menu, the Studio's sheet, the Lanterne's dialog) */
    [].forEach.call(d.querySelectorAll('.mobile-menu .menu-top, .st-menu .st-menu__top, dialog.menu .menu__top'), function (row) {
      var old = row.parentNode.querySelector(':scope > .jp-chip'); if (old) old.remove();
      row.insertAdjacentElement('afterend', chipEl('jp-chip--menu'));
    });
    /* the seal on each « Chercher » button: over its corner, so it moves nothing */
    [].forEach.call(d.querySelectorAll('.jump-btn'), function (b) {
      var s = b.querySelector('.jp-seal') || mk('span', 'jp-seal', b); s.setAttribute('aria-hidden', 'true'); s.textContent = String(P.rank);
    });
  }

  W.numideaJump = { open: open, chip: chip };
  /* a page that switches language in place (the Studio's ?lang=, La Carte): the chip's and the list's words follow */
  if (W.MutationObserver) new MutationObserver(function () { if (dlg && dlg.open) { words(); index(lang()).then(function (it) { items = it; draw(); }); } paintChips(); }).observe(html, { attributes: true, attributeFilter: ['lang'] });
})(window);
