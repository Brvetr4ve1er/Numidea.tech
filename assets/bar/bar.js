/* assets/bar/bar.js — the same language switch (FR EN ع) and the same « Menu » on every section of the site (owner's
   visual-sweep pick, 2026-12-08: five sections had five headers; each keeps its own look, these two controls are the
   constants). A page puts <div class="nlb" data-nlb="query|none" data-root="../"></div> in its header and loads this file
   deferred. query: the page reads ?lang= (carte, comptoir, scene); none: an English-only page (no switch, the menu only);
   book: a book (bible, brand books, design sweep 04, 2026-12-13): FR and EN link to the page's <link rel=alternate hreflang>
   versions (only the ones that exist), ع to its Arabic summary card #ar (?lang=ar lands on that card).
   The menu holds the site's five doors, named as the home's command bar names them, plus the home and la Galerie
   (owner, 2026-12-17: "place it"). */
(function () {
  'use strict';
  var d = document, host = d.querySelector('.nlb[data-nlb]');
  if (!host || host.dataset.on) return; host.dataset.on = '1';
  var T = {
    fr: { menu: 'Menu', close: 'Fermer', langs: 'Langue', nav: 'Le site', home: 'Accueil', work: 'Travaux', price: 'Tarifs', lant: 'La Lanterne', atel: 'L’Atelier', gal: 'La Galerie', contact: 'Contact' },
    en: { menu: 'Menu', close: 'Close', langs: 'Language', nav: 'The site', home: 'Home', work: 'Work', price: 'Pricing', lant: 'The Lantern', atel: 'The Studio', gal: 'The Gallery', contact: 'Contact' },
    ar: { menu: 'القائمة', close: 'إغلاق', langs: 'اللغة', nav: 'الموقع', home: 'الرئيسية', work: 'الأعمال', price: 'الأسعار', lant: 'الفانوس', atel: 'الورشة', gal: 'المعرض', contact: 'تواصل' }
  };
  var q = new URLSearchParams(location.search).get('lang');
  var lang = T[q] ? q : (T[(d.documentElement.lang || 'fr').slice(0, 2)] ? d.documentElement.lang.slice(0, 2) : 'fr');
  var t = T[lang], root = host.dataset.root || '../', mode = host.dataset.nlb;
  var pre = lang === 'fr' ? '' : lang + '/';
  var mk = function (tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  var AYN = '<svg class="nlb-ayn" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M16.2 6.2C14.4 4.2 9.8 4.4 9.2 7.8C8.7 10.6 11.6 12 15.2 11.3C9.4 12.4 4.8 15 5.6 18.6C6.4 22.2 13.6 22.6 18.6 18.6"/></svg>';
  if (mode === 'book') {
    var docl = (d.documentElement.lang || 'fr').slice(0, 2), alt = {};
    [].forEach.call(d.querySelectorAll('link[rel="alternate"][hreflang]'), function (l) { alt[l.hreflang.slice(0, 2)] = new URL(l.href).pathname; });
    var card = d.getElementById('ar');
    if (T[docl]) { lang = docl; t = T[lang]; pre = lang === 'fr' ? '' : lang + '/'; }
    var gb = mk('div', 'nlb-lang'); gb.setAttribute('role', 'group'); gb.setAttribute('aria-label', t.langs);
    [['fr', 'FR', 'Français (FR)'], ['en', 'EN', 'English (EN)'], ['ar', '', 'العربية (ع)']].forEach(function (l) {
      var href = l[0] === 'ar' ? (card ? '#ar' : null) : (l[0] === docl ? '#top' : alt[l[0]]);
      if (!href) return;
      var a = mk('a', null, l[1]); a.href = href; a.hreflang = l[0]; a.setAttribute('aria-label', l[2]);
      if (l[0] !== 'ar') a.lang = l[0]; else a.innerHTML = AYN;
      if (l[0] === (q === 'ar' && card ? 'ar' : docl)) a.setAttribute('aria-current', 'true');
      gb.appendChild(a);
    });
    host.appendChild(gb);
    if (q === 'ar' && card && !location.hash) addEventListener('load', function () { card.scrollIntoView(); card.focus({ preventScroll: true }); });
  }
  if (mode === 'query') {
    var g = mk('div', 'nlb-lang'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', t.langs);
    [['fr', 'FR', 'Français (FR)'], ['en', 'EN', 'English (EN)'], ['ar', '', 'العربية (ع)']].forEach(function (l) {
      var u = new URL(location.href); if (l[0] === 'fr') u.searchParams.delete('lang'); else u.searchParams.set('lang', l[0]);
      var a = mk('a', null, l[1]); a.href = u.pathname + u.search + u.hash; a.hreflang = l[0]; a.setAttribute('aria-label', l[2]);
      if (l[0] !== 'ar') a.lang = l[0]; else a.innerHTML = AYN;
      if (l[0] === lang) a.setAttribute('aria-current', 'true');
      g.appendChild(a);
    });
    host.appendChild(g);
  }
  var btn = mk('button', 'nlb-btn'); btn.type = 'button'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'nlb-panel');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  btn.appendChild(mk('span', null, t.menu));
  var panel = mk('nav', 'nlb-panel'); panel.id = 'nlb-panel'; panel.hidden = true; panel.setAttribute('aria-label', t.nav);
  if (lang === 'ar') panel.dir = 'rtl';
  var list = mk('ul');
  [['home', ''], ['work', '#work'], ['price', 'tarifs/'], ['lant', 'hub/lanterne/'], ['atel', 'hub/'], ['gal', 'galerie/'], ['contact', '#contact']].forEach(function (k) {
    var li = mk('li'), a = mk('a', null, t[k[0]]);
    // la Galerie is one page for all three languages (?lang=), so it takes no en/ or ar/ prefix
    a.href = k[0] === 'gal' ? root + k[1] + (lang === 'fr' ? '' : '?lang=' + lang) : root + pre + k[1]; li.appendChild(a); list.appendChild(li);
  });
  panel.appendChild(list);
  host.appendChild(btn); host.appendChild(panel);
  /* one header on every page (owner's go on the site plan, step 6, 2026-12-21): a HUD bar with no doors of its own
     gets the site's five, named as the home's command bar names them, from 1100px up (the Menu holds them below).
     Under /hub/ the Atelier's door is the one you are in. */
  var bar = host.closest('.nlb-hud,.gx-top');
  if (bar && !bar.querySelector('.cmd-bar')) {
    var dn = mk('nav', 'cmd-bar nlb-doors'); dn.setAttribute('aria-label', t.nav);
    var inHub = /\/hub\/(?!lanterne)/.test(location.pathname);
    [['work', '#work'], ['price', 'tarifs/'], ['lant', 'hub/lanterne/'], ['atel', 'hub/'], ['contact', '#contact']].forEach(function (k) {
      var a = mk('a', 'cmd-slab'), sp = mk('span', null, t[k[0]]); a.href = root + pre + k[1]; a.appendChild(sp);
      if (k[0] === 'atel' && inHub) a.setAttribute('aria-current', 'true');
      dn.appendChild(a);
    });
    var before = bar.querySelector('.ct-lang') || bar.querySelector('.gx-tools') || host;   // la Galerie's: a grid column of their own (bar.css)
    before.parentNode.insertBefore(dn, before);
    bar.classList.add('has-doors');
  }
  var set = function (on) {
    panel.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    if (on) { var f = panel.querySelector('a'); if (f) f.focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', function () { set(panel.hidden); });
  /* the phone tabs (decision board, round 2, 2026-12-14: Le Comptoir and La Carte lost them): a page whose host says
     data-nlb-tabs gets the site's five doors at the thumb under 600 px, in its language, the same markup as the
     Studio's (scripts/lib/doors.mjs) and styled by bar.css .m-tabs. The red Contact tab is the chat's (chat.js tab()). */
  if (host.hasAttribute('data-nlb-tabs') && !d.querySelector('body>.m-tabs')) {
    var TW = {
      fr: { work: 'Travaux', price: 'Tarifs', lant: 'Lanterne', atel: 'Atelier', contact: 'Contact', aria: 'Accès rapide' },
      en: { work: 'Work', price: 'Pricing', lant: 'Lantern', atel: 'Studio', contact: 'Contact', aria: 'Quick access' },
      ar: { work: 'الأعمال', price: 'الأسعار', lant: 'الفانوس', atel: 'الورشة', contact: 'تواصل', aria: 'وصول سريع' }
    }[lang];
    var IC = {
      work: '<rect x="3" y="4.5" width="18" height="15" rx="1"/><path d="M3 9h18M6 6.8h.01M8.5 6.8h.01"/>',
      price: '<path d="M3.5 12.5 12 4h7.5v7.5L11 20Z"/><circle cx="15.5" cy="8" r="1.4"/>',
      lant: '<path d="M9.5 2.5h5M12 2.5V5M7.5 5h9l-1.2 13H8.7Z"/><path d="M12 9.5c1.3 1.2 1.3 2.8 0 4-1.3-1.2-1.3-2.8 0-4Z"/><path d="M8 21h8"/>',
      atel: '<path d="M15 4.5 19.5 9 9 19.5H4.5V15Z"/><path d="m12.5 7 4.5 4.5"/>',
      contact: '<path d="M4 5h16v11H10l-5 4v-4H4Z"/><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01"/>'
    };
    var tabs = mk('nav', 'm-tabs'); tabs.setAttribute('aria-label', TW.aria);
    if (lang === 'ar') tabs.dir = 'rtl';
    [['work', '#work'], ['price', 'tarifs/'], ['lant', 'hub/lanterne/'], ['atel', 'hub/'], ['contact', '#contact']].forEach(function (k) {
      var a = mk('a', 'm-tab' + (k[0] === 'contact' ? ' m-tab--go' : '')); a.href = root + pre + k[1];
      a.innerHTML = '<svg class="di" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + IC[k[0]] + '</svg>';
      a.appendChild(mk('span', null, TW[k[0]])); tabs.appendChild(a);
    });
    d.body.appendChild(tabs);
  }
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  d.addEventListener('click', function (e) { if (!panel.hidden && !host.contains(e.target)) set(false); });
  panel.addEventListener('focusout', function (e) { if (!panel.hidden && e.relatedTarget && !host.contains(e.relatedTarget)) set(false); });
})();

/* the HUD bar's live layer (2026-12-18): hud-fx.css + .js beside this file, once the page is idle (carry.js asks the same) */
(function () {
  var me = document.currentScript;
  if (!me || !me.src || !document.querySelector('.nlb-hud,.gx-top')) return;
  var u = function (x) { return me.src.replace(/bar\.js(\?|$)/, 'hud-fx.' + x + '$1'); };
  var go = function () {
    if (window.nlbFxL) return; window.nlbFxL = 1;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = u('css'); document.head.appendChild(l);
    var s = document.createElement('script'); s.src = u('js'); document.head.appendChild(s);
  };
  var idle = function () { (window.requestIdleCallback || setTimeout)(go, { timeout: 2e3 }); };
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();
