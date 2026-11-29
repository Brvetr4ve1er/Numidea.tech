/* Numidea Labs · intro + navigation menu (no framework, no dependencies).
   Works on the markup in hub/src/page.html (the Studio's first screen since
   2026-11-28; it was the home's, index.html, from 2026-11-27). Without this
   file the menu still shows in its resting state and every card is a normal
   link. The Studio switches language in place: on its 'numidea:lang' event
   the intro line, the speech box, Kūro's word and the WhatsApp card's
   message are read again from the cards (hub/app.js has just rewritten
   every data-i18n element). */
(function () {
  'use strict';
  var root = document.querySelector('.nl-menu');
  if (!root) return;

  var BEAT = 2000 / 3, E8 = Math.round(BEAT / 8);           // 90 BPM: 667 ms / 83 ms
  var SEEN = 'nl-intro-seen';                               // intro plays once per tab session
  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  var mqDesk = matchMedia('(min-width: 960px)');   // same switch as the CSS stacked layout (width only since 2026-11-28: no aspect-ratio rule)

  var stage = root.querySelector('.nl-stage');
  var items = [].slice.call(root.querySelectorAll('.nl-item'));
  var line = root.querySelector('.nl-line');
  var sayIn = root.querySelector('.nl-say-in');
  var sayDest = root.querySelector('.nl-say-dest');
  var sayText = root.querySelector('.nl-say-box');
  var cat = root.querySelector('.nl-cat');
  var catSay = root.querySelector('.nl-kuro-say');
  var cutIn = root.querySelector('.nl-cut');
  var fig = root.querySelector('.nl-fig');
  var cutImg = root.querySelector('.nl-cut-slot [data-base]');
  var cutProp = root.querySelector('.nl-cut-prop');
  var cutBase = root.querySelector('.nl-cut-slot [data-base]');
  var ART = cutBase ? cutBase.src.replace(/yasser\/.*$/, '') : '';      // the kit's art/ folder, read off the first drawing
  var goLab = root.querySelector('.nl-golab');
  var goDest = root.querySelector('.nl-godest');
  /* the line in the visitor's language from the first frame (2026-11-28): the Studio's head script knows the language
     at once (NUMIDEA_LANG) but its dictionary can arrive after the intro has typed the line; the build puts the EN/AR
     line on the element (data-line-en / data-line-ar) */
  var LANG = window.NUMIDEA_LANG || document.documentElement.lang || 'fr';
  var INTRO = line ? line.getAttribute('data-line-' + LANG) || line.getAttribute('data-text') || line.textContent || '' : '';
  if (line && INTRO !== line.textContent) line.textContent = INTRO;

  var timers = [], on = 0, beat = 0, framesIn = false;
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }
  var skipEl = root.querySelector('.nl-skip');
  // at rest (p4) « Passer l'intro » is gone, not only invisible: hidden, so no pointer test or reader finds it under the stage
  function phase(n) { root.classList.remove('p0', 'p1', 'p2', 'p3', 'p4'); root.classList.add('p' + n); if (skipEl) skipEl.hidden = n === 4; if (n === 4) { if (document.readyState === 'complete') frames(); else addEventListener('load', frames, { once: true }); idleArm(); blinkArm(); } }

  /* ---- fit the 1280×800 stage to the viewport (desktop only) ---- */
  function fit() {
    if (!mqDesk.matches) { root.style.removeProperty('--k'); return; }
    root.style.setProperty('--k', (root.clientHeight / 800).toFixed(4));   // height comes from CSS, so no layout shift
  }
  fit(); addEventListener('resize', fit, { passive: true });

  /* ---- intro: five beats, then the menu ---- */
  function skip() { clear(); line && (line.textContent = INTRO); phase(4); root.classList.remove('played'); }
  function intro() {
    clear();
    if (mqReduce.matches) { skip(); return; }
    /* On the stacked (phone) layout the figure never slams in (menu.css turns
       its animation off there), so it stays up through beats 0-1 instead of
       popping in at beat 2: hidden, it was the page's largest paint, held
       back 1.3 s behind the scripts on every first visit (mobile LCP). */
    if (fig) fig.style.opacity = mqDesk.matches ? '' : '1';
    root.classList.add('played'); phase(0);
    var n = 0;
    if (line) { line.textContent = ''; (function type() { if (n > INTRO.length) return; line.textContent = INTRO.slice(0, n++); later(type, E8 / 2); })(); }
    later(function () { phase(1); }, BEAT * 1.5);
    later(function () { phase(2); }, BEAT * 2);
    later(function () { phase(3); }, BEAT * 3);
    later(function () { phase(4); }, BEAT * 4.5);
  }
  var seen = false;
  try { seen = sessionStorage.getItem(SEEN) === '1'; sessionStorage.setItem(SEEN, '1'); } catch (e) {}
  if (seen || mqReduce.matches) skip(); else intro();

  var inView = true, hero = root.classList.contains('st-menu-hero');                                        // the IntersectionObserver below keeps it (the mesh's)
  // keys work when nothing else has focus, and only while the menu is on screen (on the Studio the page goes on below it:
  // the arrows must scroll it there, not pull the focus back up to the cards)
  function ours(e) { var t = e.target; return root.contains(t) || (t === document.body && inView); }
  // Tab into the menu mid-intro: the doors are still invisible, so the intro ends where focus landed
  root.addEventListener('focusin', function (e) { if (!root.classList.contains('p4') && !e.target.closest('.nl-skip')) skip(); });
  var skipBtn = root.querySelector('.nl-skip');
  skipBtn && skipBtn.addEventListener('click', skip);
  var replay = root.querySelector('.nl-replay');
  replay && replay.addEventListener('click', intro);
  document.addEventListener('keydown', function (e) { if (ours(e) && !root.classList.contains('p4') && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); skip(); } });

  /* ---- the character kit (../kit/kit.js), if the page loaded it ----
     Each card is a scene in kit.json (menu.<id>): Yasser's pose plays in the cut-in,
     the prop pops, Kūro reacts in the tarot card. Without the kit the same panel
     shows the pose's first frame, so nothing depends on it. */
  var kit = null;
  var kitJs = document.querySelector('script[src*="kit.js"]');
  if (window.Kit && kitJs) {                                              // kit.json sits next to kit.js
    window.Kit.load(kitJs.src.replace(/[^\/]*$/, '')).then(function (k) { kit = k; }).catch(function () {});
  }
  function text(a, k) { var n = a.querySelector('[data-k="' + k + '"]'); return n ? n.textContent : ''; }
  function label(a) { return a.querySelector('.nl-lab').textContent; }
  function sub(a) { return a.querySelector('.nl-sub').textContent; }
  function restart(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  /* ---- Kūro's ear turn (2026-11-28): once each time the pointer or focus comes into the menu, if he is on his
     judge frame, his right ear flicks out and back (540 ms, never a loop). Reduced motion keeps the still frame.
     The body swaps to the earless cut only while the ear layer is turning, and picking a card ends it at once. ---- */
  var ear = root.querySelector('.nl-ear'), inside = false, earBusy = false;
  var JUDGE = /\/judge\.webp$/, NOEAR = 'judge-noear.webp';
  function earEnd() {
    if (!earBusy) return; earBusy = false; ear.classList.remove('turn');
    if (cat.src.slice(-NOEAR.length) === NOEAR) cat.src = cat.src.replace(NOEAR, 'judge.webp');
  }
  function earTurn() {
    if (!ear || !cat || earBusy || mqReduce.matches || !root.classList.contains('p4') || !JUDGE.test(cat.src)) return;
    if (!cat.offsetWidth) return;                                       // phones hide the card
    var body = new Image(); body.src = cat.src.replace(JUDGE, '/' + NOEAR);
    earBusy = true;
    Promise.all([body.decode(), ear.decode ? ear.decode() : 0]).then(function () {
      if (!earBusy || !JUDGE.test(cat.src)) { earBusy = false; return; }  // a card was picked while the art loaded
      cat.src = body.src; restart(ear, 'turn');
    }).catch(function () { earBusy = false; });
  }
  if (ear) {
    ear.loading = 'eager';                                              // the turn waits on it; lazy would never start it while hidden
    ear.addEventListener('animationend', earEnd);
    root.addEventListener('pointerenter', function () { if (!inside) { inside = true; earTurn(); } });
    root.addEventListener('pointerleave', function () { inside = false; });
    root.addEventListener('focusin', function (e) { if (!e.relatedTarget || !root.contains(e.relatedTarget)) earTurn(); });
  }

  /* ---- Yasser's portrait, "life" (2026-11-28): each card has his face and a hand gesture (data-face, data-hand, cut from
     the owner's expression and hand sheets). On a pick the face swaps with a small pop, the hand comes up, and the frame
     bobs three times while his line is read (a talk beat, once). Idle beats: when nobody has touched the menu for a while
     he glances aside or gets tired, at most IDLE_MAX times a visit, and never while the menu is off screen or the tab is
     hidden. Rushing through the cards (four picks in 1.6 s) startles him, and Kūro with him. Reduced motion: the faces
     and hands still change with the card (still frames), nothing moves and no idle beat plays. Transforms and opacity
     only; the portrait's box never changes size. ---- */
  var por = root.querySelector('.nl-por'), pFace = por && por.querySelector('.nl-por-face'), pWin = por && por.querySelector('.nl-por-win');
  var pHand = por && por.querySelector('.nl-por-hand'), tarot = root.querySelector('.nl-tarot');
  var FACE = ART + 'yasser/face/', HAND = ART + 'yasser/hand/', IDLE_MAX = 24, idleN = 0, idleT = 0, beatT = 0, picks = [];
  function frames() {                                       // the other faces, hands and big frames, once, when the menu comes to rest (phase 4)
    if (framesIn) return; framesIn = true;
    var t = document.getElementById('menuFaces');
    if (t && t.content) [].forEach.call(t.content.querySelectorAll('img'), function (im) { var i = new Image(); i.decoding = 'async'; i.src = im.src; });
  }
  function face(name, cls) {
    if (!pFace || !name) return;
    var src = FACE + name + '.webp';
    if (pFace.src !== src) pFace.src = src;
    if (cls && !mqReduce.matches) restart(pFace, cls);
  }
  function cardFace() { var a = items[on]; return a && a.dataset.face || 'focus'; }
  function life(a) {
    if (!por) return;
    clearTimeout(beatT); frames();
    face(a.dataset.face || 'focus', 'swap');
    if (pHand) {
      var h = a.dataset.hand;
      pHand.classList.toggle('off', !h); if (!h) pHand.classList.remove('in');
      if (h) { pHand.src = HAND + h + '.webp'; if (!mqReduce.matches) restart(pHand, 'in'); }
    }
    if (!mqReduce.matches) {
      restart(pWin, 'talk');
      if (tarot && tarot.offsetWidth) restart(tarot, 'hop');
      var now = Date.now(); picks.push(now); picks = picks.filter(function (t) { return now - t < 1600; });
      if (picks.length >= 4) { picks = []; startle(); }
    }
    idleArm();
  }
  function startle() {                                      // one jolt, then back to the card's face
    face('shocked'); restart(pWin, 'jolt'); if (RIG) { bigClear(); big('up'); bigLater(function () { big(rest); bigT = []; }, 1000); }
    var k = cat && cat.offsetWidth ? cat : null;
    // after the card's own scene has set his frame (kit.scene runs right after this, in the same pick)
    if (k) setTimeout(function () { earEnd(); k.src = ART + 'kuro/react/shook.webp'; }, 30);
    beatT = setTimeout(function () {
      face(cardFace(), 'swap');
      if (k && /\/shook\.webp$/.test(k.src)) k.src = ART + 'kuro/react/' + (items[on].dataset.kuro || 'judge') + '.webp';
    }, 1000);
  }
  /* ---- the large Yasser, "big" (2026-11-28, review: the centre figure was one still drawing): the figure is the rig's
     half-length frame set (data-rig on .nl-fig, hub/bible/art/rig-y-*, the owner's expression set the intro band also
     plays). On a pick he talks (four mouth frames), holds the card's expression (the card's data-rig), then settles.
     While the menu is on screen and the tab visible he blinks every few seconds and, when nobody has touched the menu
     for a moment, has an idle beat: a glance, a sip, a yawn, the glasses... (with the portrait's face where one fits),
     IDLE_MAX a visit. A frame is shown only once its file has loaded, so a swap never paints a blank. Reduced motion:
     the card's expression as a still frame, no talk, no blink, no idle beat. ---- */
  var RIG = fig && fig.getAttribute('data-rig'), rigImg = {}, figWant = 'base', figNow = 'base', rest = 'base', bigT = [], blinkT = 0;
  function big(f) {
    if (!RIG || !f || !mqDesk.matches) return;              // below 960 px the full-length drawing (a <source>) is shown, not the rig
    figWant = f;
    var im = rigImg[f];
    if (!im) { im = rigImg[f] = new Image(); im.decoding = 'async'; im.src = RIG + f + '.webp'; }
    var put = function () { if (figWant === f && figNow !== f && im.naturalWidth) { fig.src = im.src; figNow = f; } };
    // decoded before the swap: the NPC's talk (assets/cast/npc.js) changes frames every 125 ms, and an undecoded frame painted blank
    var ready = function () { if (im.decode) im.decode().then(put, put); else put(); };
    if (im.complete) ready(); else im.addEventListener('load', ready, { once: true });
  }
  function breathe() { if (!mqReduce.matches) restart(fig, 'breathe'); }   // one more breath (menu.css .breathe, 2.7 s), finite each time
  function bigClear() { bigT.forEach(clearTimeout); bigT = []; }
  function bigLater(fn, ms) { bigT.push(setTimeout(fn, ms)); }
  function bigPick(a) {                                     // talk, then the card's expression, then back to rest
    if (!RIG || held) return;
    bigClear(); rest = 'base';
    var x = a.dataset.rig || 'base';
    if (mqReduce.matches) { rest = x; big(x); return; }
    breathe();
    ['talk-a', 'talk-b', 'talk-a', 'talk-b'].forEach(function (f, i) { bigLater(function () { big(f); }, i * 130); });
    bigLater(function () { big(x); }, 520);
    bigLater(function () { big(rest); bigT = []; }, 3400);
  }
  var held = false;                                          // the dialogue (assets/cast/npc.js) has the figure: no blink, no idle beat
  function liveOk() { return !held && !mqReduce.matches && inView && !document.hidden && root.classList.contains('p4') && !root.classList.contains('going'); }
  /* One figure, one owner (2026-11-28, PR #33 follow-up): the talking NPC (assets/cast/npc.js) does not run a second
     animation on .nl-fig. While its dialogue is open it holds this rig (no blink, no idle beat), sets the frames through
     frame() (the mouth while a line types, then the line's face), asks for breaths through breathe(), and on close hands
     the figure back at rest. The rig's frame names are the dock's (cast.js Y): the same thirteen drawings. */
  root.__big = {
    frame: function (f) { if (!RIG) return; bigClear(); big(f); },
    hold: function (on) { held = !!on; if (held) { bigClear(); clearTimeout(idleT); clearTimeout(blinkT); } else { big(rest); idleArm(); blinkArm(); } },
    breathe: function () { breathe(); }
  };
  // blinks: a few after each input (BLINK_MAX), then he holds still until the next one (2026-11-29 review: they ran for as
  // long as the page was open, against the « no infinite loops » rule); each one is a 120 ms frame
  var BLINK_MAX = 8, blinkN = 0;
  ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { addEventListener(e, function () { if (blinkN >= BLINK_MAX) { blinkN = 0; blinkArm(); } else blinkN = 0; }, { passive: true }); });
  function blinkArm() {
    clearTimeout(blinkT);
    if (!RIG || !liveOk() || blinkN >= BLINK_MAX) return;
    blinkT = setTimeout(function () {
      blinkN++;
      if (liveOk() && !bigT.length && /^(base|half|smirk)$/.test(figNow)) {
        var back = figNow; big('blink');
        bigLater(function () { big(back); bigT = []; }, 120);
        if (Math.random() < .25) { bigLater(function () { big('blink'); }, 260); bigLater(function () { big(back); bigT = []; }, 380); }
      }
      blinkArm();
    }, 2200 + Math.random() * 3300);
  }
  var BEATS = [['glance', 'sideeye'], ['sip', ''], ['glance-r', 'sideeye'], ['yawn', 'tired'], ['glasses', ''], ['half', ''], ['up', '']], lastBeat = -1;
  function idleOk() { return por && liveOk(); }
  function idleArm() {                                      // re-armed by every input; each beat runs once and ends
    clearTimeout(idleT);
    if (idleN >= IDLE_MAX || !idleOk()) return;
    idleT = setTimeout(function () {
      if (!idleOk()) return;
      idleN++;
      var k; do { k = Math.floor(Math.random() * BEATS.length); } while (k === lastBeat); lastBeat = k;
      var b = BEATS[k];
      if (RIG) { bigClear(); big(b[0]); breathe(); }
      if (b[1] || !RIG) face(b[1] || (idleN % 2 ? 'sideeye' : 'tired'), 'swap');
      beatT = setTimeout(function () { if (RIG) big(rest); face(cardFace(), 'swap'); idleArm(); }, b[0] === 'yawn' || b[0] === 'sip' ? 1500 : 1100 + Math.random() * 500);
    }, 3500 + Math.random() * 3000);
  }
  if (por) {
    root.addEventListener('pointermove', function () { if (idleT) idleArm(); }, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(idleT); clearTimeout(blinkT); } else { idleArm(); blinkArm(); } });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; if (inView) { idleArm(); blinkArm(); } else { clearTimeout(idleT); clearTimeout(blinkT); } }).observe(root);
  }

  /* ---- picking a card: the character answers that card ---- */
  function pick(i) {
    if (i === on || !root.classList.contains('p4')) return;
    earEnd();
    items[on].classList.remove('on'); on = i; items[on].classList.add('on');
    var a = items[on], d = a.dataset;
    if (sayText) sayText.textContent = text(a, 'say');
    if (sayDest) sayDest.textContent = label(a) + ' · ' + sub(a);
    if (sayIn) { beat++; sayIn.classList.remove('a', 'b'); sayIn.classList.add(beat % 2 ? 'a' : 'b'); }
    if (catSay) catSay.textContent = text(a, 'kuro');
    life(a); bigPick(a);
    if (mqReduce.matches || !kit) {                         // no kit, or a still frame: first frame only
      if (cutImg) cutImg.src = ART + d.pose + '.webp';
      if (cutProp) cutProp.src = ART + 'props/' + d.prop + '.webp';
      if (cat) cat.src = ART + 'kuro/react/' + d.kuro + '.webp';
      if (kit) kit.scene(root, 'menu.' + d.id);            // reduced motion: the kit jumps to the last frame
      return;
    }
    restart(cutIn, 'in');
    kit.scene(root, 'menu.' + d.id);
  }
  /* the Studio's language switch (hub/app.js apply(), then 'numidea:lang'): the static texts are already rewritten; what
     this script wrote from a card (the box, its destination, Kūro's word) and the intro's line are read again */
  function repaint() {
    var a = items[on]; if (!a) return;
    if (sayText) sayText.textContent = text(a, 'say');
    if (sayDest) sayDest.textContent = label(a) + ' · ' + sub(a);
    if (catSay) catSay.textContent = text(a, 'kuro');
  }
  function waLinks() {
    items.forEach(function (a) {
      var m = a.hasAttribute('data-wa-key') && text(a, 'wa');
      if (m) a.href = 'https://wa.me/213672412578?text=' + encodeURIComponent(m);
    });
  }
  document.addEventListener('numidea:lang', function () {
    if (line) INTRO = line.textContent || INTRO;           // apply() wrote the whole line; a running intro types on from it
    repaint(); waLinks();
  });
  waLinks();
  items.forEach(function (a, i) {
    a.addEventListener('pointerenter', function () { pick(i); });
    a.addEventListener('focus', function () { pick(i); });
    a.addEventListener('click', function (e) { go(e, i); });
  });
  document.addEventListener('keydown', function (e) {
    if (!ours(e) || e.metaKey || e.ctrlKey || e.altKey || !root.classList.contains('p4')) return;
    var n = items.length, k = e.key, t = -1, fwd = k === 'ArrowDown' || k === 'ArrowRight', back = k === 'ArrowUp' || k === 'ArrowLeft';
    /* the arrows move between the cards only from a card (review 2026-11-28: on the Studio the menu is the top of a long
       page, and an arrow pressed with nothing focused must scroll it); there, Down past the last card and Up before the
       first fall through to the browser instead of wrapping round */
    if ((fwd || back) && (!root.contains(e.target) || (hero && (fwd ? on === n - 1 : on === 0)))) return;
    if (fwd) t = (on + 1) % n;
    else if (back) t = (on + n - 1) % n;
    else if (k >= '1' && k <= String(n)) t = Number(k) - 1;
    if (t < 0) return;
    e.preventDefault(); items[t].focus(); pick(t);
  });

  /* ---- confirm: wipe, then navigate ---- */
  function go(e, i) {
    var a = items[i];
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    pick(i);
    if (mqReduce.matches || a.target === '_blank' || root.classList.contains('going')) return; // external links open normally
    if (a.hash && a.pathname === location.pathname && a.origin === location.origin) return;     // a section of this page (the Studio's #pricing): no wipe
    e.preventDefault();
    if (goLab) goLab.textContent = label(a);
    if (goDest) goDest.textContent = sub(a);
    root.classList.add('going');
    later(function () { location.href = a.href; }, E8 * 7);
  }
  addEventListener('pageshow', function (e) { if (e.persisted) { root.classList.remove('going'); clear(); skip(); } });

  /* ---- background mesh: points on springs, the cursor pushes them ----
     Each point only links to its right and lower neighbour (O(n), not O(n²)).
     Off when: reduced motion (drawn once), touch screens, mobile layout,
     the tab is hidden, or the menu is scrolled out of view. */
  var cv = root.querySelector('.nl-mesh');
  if (cv && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 1280, H = 800, SP = 55, R = 180;
    var m = { x: -1000, y: -1000, px: -1000, py: -1000 }, ns = [], raf = 0, last = 0, visible = true;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cols = Math.ceil(W / SP) + 1, rows = Math.ceil(H / SP) + 1;
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++)
      ns.push({ x: i * SP, y: j * SP, bx: i * SP, by: j * SP, vx: 0, vy: 0, d: 1e9, r: 1.2 + ((i * 7 + j * 13) % 10) / 9, p: (i * 3 + j * 5) % 7,
        l: (i * 7).toString(16).toUpperCase() + ':' + (j * 11).toString(16).toUpperCase() });
    var INK = '243,236,225', RED = '201,96,80';
    var live = function () { return mqFine.matches && mqDesk.matches && !mqReduce.matches && visible && !document.hidden; };
    var frame = function (now) {
      raf = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
      var sp = m.px < -500 || m.x < -500 ? 0 : Math.hypot(m.x - m.px, m.y - m.py) / (dt * 1000 || 1);
      m.px = m.x; m.py = m.y;
      ctx.clearRect(0, 0, W, H);
      var k, n, dx, dy, d, settled = true;
      for (k = 0; k < ns.length; k++) {
        n = ns[k]; n.p += dt * 3; dx = m.x - n.x; dy = m.y - n.y; d = Math.sqrt(dx * dx + dy * dy); n.d = d;
        if (d < R && d > 0) { var f = (1 - d / R) * (1500 + sp * 150) * dt; n.vx -= dx / d * f; n.vy -= dy / d * f; }
        n.vx = (n.vx + (n.bx - n.x) * 18 * dt) * 0.82; n.vy = (n.vy + (n.by - n.y) * 18 * dt) * 0.82;
        n.x += n.vx * dt * 60; n.y += n.vy * dt * 60;
        if (Math.abs(n.vx) > .01 || Math.abs(n.vy) > .01) settled = false;
      }
      ctx.lineWidth = 0.7;
      for (k = 0; k < ns.length; k++) {
        n = ns[k];
        var nb = [(k + 1) % rows ? ns[k + 1] : null, ns[k + rows]];
        for (var q = 0; q < 2; q++) { var o = nb[q]; if (!o) continue; d = Math.hypot(n.x - o.x, n.y - o.y); if (d > 110) continue;
          ctx.strokeStyle = 'rgba(' + INK + ',' + (0.07 + (n.d < R ? 0.3 * (1 - n.d / R) : 0)) + ')';
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(o.x, o.y); ctx.stroke(); }
      }
      ctx.font = "8px 'Geist Mono', ui-monospace, monospace";
      for (k = 0; k < ns.length; k++) {
        n = ns[k]; var near = n.d < R;
        ctx.fillStyle = 'rgba(' + INK + ',' + (near ? 0.95 : 0.3 + Math.sin(n.p) * 0.1) + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, Math.max(0.5, near ? n.r * 2.4 : n.r + Math.sin(n.p) * 0.3), 0, 6.2832); ctx.fill();
        if (n.d < 90) { var ring = ((n.p * 20) % 30) + 4;
          ctx.strokeStyle = 'rgba(' + RED + ',' + (1 - ring / 34) * 0.7 + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(n.x, n.y, ring, 0, 6.2832); ctx.stroke(); ctx.lineWidth = 0.7;
          ctx.fillStyle = 'rgba(' + INK + ',.75)'; ctx.fillText(n.l, n.x + 10, n.y - 10); }
      }
      if (live()) raf = requestAnimationFrame(frame); else last = 0;
    };
    var wake = function () { if (!raf && live()) { last = 0; raf = requestAnimationFrame(frame); } };
    requestAnimationFrame(frame);                       // first paint, also the only one under reduced motion
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = cv.getBoundingClientRect(); if (!r.width) return;
      m.x = (e.clientX - r.left) * W / r.width; m.y = (e.clientY - r.top) * H / r.height; wake();
    }, { passive: true });
    root.addEventListener('pointerleave', function () { m.x = m.y = -1000; });
    document.addEventListener('visibilitychange', wake);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = inView = es[es.length - 1].isIntersecting; root.classList.toggle('paused', !visible); wake(); }).observe(root);
    [mqFine, mqDesk, mqReduce].forEach(function (q) { q.addEventListener && q.addEventListener('change', wake); });
  }
  /* ---- the game's way back in (2026-11-27, hub/game.js): a visitor who has played the Librairie gets their rank on
     its card and the card opens the atlas they last had open. Read only; anything malformed is ignored. ---- */
  (function () {
    var a = root.querySelector('.nl-item[data-id="lanterne"]'); if (!a) return;
    var s = null; try { s = JSON.parse(localStorage.getItem('numidea-save') || 'null'); } catch (e) { return; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) return;
    var rank = typeof s.rank === 'number' && s.rank === Math.floor(s.rank) && s.rank >= 1 && s.rank <= 10 ? s.rank : 0;
    var last = typeof s.last === 'string' && /^[a-z0-9-]{1,40}$/.test(s.last) ? s.last : '';
    if (!last && rank < 2) return;
    var D = window.I18N, t;
    if (!D) {                                                 // the Studio: its dictionary for the page's language, else its French block
      var H = window.HUB_I18N, lg = document.documentElement.lang;
      D = (H && H[lg]) || {};
      if (D['menu.lanterne.back'] == null) { try { D = JSON.parse(document.getElementById('hub-fr').textContent); } catch (e) { D = {}; } }
    }
    t = D['menu.lanterne.back'];
    var sb = a.querySelector('.nl-sub');
    if (sb && t && rank) { sb.removeAttribute('data-i18n'); sb.textContent = String(t).replace('{n}', rank); }
    if (last) { try { var u = new URL(a.getAttribute('href'), location.href); u.pathname = u.pathname.replace(/\/?$/, '/') + last + '.html'; a.href = u.href; } catch (e) {} }   // keeps ?lang=
    a.setAttribute('data-game', 'back');
  })();
})();
