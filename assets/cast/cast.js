/* ============================================================
   Numedia Labs — the dock cast: Yasser and Kūro live in the corner of every page.
   vanilla, no deps. Loaded by assets/carry.js once the page is idle (so no page pays for it before it paints);
   it fetches its own sheet (cast.css) and lines (lines.json) from this folder.
   NOT LOADED since 2026-12-15 (owner: "trim the hidden dock on the Studio and Librairie too"): the site chat runs on
   every page carry.js serves, and there the dock was display:none (cast.css html:has(.nc), 2026-12-07). carry.js now
   brings marks.js, the arcade, npc.js and rooms.js itself; this file stays in the repo for the day the dock comes back.

   What they do:
   · idle life: Yasser breathes, blinks (now and then twice), follows the pointer with his eyes, sips, yawns after
     a long quiet, goes heavy-lidded late at night. Kūro blinks on his own clock, flicks an ear, looks around.
   · reactions: the page talks to them. A WhatsApp link, a price link or the preview button under the pointer or the
     focus, the bottom of a long page, a copy, a tab coming back, Encre earned in the game (numidea:gain): each plays
     a face, a Kūro reaction and one written line (lines.json), once per page and never more than one bubble every
     22 s, five a page. "Fewer bubbles" turns the unasked ones off on this device.
   · talk: the card opens a dialogue box. Chips are written answers and cost nothing. A typed question goes to
     /api/yasser (the server holds the key; the reply is one short line plus a face, a gesture and Kūro's reaction,
     each from a fixed list). If the route is off or busy, a written line answers instead.
   · Kūro never speaks. He reacts. Pet him (his own button) and he answers; pet him five times fast and he hisses.

   Where they stay out of the way: the home's first screen (owner, 2026-11-28: the first page is realistic and
   professional; the dock comes in only once the visitor has scrolled a screen down), the game menu on the Studio (the big Yasser is there), the bible's talk section (same voice,
   same route) and Kūro's play mode on the Librairie; above the Studio's bottom bar, the play pad and the rank chip.
   Not on the WorkspaceHQ product page, the legal page, the legacy theme (classique/), Kūro's episode or the story page (both are their own story: the cast would sit on top of itself). Reduced motion: no
   breathing, no typing effect, no slides; the faces still change, at once.
   ============================================================ */
(function () {
  var d = document, W = window, html = d.documentElement, P = location.pathname;
  if (W.__numideaCast) return; W.__numideaCast = 1;
  // nor on the legacy theme (classique/, frozen as the former site, « sobre et professionnel »)
  if (/^\/(workspacehq|legal|classique)\//.test(P) || /\/embed\//.test(P) || /\/hub\/(lanterne\/kuro|histoire)(\.html)?$/.test(P)) return;
  if (!W.fetch || !W.IntersectionObserver || !d.body) return;

  var me = d.currentScript || d.querySelector('script[src*="cast/cast.js"]');
  var src = me ? me.src : '/assets/cast/cast.js';
  var BASE = src.replace(/cast\.js(\?.*)?$/, ''), Q = (src.split('?')[1] ? '?' + src.split('?')[1] : '');
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BEAT = 2000 / 3, M = function (n) { return Math.round(n * BEAT / 8); };   // n eighths of a beat
  var now = function () { return Date.now(); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var any = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; };

  // the frames, in the order scripts/cast-art.py cut them
  var Y = ['base', 'blink', 'talk-a', 'talk-b', 'glance', 'glance-r', 'smirk', 'laugh', 'yawn', 'half', 'up', 'sip', 'glasses'];
  var KF = ['base', 'blink', 'ear', 'left', 'right', 'wide', 'yawn'];
  var KR = ['judge', 'loaf', 'smug', 'stamp', 'peek', 'shook', 'hiss', 'love', 'leave', 'mug'];
  // the body: Yasser's full-body poses, Kūro seated (only the tail changes) and his walk, in the order
  // scripts/cast-body.py cut them from the original pose sheets (2026-11-29 survey)
  var YB = ['point', 'triumph', 'shrug', 'facepalm', 'asleep', 'think', 'cross'];
  var KT = ['up', 'curl', 'puffed', 'flick', 'wrapped'];
  // the talk route's words -> a face; its gestures that change the face
  var EMO = { neutral: 'base', joy: 'laugh', smug: 'smirk', thinking: 'glasses', focus: 'up', surprised: 'up', annoyed: 'glance', angry: 'glance-r', tired: 'half', sleepy: 'yawn', embarrassed: 'glasses', decisive: 'smirk' };
  var ACT = { coffee: 'sip', nap: 'yawn', celebrate: 'laugh', inspect: 'glasses', shrug: 'glance' };

  /* ---------- limited animation (owner survey 2026-12-04: anime timing, a variable 5 to 14 fps) ----------
     Every state holds its drawings for a fixed number of 24 fps film frames, like anime on twos and threes:
     idle 5 fps (on fives), listen 6, think 5, talk 8 (on threes), react 12 (on twos), a big hit 14. */
  var FPS = { idle: 5, listen: 6, think: 5, talk: 8, react: 12, hit: 14 };
  var TICK = function (st) { return Math.round(1000 / FPS[st]); };
  /* the mouth follows the words, three drawings only (closed = base, half = talk-a, open = talk-b): each talk tick looks
     at the letters typed during it. A vowel opens, a consonant half-opens, a space closes, a full stop closes and holds
     one more tick. Two opens in a row become open, half, and a third half in a row closes, so the mouth never freezes. Works for FR/EN and for
     Arabic (long vowels ا و ي ى and the alif forms open). */
  var VOW = /[aeiouyàâäéèêëîïôöùûüœæاآأإويى]/i, VOWG = /[aeiouyàâäéèêëîïôöùûüœæاآأإويى]/gi, LET = /[a-zÀ-ɏ؀-ۿ]/i, STOP = /[.!?…؟]/;
  function mouthTrack(text, msPerChar) {
    var ch = Array.from ? Array.from(String(text || '')) : String(text || '').split(''), out = [], t = TICK('talk'), i = 0, prev = 'base';
    var per = Math.max(1, Math.round(t / Math.max(1, msPerChar)));   // letters typed in one tick
    while (i < ch.length) {
      var w = ch.slice(i, i + per).join(''), f, v;
      i += per;
      if (STOP.test(w)) { out.push('base', 'base'); prev = 'base'; continue; }
      // how much the mouth opens = how many vowels this tick says: two or more open, one half-opens, none closes
      // (one letter a tick: a vowel opens, a consonant half-opens). A tick that ends a word with no vowel closes.
      v = (w.match(VOWG) || []).length;
      f = per === 1 ? (v ? 'talk-b' : LET.test(w) ? 'talk-a' : 'base') : v >= 2 ? 'talk-b' : v === 1 ? 'talk-a' : 'base';
      if (f === 'talk-b' && prev === 'talk-b') f = 'talk-a';
      // a third tick on the same half-open drawing reads as a frozen mouth: close it for that tick
      else if (f === 'talk-a' && prev === 'talk-a' && out[out.length - 2] === 'talk-a') f = 'base';
      out.push(f); prev = f;
    }
    out.push('base');
    return out;
  }
  W.__castMouth = mouthTrack;   // read by scripts/cast-anim-test.mjs

  // this device's memory: muted bubbles, visits; this visit's: minimized, the talk so far
  var store = function (k, v, sess) { try { var s = sess ? W.sessionStorage : W.localStorage; if (v === undefined) return JSON.parse(s.getItem(k) || 'null'); s.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  var mem = store('numidea-cast') || { m: 0, v: 0, t: 0 };
  var firstToday = now() - (mem.t || 0) > 6 * 3600 * 1000;
  if (firstToday) { mem.v = (mem.v || 0) + 1; mem.t = now(); store('numidea-cast', mem); }
  var talk = store('numidea-cast-talk', undefined, true) || [];   // [{role, content}], the last 12 turns

  // which page this is, for the first line and for the talk route's context
  var page = (function () {
    var p = P.replace(/^\/(en|ar)\//, '/');
    if (d.querySelector('meta[name="robots"][content*="noindex"]') && !/^\/(hub|comptoir)\//.test(p)) return 'lost';
    if (p === '/' || p === '/index.html') return 'home';
    if (/^\/tarifs\//.test(p)) return 'tarifs';
    if (/^\/hub\/lanterne\//.test(p)) return 'lanterne';
    if (/^\/hub\/bible\//.test(p)) return 'bible';
    if (/^\/hub\//.test(p)) return 'studio';
    if (/^\/scene\//.test(p)) return 'work';
    if (/^\/comptoir\//.test(p)) return 'comptoir';
    return 'other';
  })();

  var L = null, el = {}, ready = false;

  /* ---------- load the sheet and the lines, then build ---------- */
  var css = d.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'cast.css' + Q;
  var cssOk = new Promise(function (r) { css.onload = r; css.onerror = r; });
  d.head.appendChild(css);
  // the game menu's big Yasser talks too (npc.js) and its « En scène » card plays the rooms (rooms.js): where the menu is (the Studio)
  // Kūro's marks and the glance (marks.js, the Zelda-feel plan Z2): on every page the dock runs on
  var mk2 = d.createElement('script'); mk2.src = BASE + 'marks.js' + Q; mk2.async = true; d.head.appendChild(mk2);
  // the arcade (assets/arcade/arcade.js, 2026-11-29): the games' doors in the pages and the laser pen by Kūro; never on the price list or the counter
  if (page !== 'tarifs' && page !== 'comptoir' && !W.NumideaArcade) { var arc = d.createElement('script'); arc.src = BASE + '../arcade/arcade.js' + Q; arc.async = true; d.head.appendChild(arc); }
  if (d.querySelector('.nl-menu')) { var npc = d.createElement('script'); npc.src = BASE + 'npc.js' + Q; npc.async = true; d.head.appendChild(npc);
    var rooms = d.createElement('script'); rooms.src = BASE + 'rooms.js' + Q; rooms.async = true; d.head.appendChild(rooms); }
  Promise.all([fetch(BASE + 'lines.json' + Q).then(function (r) { return r.json(); }), cssOk])
    .then(function (a) { L = a[0]; W.__castKr = function () { return ui('kr'); }; W.__castLine = function (k) { var x = t(k); return x ? any(x) : null; }; build(); })
    .catch(function () {});

  var t = function (k) { var l = L[lang()] || L.fr; return l[k]; };
  var ui = function (k) { return (L[lang()] || L.fr).ui[k]; };
  var mk = function (tag, cls, parent) { var n = d.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; };

  function build() {
    var root = el.root = mk('aside', 'cast-dock is-away');
    root.setAttribute('aria-label', 'Yasser · Kūro');
    root.setAttribute('data-nosnippet', '');
    root.setAttribute('dir', html.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr');

    // the talk panel
    var pan = el.panel = mk('div', 'cast-panel', root);
    pan.id = 'cast-panel'; pan.hidden = true; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-labelledby', 'cast-h');
    var head = mk('div', 'cast-head', pan);
    var h = mk('b', '', head); h.id = 'cast-h'; h.appendChild(d.createTextNode('Yasser ')); mk('span', '', h).textContent = '· 夜';
    el.mute = mk('button', 'cast-hb', head); el.mute.type = 'button';
    el.close = mk('button', 'cast-hb', head); el.close.type = 'button'; mk('i', 'ic-x', el.close);
    el.log = mk('div', 'cast-log', pan); el.log.setAttribute('aria-live', 'polite');
    el.chips = mk('div', 'cast-chips', pan);
    var form = el.form = mk('form', 'cast-form', pan);
    el.input = mk('input', 'cast-in', form); el.input.type = 'text'; el.input.maxLength = 280; el.input.autocomplete = 'off'; el.input.name = 'q';
    el.send = mk('button', 'cast-send', form); el.send.type = 'submit';
    el.note = mk('p', 'cast-note', pan);

    // the bubble
    var say = el.say = mk('div', 'cast-say', root);
    say.hidden = true; say.setAttribute('role', 'status');
    el.sayName = mk('span', 'cast-say-n', say); el.sayName.textContent = 'Yasser';
    el.sayT = mk('p', 'cast-say-t', say);
    el.sayX = mk('button', 'cast-x', say); el.sayX.type = 'button'; mk('i', 'ic-x', el.sayX);

    // the figure
    var stage = el.stage = mk('div', 'cast-stage', root);
    var btn = el.btn = mk('button', 'cast-btn', stage); btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'cast-panel');
    var card = mk('span', 'cast-card', btn); el.y = mk('span', 'cast-y', card);
    el.pose = mk('span', 'cast-pose', stage); el.pose.setAttribute('aria-hidden', 'true');
    mk('span', 'cast-tag', stage).textContent = 'Yasser';
    el.kr = mk('span', 'cast-kr', stage); el.kr.setAttribute('aria-hidden', 'true');
    el.kb = mk('button', 'cast-kb', stage); el.kb.type = 'button';
    el.k = mk('span', 'cast-k', el.kb);
    el.kw = mk('span', 'cast-kw', stage); el.kw.setAttribute('aria-hidden', 'true'); el.kw.hidden = true;
    el.min = mk('button', 'cast-min', stage); el.min.type = 'button'; mk('i', 'ic-min', el.min);

    labels();
    if (!RM) root.classList.add('cast-breathe');
    if (store('numidea-cast-min', undefined, true)) root.classList.add('is-min');
    // phones and tablets (< 960): the dock sits in the page flow at the very end of the page (cast.css), so it never
    // covers a price, a caption or the bottom bar, and arriving after load moves nothing above it (2026-11-29 review)
    d.body.appendChild(root);
    ready = true;
    // the arcade's laser pen joins the stage now, not on a later poll (arcade.js pen())
    try { d.dispatchEvent(new CustomEvent('numidea:cast-ready')); } catch (e) {}
    face('base');
    wire();
    life();
    watchStages();
    lift(); setInterval(lift, 1500); W.addEventListener('scroll', lift, { passive: true });
    // the Studio's own bar (.st-dock) comes in when its observer says so, after a scroll: follow it at once; a cookie
    // card or a consent bar that shows or hides itself moves Yasser in the same frame too (PR #52)
    if (W.MutationObserver) [].forEach.call(d.querySelectorAll('.st-dock,.cookie-card,.consent'), function (b) { new MutationObserver(lift).observe(b, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] }); });
    // in after a short wait, or as soon as the visitor moves; reduced motion: in place at once, and he only speaks
    // when spoken to (opening() returns under reduced motion)
    var go = function () {
      if (el.shown) return; el.shown = 1; show(); if (!RM) setTimeout(opening, M(10));
      // a first visit (of the day): Kūro trots in from the edge of the screen and sits down
      if (!RM && firstToday && !el.kb.hidden && !el.root.classList.contains('is-min')) walk('in');
      if (!RM && page === 'lost') setTimeout(function () { pose('facepalm', M(30)); tailFor('puffed', M(30)); }, M(6));
      if (!RM && page === 'tarifs') setTimeout(function () { if (!el.root.classList.contains('is-away')) pose('cross', M(30)); }, 6000);
    };
    setTimeout(go, RM ? 0 : 3500);   // reduced motion: in place at once, nothing comes in later (keys.mjs rm, 2026-11-28)
    W.addEventListener('scroll', function once() { W.removeEventListener('scroll', once); setTimeout(go, 600); }, { passive: true });
  }

  function labels() {
    el.btn.setAttribute('aria-label', ui('talk'));
    el.kb.setAttribute('aria-label', ui('kuro'));
    el.min.setAttribute('aria-label', ui('later')); el.min.title = ui('later');
    el.close.setAttribute('aria-label', ui('close'));
    el.sayX.setAttribute('aria-label', ui('close'));
    el.mute.textContent = mem.m ? '🔕' : '💬';
    el.mute.setAttribute('aria-label', mem.m ? ui('unmute') : ui('mute')); el.mute.title = el.mute.getAttribute('aria-label');
    el.mute.setAttribute('aria-pressed', mem.m ? 'true' : 'false');
    el.input.placeholder = ui('ask'); el.input.setAttribute('aria-label', ui('ask'));
    el.send.textContent = ui('send');
    el.note.textContent = ui('note');
    el.root.setAttribute('dir', html.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr');
  }

  /* ---------- faces ---------- */
  var cur = 'base', mood = 'base', holdTo = 0, talking = false, replyFace = 'base';
  function face(n) { var i = Y.indexOf(n); if (i < 0) i = 0; cur = Y[i]; el.y.style.backgroundPosition = (-i * 84) + 'px 0'; }
  function hold(n, ms) { holdTo = now() + ms; face(n); setTimeout(function () { if (now() >= holdTo && !talking) face(mood); }, ms + 20); }
  function setMood(n) { mood = n; if (!talking && now() >= holdTo) face(n); }
  var kcur = 'base', kTo = 0;
  // Kūro is now the seated cat of the pose sheet: his face no longer changes, his tail does (KT). The old face calls
  // stay as no-ops, so nothing is written for them (keys.mjs rm: no write the visitor did not cause)
  function kface(n) { kcur = n; }
  function khold(n, ms) { kTo = now() + ms; }
  var tailNow = 'up', tailRest = 'up', tailT = 0;
  function tail(n) { if (n === tailNow) return; var i = KT.indexOf(n); if (i < 0) return; tailNow = n; el.k.style.setProperty('--ti', i); }
  function tailFor(n, ms) { clearTimeout(tailT); tail(n); tailT = setTimeout(function () { tail(tailRest); }, ms); }
  function rest(n) { tailRest = n; if (!tailT || tailNow === n) tail(n); else { clearTimeout(tailT); tailT = 0; tail(n); } }

  /* ---------- the body ---------- */
  // a full-body pose stands where the card was, then the card comes back; ms 0 holds it until unpose()
  var poseNow = '', poseT = 0, bodyReady = false, bodyWait = null;
  /* the body sheet loads on the first pose (or when the visitor reaches for the dock), not with every page: the head
     (yasser.webp) is the one drawing painted at load. The pose waits for the sheet, 1.5 s at most */
  function warmBody(then) {
    if (bodyReady) { if (then) then(); return; }
    if (then) bodyWait = then;
    if (el.root.classList.contains('has-body')) return;
    el.root.classList.add('has-body');
    var im = new Image(), done = function () { if (bodyReady) return; bodyReady = true; var f = bodyWait; bodyWait = null; if (f) f(); };
    im.onload = im.onerror = done; setTimeout(done, 1500);
    im.src = BASE + 'yasser-body.webp';
  }
  function pose(n, ms) {
    if (!bodyReady) { warmBody(function () { pose(n, ms); }); return; }
    var i = YB.indexOf(n); if (i < 0 || !el.pose || el.root.classList.contains('is-min')) return;
    clearTimeout(poseT);
    if (poseNow !== n) { el.pose.style.setProperty('--pi', i); el.pose.classList.toggle('is-flip', n === 'point' && el.root.getAttribute('dir') !== 'rtl'); }
    poseNow = n;
    if (!el.root.classList.contains('is-pose')) el.root.classList.add('is-pose');
    if (!RM) { el.pose.classList.remove('is-snap'); void el.pose.offsetWidth; el.pose.classList.add('is-snap'); }
    if (ms) poseT = setTimeout(unpose, ms);
  }
  function unpose(only) { if (only && poseNow !== only) return; clearTimeout(poseT); poseNow = ''; if (el.root.classList.contains('is-pose')) el.root.classList.remove('is-pose'); }
  // Kūro walks: in from the edge of the screen to his seat, or out from his seat to the edge (a 5-frame side walk)
  var walkT = 0, walkF = 0;
  function walk(dir, then) {
    if (RM || el.kb.hidden) { if (then) then(); return; }
    clearInterval(walkT);
    var rtl = el.root.getAttribute('dir') === 'rtl', E = (rtl ? -1 : 1) * (Math.min(innerWidth, 900) * .2 + 90);
    var from = dir === 'in' ? E : 0, to = dir === 'in' ? 0 : E, left = (to - from) < 0;
    var kw = el.kw, f = 0, T = 1300;
    // the walk never leaves the screen: a box past the edge widens a phone's layout viewport (and aborts a view transition)
    kw.style.transition = 'none'; kw.style.transform = 'none'; kw.hidden = false;
    var r = kw.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    E = (E < 0 ? -1 : 1) * Math.max(0, Math.min(Math.abs(E), E < 0 ? r.left - 4 : vw - r.right - 4));
    from = dir === 'in' ? E : 0; to = dir === 'in' ? 0 : E;
    el.kb.classList.add('is-out');
    kw.classList.toggle('is-flip', left);
    kw.style.transition = 'none'; kw.style.transform = 'translateX(' + from + 'px)'; kw.hidden = false;
    void kw.offsetWidth;
    kw.style.transition = 'transform ' + T + 'ms linear'; kw.style.transform = 'translateX(' + to + 'px)';
    walkT = setInterval(function () { f = (f + 1) % 5; kw.style.setProperty('--wi', f); }, M(1.3));
    clearTimeout(walkF);
    walkF = setTimeout(function () {
      clearInterval(walkT); kw.hidden = true;
      if (dir === 'in') { el.kb.classList.remove('is-out'); tailFor('up', M(8)); }
      if (then) then();
    }, T + 20);
  }
  var krT = 0;
  function kreact(n) {
    var i = KR.indexOf(n); if (i < 0) return;
    clearTimeout(krT);
    if (n === 'leave' && !RM) { walk('out', function () { krT = setTimeout(function () { walk('in'); }, 6000); }); return; }
    el.kr.className = 'cast-kr'; el.kr.style.backgroundPosition = (-i * 60) + 'px 0';
    el.kb.classList.add('is-out');
    void el.kr.offsetWidth;
    el.kr.classList.add('is-on');
    if (n === 'leave') {
      krT = setTimeout(function () { el.kr.classList.add('is-leave'); krT = setTimeout(back, 6000); }, M(16));
    } else krT = setTimeout(back, M(28));
    function back() { el.kr.className = 'cast-kr'; el.kb.classList.remove('is-out'); khold('wide', M(4)); }
  }

  /* ---------- idle life ---------- */
  var lastAct = now(), slept = false, idleSaid = false;
  function life() {
    /* reduced motion (2026-11-28, keys.mjs « script still moving things »): the faces hold still, no blink, no glance, no
       idle line; the characters answer a tap only */
    if (RM) { if ((function () { var h = new Date().getHours(); return h >= 23 || h < 5; })()) setMood('half'); return; }
    /* the blinks, the ear and the glances live for 30 s after the visitor's last move, then stop until the next one
       (wake() starts them again): no motion runs for as long as the page is open (2026-11-29 review, « no infinite loops ») */
    var LIVE = 30000, bOff = false;
    var blink;
    (blink = function () {
      if (now() - lastAct > LIVE) { bOff = true; return; }
      setTimeout(function () {
        if (!talking && now() >= holdTo && cur === mood && mood !== 'yawn') {
          face('blink'); setTimeout(function () { if (cur === 'blink') face(mood); }, M(1.3));
          if (Math.random() < .22) setTimeout(function () { if (cur === mood) { face('blink'); setTimeout(function () { if (cur === 'blink') face(mood); }, M(1.3)); } }, M(3));
        }
        blink();
      }, rnd(2600, 6200));
    })();
    var night = (function () { var h = new Date().getHours(); return h >= 23 || h < 5; })();
    if (night) setMood('half');
    setInterval(function () {
      var q = now() - lastAct;
      if (q > 28000 && !idleSaid && !talking) { idleSaid = true; speak('idle'); }
      if (q > 28000 && tailRest !== 'wrapped') rest('wrapped');
      if (q > 90000 && !talking && poseNow !== 'asleep') pose('asleep', 0);
      if (q > 60000 && !slept && !talking) { slept = true; hold('yawn', M(10)); setTimeout(function () { setMood('half'); }, M(10)); }
      else if (q > 12000 && q < 60000 && !talking && cur === mood && Math.random() < .25) hold('sip', M(10));
    }, 4000);
    var wake = function () {
      // breathing runs six slow breaths (no endless loops on the site); any activity starts six more
      if (!RM && el.root && now() - lastAct > 8000) { el.root.classList.remove('cast-breathe'); void el.root.offsetWidth; el.root.classList.add('cast-breathe'); }
      lastAct = now();
      if (bOff) { bOff = false; blink(); }
      if (slept) { slept = false; setMood(night ? 'half' : 'base'); hold('up', M(5)); khold('wide', M(4)); }
      if (poseNow === 'asleep') unpose('asleep');
      if (tailRest !== 'up') rest('up');
    };
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { W.addEventListener(e, wake, { passive: true }); });
    // the glance (marks.js): eyes toward a box on screen, held a moment; false when he can't look now
    W.__castLook = function (r) {
      if (!el.shown || talking || slept || now() < holdTo || el.root.classList.contains('is-away') || el.root.classList.contains('is-min')) return false;
      var y = el.y.getBoundingClientRect(), dx = r.left + r.width / 2 - (y.left + y.width / 2), dy = r.top + r.height / 2 - (y.top + y.height / 3);
      var s = dy < -Math.abs(dx) * 1.6 ? 'up' : dx > 0 ? 'glance' : 'glance-r';
      hold(s, M(14));
      if (now() >= kTo && !el.kb.hidden) khold(s === 'glance' ? 'right' : s === 'glance-r' ? 'left' : 'wide', M(14));
      return true;
    };
    // eyes follow the pointer: right of him, above him, left of him
    var lastLook = 0, side = '';
    W.addEventListener('pointermove', function (e) {
      lastAct = now(); if (slept) wake();
      if (e.pointerType !== 'mouse' || talking || now() < holdTo || now() - lastLook < 120) return;
      lastLook = now();
      var r = el.y.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 3;
      var dx = e.clientX - cx, dy = e.clientY - cy, s;
      if (Math.abs(dx) < 70 && Math.abs(dy) < 70) s = '';
      else if (dy < -Math.abs(dx) * 1.6) s = 'up';
      else s = dx > 0 ? 'glance' : 'glance-r';
      if (s === side) return; side = s;
      face(s || mood);
      if (now() >= kTo) kface(s === 'glance' ? 'right' : s === 'glance-r' ? 'left' : 'base');
      clearTimeout(el.lookT); el.lookT = setTimeout(function () { side = ''; if (!talking && now() >= holdTo) face(mood); if (now() >= kTo) kface('base'); }, 2400);
    }, { passive: true });
  }

  /* ---------- the bubble ---------- */
  var said = 0, lastSay = 0, sayT = 0, typeT = 0, onceKeys = {};
  // the Lanterne's night stall is a game with its own Yasser: while it plays, the dock keeps quiet and steps out (2026-11-29 review)
  function inGame() { var g = d.querySelector('[data-enq]'); var sc = g && !g.hidden && g.getAttribute('data-screen'); return !!(sc && sc !== 'door'); }
  // under 960 the dock is in the page flow: no line opens there unasked (a line would push the page), only on a tap
  function canAsk() { return ready && el.shown && !mem.m && !inGame() && innerWidth >= 960 && !isOpen() && !el.root.classList.contains('is-away') && !el.root.classList.contains('is-min') && said < 5 && now() - lastSay > 22000; }
  function speak(key, force) {
    if (!L) return;
    if (!force && !canAsk()) return;
    var pool = t(key); if (!pool || !pool.length) return;
    var l = any(pool); said++; lastSay = now();
    perform(l[0], l[1], l[2], el.sayT, function () {
      el.say.hidden = false; el.say.classList.remove('is-in'); void el.say.offsetWidth; el.say.classList.add('is-in');
    });
    clearTimeout(sayT); sayT = setTimeout(hideSay, Math.max(4200, l[0].length * 70));
  }
  function once(key) { if (RM || onceKeys[key]) return; if (!canAsk()) return; onceKeys[key] = 1; speak(key); }
  function hideSay() { if (el.say && !el.say.hidden) el.say.hidden = true; }
  // the mouth track at talk fps; stopMouth() leaves the face to whoever holds it next
  var mouthT = 0;
  function playMouth(track) {
    clearInterval(mouthT); var k = 0;
    if (RM || !track.length) return;
    face(track[0]);
    mouthT = setInterval(function () { k += 1; if (k >= track.length) return stopMouth(); face(track[k]); }, TICK('talk'));
  }
  function stopMouth() { clearInterval(mouthT); mouthT = 0; }
  // an expression change from the chat cuts through one blink drawing at react fps (12 fps = 2 film frames), the
  // anime cheat that hides the jump between two drawings (named cutTo: wire() has its own local `react` for page hovers)
  function cutTo(n, ms) {
    if (RM || n === cur || n === 'blink') return hold(n, ms);
    holdTo = now() + ms; face('blink');
    setTimeout(function () { hold(n, ms); }, TICK('react'));
  }
  // types a line into `into`, the mouth flapping, then holds the face; Kūro reacts at the start
  function perform(text, fc, kr, into, before) {
    clearInterval(typeT); before && before();
    if (kr && kr !== 'none') setTimeout(function () { kreact(kr); }, M(2));
    if (RM) { into.textContent = text; hold(fc || 'base', M(20)); return; }
    // the whole line is laid out from the start (the untyped rest kept invisible), so the box never grows while typing
    talking = true; into.textContent = '';
    var shown = d.createTextNode(''), rest = d.createElement('span'); rest.className = 'cast-ghost'; rest.textContent = text;
    into.appendChild(shown); into.appendChild(rest);
    var chars = Array.from ? Array.from(text) : text.split(''), i = 0, step = lang() === 'ar' ? 34 : 26;
    playMouth(mouthTrack(text, step));
    typeT = setInterval(function () {
      i += 1; shown.nodeValue = chars.slice(0, i).join(''); rest.textContent = chars.slice(i).join('');
      if (i >= chars.length) { clearInterval(typeT); stopMouth(); talking = false; hold(fc || 'base', M(22)); }
    }, step);
  }

  /* ---------- the panel ---------- */
  function isOpen() { return el.panel && !el.panel.hidden; }
  function open() {
    hideSay(); el.panel.hidden = false; el.panel.classList.remove('is-in'); void el.panel.offsetWidth; el.panel.classList.add('is-in');
    el.root.classList.add('is-open'); el.btn.setAttribute('aria-expanded', 'true');
    if (!el.log.childNodes.length) {
      talk.forEach(function (m) { line(m.role === 'user' ? 'u' : 'y', m.content); });
      if (!talk.length) { var l = any(t(mem.v > 1 ? 'back' : 'hello')); var n = line('y', ''); perform(l[0], l[1], l[2], n); }
    }
    chips();
    if (W.matchMedia && W.matchMedia('(hover:hover)').matches) el.input.focus();
    else el.close.focus();
    hold('up', M(6));
  }
  function close(back) { el.panel.hidden = true; el.root.classList.remove('is-open'); el.btn.setAttribute('aria-expanded', 'false'); if (back) el.btn.focus(); }
  function line(who, text) { var p = mk('p', 'cast-m ' + who, el.log); p.textContent = text; el.log.scrollTop = el.log.scrollHeight; return p; }
  function remember(role, content) { talk.push({ role: role, content: content }); talk = talk.slice(-12); store('numidea-cast-talk', talk, true); }
  function chips() {
    el.chips.textContent = '';
    var pool = t('chips').slice(), picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    picks.forEach(function (c) {
      var b = mk('button', 'cast-chip', el.chips); b.type = 'button'; b.textContent = c[0];
      b.addEventListener('click', function () {
        if (busy) return;
        line('u', c[0]); remember('user', c[0]);
        var n = line('y', ''); perform(c[1], c[2], c[3], n); remember('assistant', c[1]);
        if (c[3] && c[3] !== 'none') line('k', ui('kuro') + ' ' + (ui('kr')[c[3]] || ''));
        chips();
      });
    });
  }
  var busy = false;
  function ask(q) {
    busy = true; el.form.setAttribute('aria-busy', 'true');
    line('u', q); remember('user', q);
    setMood('glasses'); face('glasses'); pose('think', 0);
    var dots = line('y', ui('think'));
    fetch('/api/yasser', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ history: talk.slice(-12), page: page, lang: lang() }) })
      .then(function (r) {
        if (r.status === 429) { var s = any(t('slow')); return { line: s[0], emotion: '', face: s[1], kuro: s[2], local: 1 }; }
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .catch(function () { var o = any(t('offline')); return { line: o[0], face: o[1], kuro: o[2], local: 1 }; })
      .then(function (res) {
        busy = false; el.form.removeAttribute('aria-busy'); setMood('base');
        if (res.local) pose('shrug', M(30)); else unpose('think');
        var text = String(res.line || '…').slice(0, 220);
        var fc = res.face || ACT[res.act] || EMO[res.emotion] || 'base';
        perform(text, fc, res.kuro, dots);
        if (!res.local) remember('assistant', text);
        else talk.pop(), store('numidea-cast-talk', talk, true);
        if (res.kuro && res.kuro !== 'none') line('k', ui('kuro') + ' ' + (ui('kr')[res.kuro] || ''));
      });
  }

  /* ---------- wiring ---------- */
  var pets = [];
  function wire() {
    // the chat on every page (chat.js) owns the conversation: the dock's card opens it; the dock's own panel stays only
    // as the fallback for a page where chat.js did not load
    ['pointerenter', 'focus', 'touchstart'].forEach(function (ev) { el.btn.addEventListener(ev, function () { warmBody(); }, { once: true, passive: true }); });
    el.btn.addEventListener('click', function () { lastAct = now(); hideSay(); if (W.NumideaChat) return W.NumideaChat.toggle(); isOpen() ? close(false) : open(); });
    // what the chat says, the dock plays: thinking, then the reply's face, gesture and Kūro's reaction; a failure shrugs
    W.addEventListener('numidea:chat', function (e) {
      var x = e.detail || {};
      lastAct = now();
      // listen: the visitor is typing. He looks at the box and nods along, two drawings stepped at listen fps (CSS)
      if (x.state === 'listen') { if (!talking) { el.root.classList.add('is-listen'); hold('glance', M(16)); } return; }
      if (x.state === 'idle') { el.root.classList.remove('is-listen'); return; }
      // talk: the reply is on screen; the mouth runs over the line in the time the chat gives it (400 ms + 45 ms a letter)
      if (x.state === 'talk') {
        var n = Array.from ? Array.from(x.text || '').length : String(x.text || '').length;
        talking = true; el.root.classList.remove('is-listen');
        playMouth(mouthTrack(x.text, Math.max(20, (Math.min(9000, 400 + 45 * n) - 400) / Math.max(1, n))));
        return;
      }
      if (x.state === 'done') { stopMouth(); talking = false; face(replyFace); holdTo = now() + M(16); return; }
      if (x.state !== 'think' && x.state !== 'fail' && x.state !== 'reply') return;
      el.root.classList.remove('is-listen');
      hideSay();
      if (x.state === 'think') { setMood('glasses'); face('glasses'); pose('think', 0); return; }
      setMood('base');
      if (x.state === 'fail') { pose('shrug', M(30)); return; }
      unpose('think');
      replyFace = ACT[x.act] || EMO[x.emotion] || 'base';
      cutTo(replyFace, M(22));
      if (x.kuro && x.kuro !== 'none' && KR.indexOf(x.kuro) >= 0) setTimeout(function () { kreact(x.kuro); }, M(2));
    });
    el.close.addEventListener('click', function () { close(true); });
    el.sayX.addEventListener('click', function () { clearTimeout(sayT); hideSay(); });
    el.min.addEventListener('click', function () {
      var m = !el.root.classList.contains('is-min');
      if (m) unpose();
      el.root.classList.toggle('is-min', m); store('numidea-cast-min', m ? 1 : 0, true); if (m) { close(false); hideSay(); }
      // closing the dock: Kūro walks away, then trots back to peek from the corner
      if (m && !RM) walk('out', function () { walk('in'); });
    });
    el.mute.addEventListener('click', function () { mem.m = mem.m ? 0 : 1; store('numidea-cast', mem); labels(); });
    el.kb.addEventListener('click', function () {
      lastAct = now();
      if (el.root.classList.contains('is-min')) { el.root.classList.remove('is-min'); store('numidea-cast-min', 0, true); return; }
      pets = pets.filter(function (x) { return now() - x < 2500; }); pets.push(now());
      if (pets.length >= 5) { pets = []; kreact('hiss'); hold('glance-r', M(12)); onceKeys.poke5 || (onceKeys.poke5 = 1, speak('poke5', true)); return; }
      kreact(any(['love', 'smug', 'judge', 'loaf', 'peek', 'love']));
      hold('smirk', M(8));
    });
    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = el.input.value.replace(/\s+/g, ' ').trim().slice(0, 280);
      if (!q || busy) return;
      el.input.value = ''; ask(q);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(true); });

    // the page talks to them
    var react = function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href],button') : null; if (!a || el.root.contains(a)) return;
      var href = a.getAttribute('href') || '';
      if (/wa\.me|whatsapp/i.test(href)) { hold('smirk', M(8)); once('wa'); }
      else if (/tarifs/.test(href)) { hold('glasses', M(8)); once('price'); }
      else if (/#apercu|apercu|preview/i.test(href)) { hold('up', M(8)); once('cta'); }
    };
    d.addEventListener('pointerover', react, { passive: true });
    d.addEventListener('focusin', react);
    d.addEventListener('copy', function () { hold('smirk', M(8)); once('copy'); });
    // his body answers what the visitor does (2026-11-29 survey). Under reduced motion only what a click or a key
    // caused plays (a form sent, dead clicks, a question asked); nothing changes on its own
    d.addEventListener('submit', function (e) { if (!el.root.contains(e.target)) pose('triumph', M(30)); }, true);
    var dead = { el: null, n: 0, t: 0 };
    d.addEventListener('click', function (e) {
      var x = e.target; if (!x || !x.closest || el.root.contains(x)) return;
      if (x.closest('a,button,input,select,textarea,label,summary,[role=button],[tabindex],[onclick],[data-enq],canvas,video')) { dead.n = 0; return; }
      if (getSelection && String(getSelection()).length) return;
      if (dead.el === x && now() - dead.t < 2000) dead.n++; else dead.n = 1;
      dead.el = x; dead.t = now();
      if (dead.n >= 3) { dead.n = 0; pose('facepalm', M(30)); }
    });
    if (!RM) {
      // a link pointed at for a while: Kūro's tail hooks into a question mark
      var hk = 0;
      d.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a[href]'); clearTimeout(hk); if (a && !el.root.contains(a)) hk = setTimeout(function () { tailFor('curl', M(24)); }, 1200); }, { passive: true });
      // a fast scroll: the tail lashes
      var lastY = scrollY, lastT = now();
      W.addEventListener('scroll', function () {
        var t2 = now(), dt = t2 - lastT; if (dt < 60) return;
        if (Math.abs(scrollY - lastY) / dt > 4) tailFor('flick', M(10));
        lastY = scrollY; lastT = t2;
      }, { passive: true });
    }
    var hiddenAt = 0;
    d.addEventListener('visibilitychange', function () {
      if (d.hidden) hiddenAt = now();
      else if (hiddenAt && now() - hiddenAt > 20000) { hold('up', M(6)); khold('wide', M(4)); once('tabback'); }
    });
    // a mark of Kūro found (marks.js): Yasser laughs, Kūro looks smug, no bubble
    d.addEventListener('numidea:mark', function () { lastAct = now(); hold('laugh', M(10)); setTimeout(function () { kreact('smug'); }, M(3)); });
    // a game of the arcade cleared (assets/arcade/): Yasser laughs, Kūro puts on his best smug face
    d.addEventListener('numidea:arcade', function () { lastAct = now(); hold('laugh', M(12)); setTimeout(function () { kreact('smug'); }, M(4)); });
    d.addEventListener('numidea:gain', function () { lastSay = Math.min(lastSay, now() - 16000); hold('laugh', M(12)); pose('triumph', M(30)); speak('gain'); });
    var sT = 0;
    W.addEventListener('scroll', function () {
      if (sT) return; sT = setTimeout(function () {
        sT = 0;
        var h = d.documentElement.scrollHeight;
        if (!RM && h > innerHeight * 2.5 && scrollY + innerHeight >= h - 60) once('bottom');
        // stopped at the end of a page: after 8 s he points at the way on (once a page)
        clearTimeout(el.ptT);
        if (!RM && !onceKeys.point && scrollY + innerHeight >= h - 60) el.ptT = setTimeout(function () { if (scrollY + innerHeight >= d.documentElement.scrollHeight - 60) { onceKeys.point = 1; pose('point', M(36)); } }, 8000);
      }, 200);
    }, { passive: true });
    W.addEventListener('resize', lift, { passive: true });
    new MutationObserver(function () { labels(); if (el.panel && !el.panel.hidden) chips(); }).observe(html, { attributes: true, attributeFilter: ['lang', 'dir'] });
  }
  function opening() {
    if (RM) return;                                           // no line comes in by itself under reduced motion
    var night = (function () { var h = new Date().getHours(); return h >= 23 || h < 5; })();
    var first = page === 'lost' ? 'lost' : night ? 'night' : (mem.v > 1 ? 'back' : 'hello');
    if (page !== 'lost' && !firstToday && sessionStorage && (function () { try { return sessionStorage.getItem('numidea-cast-hi'); } catch (e) { return 1; } })()) first = '';
    try { sessionStorage.setItem('numidea-cast-hi', '1'); } catch (e) {}
    if (first) speak(first);
    var pk = page;
    if (pk !== 'lost' && pk !== 'other' && t(pk)) setTimeout(function () { lastSay = Math.min(lastSay, now() - 22001); if (!onceKeys.page) { onceKeys.page = 1; speak(pk); } }, first ? 26000 : 1500);
  }

  /* ---------- staying out of the way ---------- */
  var away = {}, shownOnce = false;
  function show() { shownOnce = true; apply(); }
  function apply() { if (!el.root) return; var hide = !shownOnce || inGame() || Object.keys(away).some(function (k) { return away[k]; }); if (el.root.classList.contains('is-away') !== hide) el.root.classList.toggle('is-away', hide); if (hide) { hideSay(); }
    // from 960 a stepped-out dock is out of reach at once (inert), and back in reach only once it has slid in, so the
    // keyboard never lands on a card off the screen (2026-11-29, keys « covered for the pointer »)
    clearTimeout(apply.t);
    if (hide && innerWidth >= 960) { if (!el.root.inert) el.root.inert = true; }   // (no write when it already is: the browser logs one as a change)
    else if (el.root.inert) apply.t = setTimeout(function () { el.root.inert = false; }, RM ? 0 : 450); }
  function watchStages() {
    // the big stagings of the same characters: while one is on screen, the dock steps out
    var sel = ['.nl-menu', '#talks', '.st-pad', '.st-hero'];
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { away[e.target.__castId] = e.isIntersecting && e.intersectionRatio > .25; });
      apply();
    }, { threshold: [0, .25, .5] });
    var n = 0;
    var scan = function () { sel.forEach(function (s) { [].forEach.call(d.querySelectorAll(s), function (x) { if (!x.__castId) { x.__castId = 's' + (++n); io.observe(x); } }); }); };
    scan(); setInterval(scan, 3000);
    W.addEventListener('resize', apply, { passive: true });
    [].forEach.call(d.querySelectorAll('[data-enq]'), function (g) { new MutationObserver(apply).observe(g, { attributes: true, attributeFilter: ['data-screen', 'hidden'] }); });
    // the home: no character on its first screen; the dock waits until a screen has scrolled by
    if (page === 'home') {
      var top = function () { var a = W.scrollY < innerHeight; if (a !== !!away.top) { away.top = a; apply(); } };
      away.top = true; top(); addEventListener('scroll', top, { passive: true }); addEventListener('resize', top, { passive: true });
    }
    // Kūro already walks the Librairie's shelf (hub/life.js): one Kūro per page
    if (d.querySelector('script[src*="life.js"]')) el.kb.hidden = true;
  }
  // above any bar fixed to the bottom of the screen that sits under the dock
  function lift() {
    if (!el.root) return;
    var up = 0, vw = innerWidth, rtl = el.root.getAttribute('dir') === 'rtl';
    var x0 = rtl ? 0 : vw - 150, x1 = rtl ? 150 : vw;
    ['.st-dock.is-on', '.st-pad', '.st-rchip', '.cookie-card', '.consent'].forEach(function (s) {
      [].forEach.call(d.querySelectorAll(s), function (b) {
        var r = b.getBoundingClientRect(); if (!r.width || !r.height) return;
        if (r.bottom >= innerHeight - 4 - 40 && r.top < innerHeight && r.right > x0 && r.left < x1) up = Math.max(up, innerHeight - r.top + 6);
      });
    });
    // written only when it changes, and on scroll too (2026-11-28, keys.mjs rm: the 1.5 s timer wrote it again after a
    // scroll had settled, so the dock « moved » with nothing moving)
    var v = Math.round(up) + 'px';
    if (el.root.style.getPropertyValue('--cast-lift') !== v) el.root.style.setProperty('--cast-lift', v);
    // from 960 the dock is fixed in the corner: while its place would cover words (a price, a list, a caption), it
    // steps out, and comes back over a quiet part of the page (2026-11-29 review: it sat over the third tier's list at
    // 1024). Below 960 it is in the page flow and covers nothing (cast.css).
    var c = innerWidth >= 960 && !isOpen() && !el.root.contains(d.activeElement) && words(rtl ? 14 : vw - 118, innerHeight - 14 - up - 100, 104, 100);
    if (c !== !!away.cover) { away.cover = c; apply(); }
  }
  // is there text under this box (the dock's own place, whether it shows or not)?
  function words(x, y, w, h) {
    if (!d.elementsFromPoint) return false;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var es = d.elementsFromPoint(x + w * (i + .5) / 3, y + h * (j + .5) / 3);
      for (var k = 0; k < es.length; k++) {
        var e = es[k]; if (el.root.contains(e) || (e.closest && e.closest('.nc'))) continue;   // nor the chat launcher, which makes room for the dock
        if (e === d.body || e === html) break;
        var n = e.firstChild, txt = false;
        for (; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { txt = true; break; }
        if (txt) return true;
        if (/^(IMG|VIDEO|CANVAS|svg|BUTTON|INPUT)$/.test(e.nodeName)) return true;
        break;   // the topmost box under the point decides
      }
    }
    return false;
  }
})();
