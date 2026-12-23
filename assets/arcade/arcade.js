/* ============================================================
   Numedia Labs — the arcade (2026-11-29, thread "Design richer minigames across the site", owner's survey of the day).

   Small games hidden in the pages, each born from an object the page already has: Kūro on the 404's road marker
   (runner.js), a bug crawling on a client's screenshot in the Scène (debug.js), the server rack in the Studio's hosting
   card (deploy.js), a laser pen beside Kūro in the dock (laser.js). No « Play » banner anywhere: the object is the door,
   and Yasser's eyes turn toward it when the visitor is still (cast.js __castLook, as for Kūro's marks).

   This file is the shared part: the triggers, the start and result cards, the save, the sound, the canvas, the loop.
   Each game is its own file, fetched on the first press of its door only (NumideaArcade.def(id, game)).

   Rules (the owner's picks): a game can be lost and replayed, and every game has a relaxed mode where nothing is lost.
   A game pays once: the first clear adds 50 Encre (hub/game.js reads `numidea-arcade`, never a score) and a sticker
   in the Librairie passport; a best score is kept on this device and buys nothing (Encre leads to a real discount at
   rank 5, so a score must never pay). No game on the price list or the contact page. Sound: music and effects made
   here with WebAudio (no audio file), on by default once a game is started, muted with one button, remembered.
   Reduced motion: a game only moves after a press, and without shake, flashes or speed lines.

   Saved in localStorage `numidea-arcade` {v:1, g:{id:{seen, best, clear, n}}, m: muted, r: relaxed}. Nothing is sent
   anywhere, except the anonymous counts every game moment already makes (assets/carry.js numideaGame).
   ============================================================ */
(function () {
  'use strict';
  var W = window, d = document, html = d.documentElement;
  if (W.NumideaArcade || !d.querySelector || !W.requestAnimationFrame) return;

  var me = d.currentScript || d.querySelector('script[src*="arcade/arcade.js"]');
  var src = me ? me.src : '/assets/arcade/arcade.js';
  var BASE = src.replace(/arcade\.js(\?.*)?$/, ''), Q = src.split('?')[1] ? '?' + src.split('?')[1] : '';
  var RMQ = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)');   // read live: the setting can change while a page is open
  var motionOn = function () { return !(RMQ && RMQ.matches) && !html.classList.contains('motion-off'); };
  var lang = function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; };
  var PATH = location.pathname.replace(/^\/(en|ar)\//, '/');
  var is404 = !!d.querySelector('.e404');
  var mk = function (tag, cls, parent, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  var count = function (what) { try { if (W.numideaGame) W.numideaGame('arcade-' + what); } catch (e) {} };

  /* ---------- the save ---------- */
  var KEY = 'numidea-arcade';
  var S = (function () { try { var o = JSON.parse(W.localStorage.getItem(KEY) || 'null'); if (o && o.v === 1 && o.g && typeof o.g === 'object') return o; } catch (e) {} return { v: 1, g: {}, m: 0, r: 0 }; })();
  var save = function () { try { W.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  var rec = function (id) { var x = S.g[id]; if (!x || typeof x !== 'object') x = S.g[id] = { seen: 0, best: 0, clear: 0, n: 0 }; return x; };

  /* ---------- the words of the shell (each game brings its own) ---------- */
  var WORDS = {
    fr: { play: 'Jouer', again: 'Rejouer', quit: 'Quitter', close: 'Fermer', relaxed: 'Mode tranquille', relaxedD: 'Rien ne se perd, on joue pour le plaisir.',
      sound: 'Son', on: 'activé', off: 'coupé', best: 'Record', newBest: 'Nouveau record', win: 'Réussi', lose: 'Perdu… on remet ça ?',
      encre: '+50 Encre, une seule fois', encreGot: 'Encre déjà gagnée pour ce jeu', sticker: 'Sticker collé dans ton passeport', loading: 'Chargement…',
      score: 'Score', keys: 'Clavier', ready: 'Prêt ?', go: 'Go !', rank: 'Note', secret: 'Défi caché réussi : un sticker de plus', home: 'Retour à l’accueil', talk: 'Parler à Yasser', fail: 'Ce jeu n’a pas pu se charger.', door: 'Un jeu se cache ici', arcade: 'Salle d’arcade', arcadeD: 'Les jeux trouvés sur le site. Chacun paie une fois.', unknown: '???', where: 'Où le trouver' },
    en: { play: 'Play', again: 'Play again', quit: 'Quit', close: 'Close', relaxed: 'Relaxed mode', relaxedD: 'Nothing is lost, play just for fun.',
      sound: 'Sound', on: 'on', off: 'off', best: 'Best', newBest: 'New best', win: 'Cleared', lose: 'Lost… one more go?',
      encre: '+50 Encre, once only', encreGot: 'Encre already earned for this game', sticker: 'Sticker added to your passport', loading: 'Loading…',
      score: 'Score', keys: 'Keys', ready: 'Ready?', go: 'Go!', rank: 'Rank', secret: 'Hidden challenge cleared: one more sticker', home: 'Back to the home page', talk: 'Talk to Yasser', fail: 'This game could not load.', door: 'A game hides here', arcade: 'Arcade room', arcadeD: 'The games found on the site. Each pays once.', unknown: '???', where: 'Where to find it' },
    ar: { play: 'العب', again: 'العب مجددًا', quit: 'خروج', close: 'إغلاق', relaxed: 'الوضع الهادئ', relaxedD: 'لا شيء يضيع، العب للمتعة فقط.',
      sound: 'الصوت', on: 'مفعّل', off: 'مكتوم', best: 'الرقم القياسي', newBest: 'رقم قياسي جديد', win: 'نجحت', lose: 'خسرت… مرة أخرى؟',
      encre: '+50 حبر، مرة واحدة فقط', encreGot: 'الحبر مكسوب سابقًا في هذه اللعبة', sticker: 'أُلصق ملصق في جوازك', loading: 'جارٍ التحميل…',
      score: 'النقاط', keys: 'لوحة المفاتيح', ready: 'جاهز؟', go: 'انطلق!', rank: 'التقدير', secret: 'تحدٍّ خفيّ: ملصق إضافي', home: 'العودة إلى الصفحة الرئيسية', talk: 'تحدّث مع ياسر', fail: 'تعذّر تحميل هذه اللعبة.', door: 'لعبة مخبّأة هنا', arcade: 'قاعة الألعاب', arcadeD: 'الألعاب التي وجدتها في الموقع. كل لعبة تكافئ مرة واحدة.', unknown: '؟؟؟', where: 'أين تجدها' }
  };
  var w = function (k) { return (WORDS[lang()] || WORDS.fr)[k] || WORDS.fr[k]; };
  var pick = function (o) { return o ? (o[lang()] || o.fr) : ''; };

  /* the games: their door, title, stamp (kana always glossed, world-voice rule) and where they live */
  var GAMES = {
    runner: { file: 'runner.js', kana: '走る', gloss: { fr: 'hashiru · courir', en: 'hashiru · to run', ar: 'هاشيرو · الجري' },
      title: { fr: 'La route de Kūro', en: 'Kūro’s road', ar: 'طريق كورو' }, where: { fr: 'La page perdue (404)', en: 'The lost page (404)', ar: 'الصفحة الضائعة (404)' }, href: '/404.html', art: { start: 'runner-start.webp', end: 'runner-end.webp' } },
    debug: { file: 'debug.js', kana: '検査', gloss: { fr: 'kensa · inspection', en: 'kensa · inspection', ar: 'كِنسا · الفحص' },
      title: { fr: 'Débug express', en: 'Debug rush', ar: 'تصحيح سريع' }, where: { fr: 'La Scène, sur un projet client', en: 'The Scène, on a client project', ar: 'المشهد، على مشروع عميل' }, href: '/scene/' },
    deploy: { file: 'deploy.js', kana: '送る', gloss: { fr: 'okuru · envoyer', en: 'okuru · to send', ar: 'أوكورو · الإرسال' },
      title: { fr: 'Mise en prod', en: 'Ship it', ar: 'النشر' }, where: { fr: 'Le Studio, carte hébergement', en: 'The Studio, hosting card', ar: 'الاستوديو، بطاقة الاستضافة' }, href: '/hub/#tech' },
    laser: { file: 'laser.js', kana: '光', gloss: { fr: 'hikari · lumière', en: 'hikari · light', ar: 'هيكاري · الضوء' },
      title: { fr: 'Le point rouge', en: 'The red dot', ar: 'النقطة الحمراء' }, where: { fr: 'À côté de Kūro, dans le coin', en: 'Beside Kūro, in the corner', ar: 'بجانب كورو، في الزاوية' }, href: '/hub/' }
  };

  /* ---------- the sheet ---------- */
  var css = mk('link'); css.rel = 'stylesheet'; css.href = BASE + 'arcade.css' + Q; d.head.appendChild(css);

  /* ---------- sound: everything made here, nothing fetched ---------- */
  var AC = null, master = null, musicBus = null;
  var audio = {
    get on() { return !S.m; },
    ctx: function () {
      if (AC) return AC;
      var C = W.AudioContext || W.webkitAudioContext; if (!C) return null;
      try { AC = new C(); master = AC.createGain(); master.gain.value = S.m ? 0 : 0.55; master.connect(AC.destination);
        musicBus = AC.createGain(); musicBus.gain.value = 0.6; musicBus.connect(master); } catch (e) { AC = null; }
      return AC;
    },
    mute: function (m) { S.m = m ? 1 : 0; save(); if (master) master.gain.setTargetAtTime(m ? 0 : 0.55, AC.currentTime, 0.02); },
    now: function () { return AC ? AC.currentTime : 0; },
    /* a pitched note: f Hz, dur s, type, vol, at (audio time), bus ('m' = music) */
    tone: function (f, dur, type, vol, at, bus, slide) {
      if (!AC) return; var t = at || AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(bus === 'm' ? musicBus : master); o.start(t); o.stop(t + dur + 0.02);
    },
    noise: function (dur, vol, at, hp, bus) {
      if (!AC) return; var t = at || AC.currentTime, n = Math.max(1, Math.floor(AC.sampleRate * dur)), b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0);
      for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp || 1000; g.gain.value = vol || 0.2;
      s.connect(f); f.connect(g); g.connect(bus === 'm' ? musicBus : master); s.start(t);
    },
    /* the darbuka's two strokes (doum: low and round, tek: dry and high) and a kick, for every game's beat */
    doum: function (t, v) { audio.tone(110, 0.22, 'sine', v || 0.5, t, 'm', 55); },
    tek: function (t, v) { audio.noise(0.05, v || 0.16, t, 3200, 'm'); audio.tone(880, 0.03, 'triangle', (v || 0.16) * 0.4, t, 'm'); },
    kick: function (t, v) { audio.tone(140, 0.16, 'sine', v || 0.6, t, 'm', 40); }
  };
  var NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };   // MIDI number -> Hz

  /* a step sequencer on the audio clock: bpm, steps per beat (4 = sixteenths); step(i, time) schedules that step's sounds */
  function Seq(bpm, step) {
    var ctx = audio.ctx(), q = { bpm: bpm, spb: 4, i: 0, t0: 0, next: 0, timer: 0, on: false };
    q.dur = function () { return 60 / q.bpm / q.spb; };
    q.start = function () { if (!ctx) return q; if (ctx.state === 'suspended') ctx.resume(); q.t0 = q.next = ctx.currentTime + 0.06; q.i = 0; q.on = true;
      q.timer = setInterval(function () { while (q.on && q.next < ctx.currentTime + 0.12) { try { step(q.i, q.next); } catch (e) {} q.next += q.dur(); q.i++; } }, 25); return q; };
    q.stop = function () { q.on = false; clearInterval(q.timer); };
    q.pos = function () { return ctx ? (ctx.currentTime - q.t0) / q.dur() : 0; };   // steps since start, as a float (tempo changes shift it; games use their own clock for that)
    return q;
  }

  /* ---------- the stage, the cards ---------- */
  var cur = null;   // the open game: { id, host, root, stage, inst, back, raf, seq }
  function close(silent) {
    if (!cur) return;
    var c = cur; cur = null;
    try { if (c.inst && c.inst.stop) c.inst.stop(); } catch (e) {}
    if (c.seq) c.seq.stop();
    cancelAnimationFrame(c.raf);
    html.classList.remove('arc-on');
    d.removeEventListener('keydown', c.esc, true);
    if (c.root && c.root.parentNode) c.root.parentNode.removeChild(c.root);
    if (c.host) c.host.classList.remove('arc-host');
    if (!silent && c.back && c.back.focus) try { c.back.focus({ preventScroll: true }); } catch (e) {}
  }

  /* open(id, opts): opts.host = an element the game plays inside (in place), else a dialog over the page */
  function open(id, opts) {
    opts = opts || {};
    var G = GAMES[id]; if (!G) return;
    close(true);
    var r = rec(id); if (!r.seen) { r.seen = Date.now(); save(); count(id + '-found'); }
    var inline = !!opts.host;
    var root = inline ? mk('div', 'arc-inline', opts.host) : mk('div', 'arc-modal', d.body);
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', inline ? 'false' : 'true');
    root.setAttribute('aria-label', pick(G.title)); root.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    root.setAttribute('data-game', id);
    if (inline) opts.host.classList.add('arc-host');
    var box = mk('div', 'arc-box', root);
    var stage = mk('div', 'arc-stage', box);
    var bar = mk('div', 'arc-bar', box);
    var live = mk('p', 'arc-live', box); live.setAttribute('aria-live', 'polite');
    cur = { id: id, host: opts.host, root: root, box: box, stage: stage, bar: bar, live: live, back: opts.back || d.activeElement };
    cur.esc = function (e) { if (e.key === 'Escape' && cur) { e.preventDefault(); close(); } };
    d.addEventListener('keydown', cur.esc, true);
    if (!inline) { html.classList.add('arc-on'); root.addEventListener('pointerdown', function (e) { if (e.target === root) close(); }); }
    startCard(id);
  }

  function btn(parent, cls, text, fn) { var b = mk('button', 'arc-btn ' + (cls || ''), parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function toggles(parent) {
    var row = mk('div', 'arc-toggles', parent);
    var rl = mk('label', 'arc-tg', row); var rc = mk('input', '', rl); rc.type = 'checkbox'; rc.checked = !!S.r;
    var rt = mk('span', '', rl); mk('b', '', rt, w('relaxed')); mk('small', '', rt, w('relaxedD'));
    rc.addEventListener('change', function () { S.r = rc.checked ? 1 : 0; save(); });
    var sb = btn(row, 'arc-snd', '', function () { audio.mute(!S.m); paint(); });
    var paint = function () { sb.textContent = w('sound') + ' : ' + (S.m ? w('off') : w('on')); sb.setAttribute('aria-pressed', String(!S.m)); };
    paint();
  }
  /* the 404's visitor may only want the home page: the way back stays on every card there */
  function homeLink(row) { var a = mk('a', 'arc-btn arc-ghost arc-home', row, '← ' + w('home')); a.href = lang() === 'fr' ? '/' : '/' + lang() + '/'; }
  /* the chat stays one tap away and never sits on the play area: a button in the bar or on the card closes the game
     (the run is short) and opens Yasser's talk box in the dock, where the page has one (the 404 has none: its home link) */
  function talkBtn(row) {
    var cb = d.querySelector('.cast-dock .cast-btn'); if (!cb) return;
    btn(row, 'arc-ghost arc-talk', w('talk'), function () {
      close(true);
      var dk = cb.closest('.cast-dock'); if (dk && getComputedStyle(dk).position !== 'fixed') try { dk.scrollIntoView({ block: 'end' }); } catch (e) {}
      if (cb.getAttribute('aria-expanded') !== 'true') cb.click(); else cb.focus();
    });
  }
  /* a painted plate behind a game's start and end cards, where the game has one (the runner: the top of the Casbah stairs, then the bottom) */
  function cardArt(c, G, k) { var a = G.art && G.art[k]; c.stage.classList.toggle('arc-stage--art', !!a); c.stage.style.backgroundImage = a ? 'url(' + BASE + a + Q + ')' : ''; }
  function stamp(parent, G) { var s = mk('span', 'arc-stamp', parent); mk('b', '', s, G.kana).setAttribute('aria-hidden', 'true'); mk('small', '', s, pick(G.gloss)); return s; }

  function startCard(id) {
    var G = GAMES[id], c = cur, r = rec(id);
    c.stage.textContent = ''; c.bar.textContent = '';
    cardArt(c, G, 'start');
    var card = mk('div', 'arc-card arc-card--start', c.stage);
    stamp(card, G);
    var h = mk('h2', 'arc-title', card, pick(G.title)); h.id = 'arc-t-' + id; c.root.setAttribute('aria-labelledby', h.id);
    var def = GAMES[id].def;
    mk('p', 'arc-how', card, def ? pick(def.how) : w('loading'));
    if (def && def.keys) mk('p', 'arc-keys', card, w('keys') + ' : ' + pick(def.keys));
    if (r.best) mk('p', 'arc-best', card, w('best') + ' : ' + r.best);
    toggles(card);
    var row = mk('div', 'arc-row', card);
    var go = btn(row, 'arc-go', w('play'), function () { play(id); });
    btn(row, 'arc-ghost', w('close'), function () { close(); });
    if (is404) homeLink(row); else talkBtn(row);
    if (!def) { go.disabled = true; load(id, function (ok) { if (cur !== c) return; if (ok) startCard(id); else { card.querySelector('.arc-how').textContent = w('fail'); } }); }
    else try { go.focus({ preventScroll: true }); } catch (e) {}
  }

  var loading = {};
  function load(id, cb) {
    if (GAMES[id].def) return cb(true);
    if (loading[id]) { loading[id].push(cb); return; }
    loading[id] = [cb];
    var s = mk('script'); s.src = BASE + GAMES[id].file + Q; s.async = true;
    var done = function (ok) { var l = loading[id]; loading[id] = null; l.forEach(function (f) { f(ok && !!GAMES[id].def); }); };
    s.onload = function () { done(true); }; s.onerror = function () { done(false); };
    d.head.appendChild(s);
  }

  function play(id) {
    var c = cur, G = GAMES[id], def = G.def; if (!c || !def) return;
    audio.ctx(); if (AC && AC.state === 'suspended') AC.resume();
    c.stage.textContent = ''; c.bar.textContent = ''; cardArt(c, G, '');
    cancelAnimationFrame(c.raf); if (c.seq) { c.seq.stop(); c.seq = null; }
    var hud = mk('div', 'arc-hud', c.bar);
    btn(c.bar, 'arc-ghost arc-quit', w('quit'), function () { close(); });
    var sb = btn(c.bar, 'arc-ghost arc-mute', S.m ? '🔇' : '🔊', function () { audio.mute(!S.m); sb.textContent = S.m ? '🔇' : '🔊'; }); talkBtn(c.bar);
    sb.setAttribute('aria-label', w('sound'));
    var ended = false;
    var api = {
      lang: lang(), relaxed: !!S.r, motion: motionOn(), stage: c.stage, audio: audio, NOTE: NOTE, words: function (o) { return pick(o); },
      hud: function (t) { hud.textContent = t; },
      say: function (t) { c.live.textContent = t; },
      kit: function (o) { return kit(c, o || {}); },
      seq: function (bpm, step) { if (c.seq) c.seq.stop(); c.seq = Seq(bpm, step).start(); return c.seq; },
      /* a canvas at a logical size (lw x lh), drawn sharp at any screen size; returns { cv, x, pt(e) -> {x,y} } */
      canvas: function (lw, lh) {
        var cv = mk('canvas', 'arc-cv', c.stage); cv.style.aspectRatio = lw + ' / ' + lh; cv.setAttribute('aria-hidden', 'true');
        var x = cv.getContext('2d'), o = { cv: cv, x: x, w: lw, h: lh };
        var fit = function () { var r = cv.getBoundingClientRect(), k = Math.min(2, W.devicePixelRatio || 1); if (!r.width) return; cv.width = Math.round(r.width * k); cv.height = Math.round(r.width * k * lh / lw); x.setTransform(cv.width / lw, 0, 0, cv.height / lh, 0, 0); x.imageSmoothingEnabled = true; };
        fit(); if (W.ResizeObserver) new ResizeObserver(fit).observe(cv);
        o.pt = function (e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * lw, y: (e.clientY - r.top) / r.height * lh }; };
        return o;
      },
      img: function (name) { var i = new Image(); i.decoding = 'async'; i.src = /^(https?:|\/)/.test(name) ? name : BASE + name + Q; return i; },
      /* the loop: fn(dt seconds, t seconds); stops when the game ends or closes, pauses when the tab is hidden */
      loop: function (fn) {
        var last = 0, t = 0;
        var tick = function (ms) { if (cur !== c || ended) return; var dt = last ? Math.min(0.05, (ms - last) / 1000) : 0; last = ms; if (!d.hidden) { t += dt; fn(dt, t); } c.raf = requestAnimationFrame(tick); };
        c.raf = requestAnimationFrame(tick);
      },
      /* the end: { win, score, label } -> the result card */
      end: function (res) { if (ended || cur !== c) return; ended = true; if (c.seq) { c.seq.stop(); c.seq = null; } setTimeout(function () { if (cur === c) result(id, res || {}); }, res && res.hold != null ? res.hold : 700); },
      root: c.root
    };
    c.inst = def.start(api) || {};
    count(id + '-play');
  }

  /* ---------- the fight HUD (2026-11-30, owner: « jeu de combat » hierarchy, manga-panel drawing) ----------
     Two portraits in slanted ink frames (Yasser on the start side, Kūro on the far side), a lantern meter under Yasser,
     the big count and the combo under Kūro, the run's progress between them, a speech line that also goes to the live
     region, and the « Prêt ? Go ! » card. Faces come from the dock's own sheets (already cached on every page). */
  // Yasser's face is the dock's own sprite (yasser.webp, the de-sticked head rig, 13 frames of 168x160), framed on the face
  // (101 px from x 28, y 29): one Yasser on every screen (2026-12-06). The games' face names map to the nearest rig frame.
  var YF = { base: 0, smug: 6, wide: 10, sour: 5, laugh: 7, tired: 8, grin: 6, side: 4, shock: 10, shy: 12, focus: 12, soft: 9 };
  var yFace = function (f, i) { f.style.backgroundSize = '2162.4% 158.4%'; f.style.backgroundPosition = ((168 * i + 28) / 2083 * 100).toFixed(3) + '% 49.15%'; };
  var KF = { base: 0, shut: 1, ear: 2, squint: 3, wink: 4, wide: 5, hiss: 6 };
  function kit(c, o) {
    var k = mk('div', 'arc-k', c.stage); k.setAttribute('aria-hidden', 'true');
    var side = function (who, name) {
      var s = mk('div', 'arc-k-side arc-k-' + who, k), f = mk('span', 'arc-k-face', s); f.setAttribute('data-who', who);
      f.style.backgroundImage = 'url(' + BASE + '../cast/' + (who === 'y' ? 'yasser' : 'kuro-face') + '.webp' + Q + ')';
      var m = mk('span', 'arc-k-meta', s); mk('b', 'arc-k-name', m, name); return { s: s, f: f, m: m };
    };
    var Y = side('y', 'YASSER'), K = side('k', 'KŪRO');
    var meter = mk('span', 'arc-k-meter', Y.m), cnt = mk('b', 'arc-k-count', K.m, o.count || '0'), lbl = mk('small', 'arc-k-lbl', K.m, o.label || ''), cmb = mk('span', 'arc-k-combo', K.m);
    var mid = mk('div', 'arc-k-mid', k), bar = mk('span', 'arc-k-prog', mid), fill = mk('i', '', bar), pin = mk('em', '', bar);
    var say = mk('p', 'arc-k-say', k), sayT = 0; say.dir = lang() === 'ar' ? 'rtl' : 'ltr'; var sayD = 0, faceT = { y: 0, k: 0 }, rest = { y: 'base', k: 'base' };
    var setF = function (who, n) { var P = who === 'y' ? Y : K, i = (who === 'y' ? YF : KF)[n] || 0, nn = who === 'y' ? 12 : 7;
      if (who === 'y') yFace(P.f, i); else P.f.style.backgroundPosition = (i / (nn - 1) * 100) + '% 0'; P.f.classList.remove('is-hit'); if (motionOn() && n !== rest[who]) { void P.f.offsetWidth; P.f.classList.add('is-hit'); } };
    setF('y', 'base'); setF('k', 'base');
    var api = {
      el: k,
      meter: function (n, max, inf) { meter.textContent = ''; if (inf) { mk('i', 'is-inf', meter, '∞'); return; } for (var i = 0; i < max; i++) mk('i', i < n ? 'is-on' : '', meter); k.classList.toggle('is-low', n === 1 && max > 1); },
      count: function (t) { cnt.textContent = t; if (motionOn()) { cnt.classList.remove('is-pop'); void cnt.offsetWidth; cnt.classList.add('is-pop'); } },
      label: function (t) { lbl.textContent = t; },
      combo: function (n, t) { cmb.textContent = n > 1 ? (t || '×') + n : ''; cmb.classList.toggle('is-hot', n >= 10); },
      prog: function (p, mark) { fill.style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + '%'; pin.style.insetInlineStart = mark == null ? '-99px' : Math.round(mark * 100) + '%'; },
      /* face(who, name, ms): a reaction held for ms, then back to the resting face; face(who, name) sets the resting face */
      face: function (who, n, ms) { clearTimeout(faceT[who]); if (!ms) { rest[who] = n; setF(who, n); return; } setF(who, n); faceT[who] = setTimeout(function () { setF(who, rest[who]); }, ms); },
      /* line(text, who, ms): a short speech line under a portrait, also read by the live region */
      line: function (t, who, ms) { clearTimeout(sayT); say.textContent = t; say.className = 'arc-k-say is-on is-' + (who || 'y'); c.live.textContent = t;
        sayT = setTimeout(function () { say.className = 'arc-k-say'; }, ms || 2600); },
      /* ready(cb): « Prêt ? » then « Go ! », then cb; under reduced motion the card shows once, briefly */
      ready: function (cb) { var r = mk('div', 'arc-k-ready', k), m = motionOn(); r.textContent = w('ready'); c.live.textContent = w('ready');
        setTimeout(function () { r.textContent = w('go'); r.classList.add('is-go'); }, m ? 800 : 300);
        setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); cb && cb(); }, m ? 1300 : 650); }
    };
    return api;
  }

  function result(id, res) {
    var c = cur, G = GAMES[id], r = rec(id), first = false, best = false;
    try { if (c.inst && c.inst.stop) c.inst.stop(); } catch (e) {}
    c.inst = null;
    r.n = (r.n || 0) + 1;
    var sc = Math.max(0, Math.round(res.score || 0));
    if (sc > (r.best || 0)) { r.best = sc; best = true; }
    if (res.win && !r.clear) { r.clear = Date.now(); first = true; }
    save();
    if (res.win) { count(id + '-clear'); try { d.dispatchEvent(new CustomEvent('numidea:arcade', { detail: { id: id, first: first } })); } catch (e) {} }
    c.stage.textContent = ''; c.bar.textContent = '';
    cardArt(c, G, 'end');
    var card = mk('div', 'arc-card arc-card--end' + (res.win ? ' is-win' : ' is-lose'), c.stage);
    stamp(card, G);
    if (res.rank) { var rk = mk('div', 'arc-rank arc-rank--' + res.rank.toLowerCase(), card); mk('small', '', rk, w('rank')); mk('b', '', rk, res.rank); }
    if (res.face) { var rf = mk('span', 'arc-k-face arc-end-face', card); rf.style.backgroundImage = 'url(' + BASE + '../cast/yasser.webp' + Q + ')'; yFace(rf, YF[res.face] || 0); rf.setAttribute('aria-hidden', 'true'); }
    mk('h2', 'arc-title', card, res.win ? (res.title || w('win')) : (res.title || w('lose')));
    if (res.line) mk('p', 'arc-how', card, res.line);
    if (res.stats && res.stats.length) { var dl = mk('dl', 'arc-stats', card); res.stats.forEach(function (st) { var row = mk('div', '', dl); mk('dt', '', row, st[0]); mk('dd', '', row, String(st[1])); }); }
    var sl = mk('p', 'arc-score', card); mk('span', '', sl, (res.label || w('score')) + ' '); mk('b', '', sl, String(sc));
    if (best && r.n > 1) mk('span', 'arc-new', sl, w('newBest'));
    else if (r.best) mk('span', 'arc-old', sl, w('best') + ' ' + r.best);
    if (first) { var p = mk('div', 'arc-prize', card); mk('b', '', p, w('encre')); mk('span', '', p, w('sticker')); }
    else if (res.win && r.clear) mk('p', 'arc-keys', card, w('encreGot'));
    if (res.secret && !r.secret) { r.secret = Date.now(); save(); count(id + '-secret'); var sp = mk('div', 'arc-prize arc-prize--secret', card); mk('b', '', sp, w('secret')); }
    toggles(card);
    var row = mk('div', 'arc-row', card);
    var again = btn(row, 'arc-go', w('again'), function () { play(id); });
    btn(row, 'arc-ghost', w('close'), function () { close(); });
    if (is404) homeLink(row); else talkBtn(row);
    c.live.textContent = card.querySelector('.arc-title').textContent + '. ' + sl.textContent;
    try { again.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- the doors ---------- */
  var glanced = {};
  /* Yasser's eyes turn toward a door on screen once per visit, after the visitor has been still a while (marks.js does the same for the marks) */
  function glanceAt(el, id) {
    if (!W.IntersectionObserver) return;
    var vis = false, still = 0;
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting && es[0].intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] }).observe(el);
    var bump = function () { still = Date.now(); };
    ['pointermove', 'keydown', 'scroll', 'touchstart'].forEach(function (e) { W.addEventListener(e, bump, { passive: true }); });
    bump();
    var iv = setInterval(function () {
      if (glanced[id] || rec(id).seen) { clearInterval(iv); return; }
      if (vis && Date.now() - still > 6000 && W.__castLook) { var ok = W.__castLook(el.getBoundingClientRect()); if (ok !== false) { glanced[id] = 1; clearInterval(iv); } }
    }, 1000);
  }
  function door(el, id, label) {
    el.setAttribute('aria-label', label || (w('door') + ' : ' + pick(GAMES[id].title)));
    el.setAttribute('title', pick(GAMES[id].title));
    el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); el.classList.remove('is-new');
      /* in place when the picture is big enough to play in (a laptop's 404), else over the page */
      var h = el.__arcHost; open(id, { host: h && h.clientWidth >= 480 ? h : null, back: el }); });
    if (!rec(id).seen) el.classList.add('is-new');
    glanceAt(el, id);
    return el;
  }

  function arm() {
    /* 404: Kūro on the road marker; the game plays inside the picture */
    var art = d.querySelector('.e404-art');
    if (art && !art.__arc) {
      art.__arc = 1;
      var b = mk('button', 'arc-door arc-door--404', art); b.type = 'button'; b.__arcHost = art;
      mk('span', 'arc-door-k', b, GAMES.runner.kana.charAt(0));   // the door's 26px seal holds the kanji alone (走): 走る wrapped to two lines there, and its る was a second glyph in a system face on the 404
      door(b, 'runner');
    }
    /* the Scène: a small bug walks along the first client screenshot */
    if (/^\/scene\//.test(PATH)) {
      /* the first screenshot a visitor can actually see (on a phone the page galleries sit in closed drawers) */
      var fig = [].filter.call(d.querySelectorAll('.sh-pgs figure, .gv figure, .sh-mob figure'), function (f) { return !f.closest('details:not([open]),[hidden]') && f.getBoundingClientRect().width > 120 && f.querySelector('img'); })[0];
      if (fig && !fig.__arc) {
        fig.__arc = 1; fig.classList.add('arc-has-bug');
        var bug = mk('button', 'arc-door arc-door--bug', fig); bug.type = 'button';
        mk('i', 'arc-bug', bug).setAttribute('aria-hidden', 'true');
        door(bug, 'debug');
      }
    }
    /* the Studio: a server rack at the foot of the bench (#tech), whose second switch is the hosting the rack stood for
       (its card became that switch on 2026-12-22, and the door went with it) */
    var card = d.querySelector('[data-bench] .st-bench__end');
    if (card && !card.__arc) {
      card.__arc = 1; card.classList.add('arc-has-rack');
      /* last in the foot's row, in the flow: it never covers a word, in any language or width */
      var foot = card;
      var rk = mk('button', 'arc-door arc-door--rack', foot); rk.type = 'button';
      var im = mk('img', '', rk); im.src = BASE + 'rack-s.webp' + Q; im.alt = ''; im.width = 54; im.height = 150; im.loading = 'lazy'; im.decoding = 'async';
      mk('span', 'arc-leds', rk).setAttribute('aria-hidden', 'true');
      door(rk, 'deploy');
    }
    /* the dock: a laser pen beside Kūro (not on the price list or the counter: no game where a client is deciding) */
    /* it goes in with the dock itself (cast.js says numidea:cast-ready once its stage is built), or at once if the dock
       is already there: a pen polled in every 500ms could land after the page had settled, a DOM write the reduced-motion
       watch counts (keys.mjs « hub/ en 390 rm », 2026-11-30) */
    if (!/^\/(tarifs|comptoir)\//.test(PATH)) {
      pen();
      if (!arm.pen) { arm.pen = 1; d.addEventListener('numidea:cast-ready', pen); }
    }
    /* the Librairie's passport: the arcade room, once a first game has been found */
    var pass = d.getElementById('passeport');
    if (pass && !pass.__arc && Object.keys(S.g).some(function (k) { return GAMES[k] && S.g[k].seen; })) { pass.__arc = 1; room(pass); }
  }

  function pen() {
    var st = d.querySelector('.cast-dock .cast-stage');
    if (!st || st.querySelector('.arc-door--laser')) return;
    var lp = d.createElement('button'); lp.type = 'button'; lp.className = 'arc-door arc-door--laser';
    mk('i', 'arc-pen', lp).setAttribute('aria-hidden', 'true');
    lp.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); laser(lp); });
    lp.setAttribute('aria-label', pick(GAMES.laser.title)); lp.setAttribute('title', pick(GAMES.laser.title));
    if (!rec('laser').seen) lp.classList.add('is-new');
    st.appendChild(lp);   /* built whole, then put in: one write */
  }

  /* the laser is a toy over the whole page, not a card: it opens straight away (laser.js), the card shows at its end */
  function laser(pen) {
    if (cur && cur.id === 'laser') { close(); return; }
    var r = rec('laser'); if (!r.seen) { r.seen = Date.now(); save(); count('laser-found'); }
    pen.classList.remove('is-new');
    load('laser', function (ok) { if (ok) GAMES.laser.def.toy({ audio: audio, motion: motionOn(), relaxed: !!S.r, lang: lang(), words: pick, pen: pen,
      done: function (n) { open('laser', { back: pen }); result('laser', { win: n >= 3, score: n, label: pick(GAMES.laser.def.label), line: pick(GAMES.laser.def.endLine) }); } }); });
  }

  function room(pass) {
    var sec = mk('section', 'arc-room');
    sec.setAttribute('aria-labelledby', 'arc-room-h'); sec.setAttribute('dir', lang() === 'ar' ? 'rtl' : 'ltr');
    var h = mk('h3', 'arc-room-h', sec, w('arcade')); h.id = 'arc-room-h';
    mk('p', 'arc-room-d', sec, w('arcadeD'));
    var ul = mk('ul', 'arc-room-l', sec);
    Object.keys(GAMES).forEach(function (id) {
      var G = GAMES[id], r = S.g[id] || {}, li = mk('li', 'arc-tile' + (r.clear ? ' is-clear' : r.seen ? ' is-seen' : ''), ul);
      var k = mk('span', 'arc-tile-k', li, r.seen ? G.kana : '?'); k.setAttribute('aria-hidden', 'true'); if (r.seen) k.title = pick(G.gloss);
      var tx = mk('span', 'arc-tile-t', li);
      if (r.seen) { var a = mk('a', '', tx, pick(G.title)); a.href = G.href; mk('small', '', tx, pick(G.where) + (r.best ? ' · ' + w('best') + ' ' + r.best : '')); }
      else mk('b', '', tx, w('unknown'));
    });
    pass.appendChild(sec);
  }

  W.NumideaArcade = { def: function (id, g) { if (GAMES[id]) GAMES[id].def = g; }, url: function (n) { return BASE + n + Q; }, open: open, close: close, audio: audio, rec: rec, arm: arm };
  /* the doors go in only once arcade.css has arrived: before it, a door is an unstyled button in the flow and
     pushes the picture down (the 404 read a 0.12 layout shift, 2026-11-30); if the sheet fails, no doors */
  function start() { if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', arm); else arm(); }
  css.addEventListener('load', start, { once: true });
  /* the 404 draws its picture after DOMContentLoaded, the Studio's cards are static: one more look once the page has settled */
  W.addEventListener('load', arm);
})();
