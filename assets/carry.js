/* Numedia Labs: links between the site's pages carry the visitor's ad parameters (ref, utm_*, fbclid, gclid) and an
   explicit ?lang=, read from the address as a link is followed; the next page is fetched on intent. Nothing is stored. */
(function () {
  // the site's tempo (the stylesheets' --m-* tokens): 90 BPM, a beat of 667 ms;
  // M(n) is n eighths of a beat
  var BEAT = 2000 / 3;
  var M = function (n) { return Math.round(n * BEAT / 8); };
  var KEEP = /^(ref|fbclid|gclid|lang|utm_[a-z0-9_]+)$/;
  var PAGE = /(\/|\.html?)$/;   // a page, not a PDF or an image

  /* The URL a click on `a` would follow: its own, with the visitor's
     parameters added when it leads to another page of the site. null when
     the href cannot be read. */
  function carried(a) {
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (x) { return null; }
    // same site, another page (not a #jump on this one), and a page rather than a file
    if (u.origin !== location.origin || u.pathname === location.pathname || !PAGE.test(u.pathname)) return u;
    try {
      new URLSearchParams(location.search).forEach(function (v, k) {
        if (KEEP.test(k) && !u.searchParams.has(k)) u.searchParams.set(k, v);
      });
    } catch (x) {}
    return u;
  }
  function carry(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var u = carried(a);
    if (u && u.href !== a.href) a.href = u.href;
  }
  // capture phase, so the href is in place before the browser follows it
  document.addEventListener('click', carry, true);
  document.addEventListener('auxclick', carry, true);

  /* Audience: a contact click (WhatsApp, email, phone) is counted on the canonical host only;
     window.numideaGo(channel) lets assets/app.js count a form that hands off by script. */
  var LIVE = location.hostname === 'www.numedialab.dev';
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  // Vercel Web Analytics only where Vercel serves the page (its previews): the live host is on Cloudflare since 2026-12-11, where this path is a 404 on every load
  if (/\.vercel\.app$/.test(location.hostname) && !document.querySelector('script[src="/_vercel/insights/script.js"]')) {
    var vs = document.createElement('script');
    vs.defer = true;
    vs.src = '/_vercel/insights/script.js';
    document.head.appendChild(vs);
  }
  /* Every count: a virtual view /go/<kind>/<what>/<page>, and a GA4 event numidea_<kind> through gtag (a cookieless
     ping without the consent of assets/consent.js). Names are short slugs. */
  // the consent card (assets/consent.js): pages with the Google tag, live host and Vercel previews
  if ((LIVE || /\.vercel\.app$/.test(location.hostname)) && document.querySelector('script[src*="googletagmanager.com/gtm.js"]')) {
    var me = document.querySelector('script[src*="assets/carry.js"]');
    if (me) { var cs = document.createElement('script'); cs.defer = true; cs.src = me.src.replace(/carry\.js(\?.*)?$/, 'consent.js$1'); document.head.appendChild(cs); }
  }
  var SLUG = /^[a-z0-9-]{1,24}$/;
  // what gtag('event', …) does: the Google tag GTM loads (G-9Q71YC80WG) reads it from dataLayer
  function gtagEvent(kind, what) {
    try { window.dataLayer = window.dataLayer || []; (function () { window.dataLayer.push(arguments); })('event', 'numidea_' + kind.replace(/-/g, '_'), { numidea_what: what }); } catch (x) {}
  }
  window.numideaTrack = function (kind, what) {
    if (!SLUG.test(String(kind)) || !SLUG.test(String(what))) return;
    gtagEvent(kind, what);
    if (!LIVE) return;
    window.va('pageview', { route: '/go/' + kind + '/' + what, path: '/go/' + kind + '/' + what + location.pathname });
  };
  /* the five Monday numbers (plan step 15), also sent to the Worker's /api/ev (scripts/cloudflare/events.mjs) */
  var EV = /^(chat|quote|episode|card|order)$/, sent = {};
  window.numideaEvent = function (name, what) {
    var k = name + '/' + what;
    if (!EV.test(name) || !SLUG.test(what) || sent[k]) return;
    sent[k] = 1;
    window.numideaTrack(name, what);
    if (LIVE || /\.workers\.dev$/.test(location.hostname)) try { navigator.sendBeacon('/api/ev', JSON.stringify({ e: name, w: what, p: location.pathname.slice(0, 80), l: document.documentElement.lang })); } catch (x) {}
  };
  var went = 0;
  window.numideaGo = function (channel) {
    if (Date.now() - went < 1000) return;   // one count per gesture
    went = Date.now();
    if (!SLUG.test(String(channel))) return;
    gtagEvent('contact', channel);
    if (LIVE) window.va('pageview', { route: '/go/' + channel, path: '/go/' + channel + location.pathname });
  };
  /* game moments (hub/game.js, 2026-11-26) counted the same way: a virtual view of /go/game/<what>/<page>
     (district, district-m2 … district-m30, book, commission, rank-2 … rank-10, shop-…) */
  window.numideaGame = function (what) { window.numideaTrack('game', what); };
  var CHANNEL = [[/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, 'whatsapp'], [/^mailto:/i, 'email'], [/^tel:/i, 'phone']];
  /* What a click says, besides the channel: a slab of the home menu
     (.nl-item[data-id]: /go/menu/<id>) and a package's Aperçu button
     (a[data-apercu]: /go/offer/<package>). */
  function contact(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    if (a.classList.contains('nl-item') && a.getAttribute('data-id')) window.numideaTrack('menu', a.getAttribute('data-id'));
    if (a.hasAttribute('data-apercu')) window.numideaTrack('offer', a.getAttribute('data-apercu') || 'any');
    for (var i = 0; i < CHANNEL.length; i++) if (CHANNEL[i][0].test(a.href)) { window.numideaGo(CHANNEL[i][1]); return; }
  }
  /* the estimator (home and tarifs/): counted once a page, at the first
     control the visitor moves, /go/tarifs/estimator */
  var touched = false;
  function estimate(e) {
    if (touched || !e.target || !e.target.closest || !e.target.closest('#estimator')) return;
    touched = true;
    window.numideaTrack('tarifs', 'estimator');
  }
  document.addEventListener('input', estimate, true);
  document.addEventListener('change', estimate, true);
  document.addEventListener('click', contact, true);
  document.addEventListener('auxclick', contact, true);

  /* Prefetch on intent: after an eighth of a beat of mouse or pen rest, on the press, or on keyboard focus; never for a
     finger (its request was cancelled and doubled). The very URL the click will follow; at most eight a page, each
     once, none with save-data. */
  var conn = navigator.connection;
  if (conn && conn.saveData) return;
  var asked = {}, count = 0, wait = 0;
  function target(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    var u = carried(a);
    if (!u || u.origin !== location.origin || (u.protocol !== 'http:' && u.protocol !== 'https:')) return null;
    if (!PAGE.test(u.pathname) || (u.pathname === location.pathname && u.search === location.search)) return null;
    u.hash = '';
    return u.href;
  }
  function fetchPage(href) {
    if (!href || asked[href] || count >= 8) return;
    asked[href] = true; count++;
    var l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = href;
    document.head.appendChild(l);
  }
  var pressed = false;   // a focus that comes with a press is the press's, not the keyboard's
  var mouse = function (e) { return e.pointerType === 'mouse' || e.pointerType === 'pen'; };
  document.addEventListener('pointerover', function (e) {
    var href = mouse(e) && target(e);
    if (!href) return;
    clearTimeout(wait);
    wait = setTimeout(function () { fetchPage(href); }, M(1));   // an eighth of a beat
  }, { passive: true });
  document.addEventListener('pointerout', function () { clearTimeout(wait); }, { passive: true });
  document.addEventListener('pointerdown', function (e) {
    pressed = true;
    if (mouse(e)) { clearTimeout(wait); fetchPage(target(e)); }
  }, { passive: true });
  // a finger's tap focuses the link after it lifts, just before the click,
  // so the press is over at the click (or at a key), not at pointerup
  var up = function () { pressed = false; };
  document.addEventListener('click', up, true);
  document.addEventListener('keydown', up, true);
  document.addEventListener('pointercancel', up, { passive: true });
  document.addEventListener('focusin', function (e) { if (!pressed) fetchPage(target(e)); });
})();

/* The cast (owner, 2026-12-15): the dock itself (assets/cast/cast.js) is not loaded, the chat replaced it. What still
   shows comes from here once the page is idle: Kūro's marks (cast/marks.js), the arcade (arcade/arcade.js; not on the
   price guide or the counter), and where the game menu is, cast/npc.js and cast/rooms.js. Not on the home, the price
   guide, WorkspaceHQ, the legal page, /embed/, Kūro's episode or the story. */
(function () {
  var me = document.currentScript;
  if (!me || !me.src) return;
  var url = function (p) { return me.src.replace(/carry\.js(\?|$)/, p + '$1'); };
  var P = location.pathname, path = P.replace(/^\/(en|ar)(\/|$)/, '/');
  var bare = /^\/(index\.html)?$/.test(path) || /^\/tarifs(\/|$)/.test(path)
    || /^\/(workspacehq|legal|classique)\//.test(P) || /\/embed\//.test(P) || /\/hub\/(lanterne\/kuro|histoire)(\.html)?$/.test(P);
  var add = function (p) { var s = document.createElement('script'); s.src = url(p); s.async = true; document.head.appendChild(s); };
  var go = function () {
    if (bare || window.__numideaCast || !window.fetch || !window.IntersectionObserver || !document.body) return;
    window.__numideaCast = 1;   // the old dock's guard: a stray cast.js tag would not run a second set on top of these
    add('cast/marks.js');
    if (!/^\/(tarifs|comptoir)\//.test(path) && !window.NumideaArcade) add('arcade/arcade.js');
    if (document.querySelector('.nl-menu')) { add('cast/npc.js'); add('cast/rooms.js'); }
  };
  // the chat launcher (cast/chat.js, « Parler à Yasser ») comes in at load, before the idle wait: it must be there from
  // the first screen (owner survey, 2026-11-30); it is small and never runs before the first paint
  var chat = function () { if (!window.NumideaChat) add('cast/chat.js'); };
  var idle = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(go, { timeout: 4000 }); };
  if (document.readyState === 'complete') { chat(); idle(); } else window.addEventListener('load', function () { chat(); idle(); });
})();

/* The home's hero motion (assets/hero/hero.js, 2026-12-05): the hero paints whole from hero.css; its script comes
   right after this one, so the first paint never waits for it. (The dawn studio prologue, assets/dawn/, was removed
   from the site on 2026-12-08 at the owner's ask; git history keeps it.) */
(function () {
  var me = document.currentScript;
  if (!me || !me.src || !document.querySelector) return;
  var url = function (p) { return me.src.replace(/carry\.js(\?|$)/, p + '$1'); };
  if (document.querySelector('.nh') && !window.__numideaHero) {
    window.__numideaHero = 1;
    var h = document.createElement('script'); h.src = url('hero/hero.js'); h.async = true; document.head.appendChild(h);
  }
})();

/* Réalisations as a case stack (assets/work-stack.css + .js, owner 2026-12-07): until they come the dossiers are a
   plain list; they come when the section is within two screens, or at once when the address names a project (#w-…). */
(function () {
  var me = document.currentScript, ws = document.getElementById('ws');
  if (!me || !me.src || !ws || window.__numideaWs) return;
  window.__numideaWs = 1;
  var url = function (p) { return me.src.replace(/carry\.js(\?|$)/, p + '$1'); };
  var go = function () {
    if (go.done) return; go.done = 1;
    var run = function () { var s = document.createElement('script'); s.src = url('work-stack.js'); s.async = true; document.head.appendChild(s); };
    var css = function (f) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url(f); document.head.appendChild(l); return l; };
    var l = css('work-stack.css'); l.onload = l.onerror = run;   // the stack's script after its sheet
  };
  if (/^#w-/.test(location.hash) || !('IntersectionObserver' in window)) return go();
  var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: '200% 0px' });
  io.observe(ws);
})();

/* La lampe (assets/lamp.css + lamp.js, 2026-12-23): the night light on the price cards and the workshop band. On the
   price guide at once (the cards are the page's first screens); on the home when either is within two screens. */
(function () {
  var me = document.currentScript, set = document.querySelector('#pricing .tiers');
  if (!me || !me.src || !set || window.__numideaLamp) return;
  window.__numideaLamp = 1;
  var url = function (p) { return me.src.replace(/carry\.js(\?|$)/, p + '$1'); };
  var go = function () {
    if (go.done) return; go.done = 1;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url('lamp.css');
    l.onload = function () { var s = document.createElement('script'); s.src = url('lamp.js'); s.async = true; document.head.appendChild(s); };
    document.head.appendChild(l);
  };
  if (document.querySelector('main.tarifs') || /^#(pricing|atelier)$/.test(location.hash) || !('IntersectionObserver' in window)) return go();
  var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: '200% 0px' });
  io.observe(set);
  var band = document.getElementById('atelier'); if (band) io.observe(band);
})();

/* « Chercher » (2026-12-05, navbar round two, step 3): a [data-jump] button or Ctrl/⌘K opens the jump list, fetched
   on that first use (assets/nav/jump.js, its index and its look: nothing on a first load). For a player only (a game
   key on this device), the same file comes once the page is idle, to show the rank and the Encre (the game chip). */
(function () {
  var me = document.currentScript;
  if (!me || !me.src || !window.Promise || !document.addEventListener) return;
  var p = null;
  var load = function () {
    return p || (p = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = me.src.replace(/carry\.js(\?|$)/, 'nav/jump.js$1');
      s.onload = function () { window.numideaJump ? ok(window.numideaJump) : no(); }; s.onerror = function () { p = null; no(); };
      document.head.appendChild(s);
    }));
  };
  var open = function (from) { load().then(function (J) { return J.open(from); }).catch(function () {}); };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jump]'); if (b) { e.preventDefault(); open(b); } });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K') && !document.querySelector('dialog.jp[open]')) { e.preventDefault(); open(document.activeElement); }
  });
  /* the key's name as this keyboard writes it */
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) [].forEach.call(document.querySelectorAll('.jump-btn__k'), function (k) { k.textContent = '⌘ K'; });
  var played = false;
  try { for (var i = 0; i < localStorage.length; i++) if (/^numidea-(save|arcade|seals|lanterne-)/.test(localStorage.key(i))) { played = true; break; } } catch (x) {}
  if (!played || document.getElementById('game-data')) return;
  var chip = function () { load().then(function (J) { return J.chip(); }).catch(function () {}); };
  var idle = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(chip, { timeout: 5000 }); };
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle);
})();

/* HUD bar live layer (2026-12-18): bar/hud-fx.css+js at idle (bar.js too); on .navbar pages styles.css has the rules
   (home-first.css paints them) and only the script comes, before load */
(function (d, w, m) {
  if (!m || !d.querySelector('.navbar,.st-nav,.mast,.nlb-hud')) return;
  var u = function (x) { return m.src.replace(/carry\.js/, 'bar/hud-fx.' + x); }, js = function () {
    d.head.appendChild(d.createElement('script')).src = u('js');
  }, go = function () {
    if (w.nlbFxL) return; w.nlbFxL = 1;
    var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = u('css'); d.head.appendChild(l);
    js();
  };
  if (d.querySelector('.navbar')) { if (!w.nlbFxL) { w.nlbFxL = 1; js(); } return; }
  w.addEventListener('load', function () { (w.requestIdleCallback || setTimeout)(go, { timeout: 2e3 }); });
})(document, window, document.currentScript);

/* The passeport (2026-12-21, assets/passeport.js): the progress saved on the server behind a code. Loaded at idle on a
   page with a [data-passeport] panel, or on any page once this device keeps a code ('numidea-passeport'), so the save
   follows wherever the visitor plays. Same ?v= as this file. */
(function (d, w, m) {
  var has = false;
  try { has = !!w.localStorage.getItem('numidea-passeport'); } catch (x) {}
  // and on the Librairie's pages (2026-12-21): what a player finishes there joins La Carte's community counter
  if (!m || (!has && !d.querySelector('[data-passeport]') && !/\/hub\/lanterne\//.test(location.pathname))) return;
  var go = function () { if (w.nlPpL) return; w.nlPpL = 1; var s = d.createElement('script'); s.src = m.src.replace(/carry\.js/, 'passeport.js'); s.defer = true; d.head.appendChild(s); };
  if (d.readyState === 'complete') (w.requestIdleCallback || setTimeout)(go, { timeout: 2e3 });
  else w.addEventListener('load', function () { (w.requestIdleCallback || setTimeout)(go, { timeout: 2e3 }); });
})(document, window, document.currentScript);

/* A Tab that lands on screen (2026-12-22): the pages scroll smoothly, so the Tab after a stop far down (an atlas's last
   quarter, the bible's back link) lands on a control the running scroll then carries off the top; on screen in the next
   frame, it holds the page where it is. */
(function (d, tab) {
  d.addEventListener('keydown', function (e) { tab = e.key === 'Tab'; }, true);
  d.addEventListener('focusin', function (e) {
    var n = e.target; if (!tab || !n.getBoundingClientRect) return; tab = 0;
    requestAnimationFrame(function () { var r = n.getBoundingClientRect(); if (d.activeElement === n && r.height && r.top >= 0 && r.bottom <= innerHeight) scrollTo({ top: scrollY, behavior: 'instant' }); });
  }, true);
})(document, 0);
