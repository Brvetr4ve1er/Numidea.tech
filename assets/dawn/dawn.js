/* ============================================================
   Numidea Labs — the home's dawn studio (2026-11-30).

   The shot: Yasser's studio just before dawn. He has stepped out (his coat
   on the chair, his coffee still steaming). The desk lamp lights a
   half-finished drawing, a homepage sketched in pencil. What moves second:
   Kūro's near ear turns toward the drawer, then he looks back at you. What
   stays still long enough to be noticed: the drawer, open a crack, with a
   glow inside.

   Open it (click, tap, Enter): a card marked with Kūro's lantern, the mark
   he leaves across the site (assets/cast/marks.js, shape "lamp"). Inspect
   it and a comic panel says why it matters: the lantern marks where a light
   is missing. Then « Avant l'aube », one complete loop: the lantern shows up
   on five things in the studio, only one is the card's. A wrong pick tells
   you what was off and moves the sun; three and the day breaks (Yasser
   comes back, the drawing stays unfinished). Find it and the lamp flares,
   the drawing finishes itself: a homepage drawn before anyone pays, which
   is the studio's offer. The studio remembers the ending on this device
   (localStorage numidea-dawn {v:1,end:"lit"|"sun"}) and offers to replay.

   The canvas only paints. Every action is a real <button> placed over the
   painted object, so mouse, touch, keyboard and screen readers take the
   same path; the caption is a live region. Reduced motion (the OS setting
   or the site's own html.motion-off) cuts instead of moving and runs no
   idle animation. Off screen or in a hidden tab the loop stops. If any of
   this fails, the poster <img> in the markup stays and nothing is lost:
   the offer and both contact buttons sit beside the scene in plain HTML.

   The comic panel's text is laid out with Pretext (assets/dawn/pretext.js,
   @chenglou/pretext 1.0.0, MIT, loaded only when the panel opens): each
   line gets the width left beside Kūro's silhouette at that height, and the
   lines reflow while the panel opens. Lines are DOM text (one element per
   line, dir set), never canvas text, so Arabic is shaped by the browser.
   ============================================================ */
(function () {
  'use strict';
  var d = document, W = window, html = d.documentElement;
  var root = d.querySelector('.dawn');
  if (!root || W.__numideaDawn) return; W.__numideaDawn = 1;
  var cv = d.createElement('canvas'); if (!cv.getContext) return;
  var ctx = cv.getContext('2d'); if (!ctx) return;

  var BASE = (function () { var s = d.querySelector('script[src*="assets/dawn/dawn.js"]'); return s ? s.src.replace(/dawn\.js.*$/, '') : 'assets/dawn/'; })();
  var SITE = BASE.replace(/assets\/dawn\/$/, '');
  var lang = (function () { var l = (html.getAttribute('lang') || 'fr').slice(0, 2).toLowerCase(); return l === 'en' || l === 'ar' ? l : 'fr'; })();
  var RTL = html.getAttribute('dir') === 'rtl';
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var still = function () { return (mq && mq.matches) || html.classList.contains('motion-off') || motionOff; };
  var motionOff = false;
  var store = function (k, v) { try { if (v === undefined) return JSON.parse(W.localStorage.getItem(k) || 'null'); W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  var track = function (w) { try { if (W.numideaGame) W.numideaGame(w); } catch (e) {} };

  /* ---------- words (FR first; EN; AR in clear Modern Standard, Kūro never speaks) ---------- */
  var T = {
    fr: {
      intro: 'Il est 5 h. Yasser vient de sortir. <b>Kūro</b> a entendu quelque chose dans le tiroir. <strong>Touchez le tiroir →</strong>',
      drawer: 'Le tiroir entrouvert', kuro: 'Kūro', phone: 'Le téléphone de Yasser', paper: 'Le dessin pas fini',
      open: 'Ouvrir le tiroir', kuroPet: 'Kūro cligne lentement des yeux. Chez un chat, ça veut dire « je t’aime bien ». Ne le répétez pas.',
      paperSay: 'Une page d’accueil, à moitié dessinée. Le haut est encré, le reste attend.',
      phoneSay: 'Le téléphone s’allume : « Une question ? Écrivez-nous, on répond le jour ouvré suivant. »', phoneGo: 'Poser une question',
      opened: 'Une carte, face cachée, nouée à un fil d’or. Au dos, une petite lanterne.', look: 'Retourner la carte',
      card: 'La lanterne de Kūro. Le fil d’or, lui, traverse l’atelier et sort par la fenêtre.', why: 'Pourquoi ce symbole ?', later: 'Plus tard',
      panelCap: 'Pendant ce temps, à 4 h 58',
      panel: 'Yasser fait tout seul : il dessine, il code, il livre, et ne demande jamais d’aide. Chaque nuit, Kūro marque d’une lanterne ce qu’il a laissé en plan. Mais cette carte n’est pas de Kūro. Elle pend au bout d’un fil d’or qui sort par la fenêtre, vers la ville, vers bien plus grand qu’un dessin pas fini. Pour le suivre, trouvez la seule vraie lanterne de l’atelier avant l’aube. Les autres sont des leurres.',
      play: 'Jouer : avant l’aube', gameSay: 'Cinq lanternes dans l’atelier. Une seule est celle de la carte. Touchez un objet pour l’examiner.',
      cardTitle: 'La carte', sun: 'Soleil', sunLeft: ['Plus aucune erreur permise', 'Encore 1 erreur avant l’aube', 'Encore {n} erreurs avant l’aube'],
      obj: { win: 'La vitre', book: 'Le livre rouge', cup: 'La tasse', coat: 'Le manteau', sketch: 'Le croquis au mur' },
      inspect: 'Examiner : {o}', lensT: '{o}', theCard: 'La carte', thisOne: 'Celle-ci', pick: 'C’est celle-ci', back: 'Retour',
      wrong: { lean: 'Raté : sa flamme penche du mauvais côté.', dot: 'Raté : il manque le petit point sous le socle.', base: 'Raté : elle n’a pas de socle.', two: 'Raté : deux détails ne collent pas, la flamme et le point.' },
      sunUp: 'Le ciel pâlit.',
      litT: 'La lampe s’embrase. Le dessin se termine.', litP: 'C’est notre métier : votre page d’accueil, dessinée et construite avant que vous payiez. Avec votre contenu, en 5 jours ouvrés.',
      sunT: 'L’aube. Yasser rentre.', sunP: '« Déjà le matin ? On le finit ensemble. » C’est notre métier : votre page d’accueil, construite avant que vous payiez, en 5 jours ouvrés.',
      yasser: '« Déjà le matin ? On le finit ensemble. »',
      cta: 'Mon Aperçu gratuit', replay: 'Rejouer la nuit', backLit: 'La lampe est restée allumée depuis votre dernière visite. Le dessin est fini.', backSun: 'Il fait jour dans l’atelier depuis votre dernière visite. Le dessin attend toujours.',
      motion: 'Mouvement', sound: 'Son', scene: 'L’atelier de Yasser avant l’aube : une lampe de bureau éclaire un dessin inachevé, Kūro le chat noir est assis à côté d’un tiroir entrouvert.'
    },
    en: {
      intro: 'It is 5 a.m. Yasser just stepped out. <b>Kūro</b> heard something in the drawer. <strong>Tap the drawer →</strong>',
      drawer: 'The half-open drawer', kuro: 'Kūro', phone: 'Yasser’s phone', paper: 'The unfinished drawing',
      open: 'Open the drawer', kuroPet: 'Kūro blinks slowly. In cat, that means “I like you.” Don’t tell anyone.',
      paperSay: 'A homepage, half drawn. The top is inked, the rest is waiting.',
      phoneSay: 'The phone lights up: “A question? Write to us, we reply the next working day.”', phoneGo: 'Ask a question',
      opened: 'A card, face down, tied to a golden thread. On the back, a small lantern.', look: 'Turn the card over',
      card: 'Kūro’s lantern. The golden thread runs across the studio and out of the window.', why: 'Why this symbol?', later: 'Later',
      panelCap: 'Meanwhile, at 4:58',
      panel: 'Yasser does everything alone: he draws, he codes, he ships, and never asks for help. Every night, Kūro marks with a lantern whatever he left unfinished. But this card isn’t Kūro’s. It hangs from a golden thread that runs out of the window, toward the city, toward something far bigger than an unfinished drawing. To follow it, find the one real lantern in the studio before dawn. The others are decoys.',
      play: 'Play: before dawn', gameSay: 'Five lanterns in the studio. Only one matches the card. Tap an object to inspect it.',
      cardTitle: 'The card', sun: 'Sun', sunLeft: ['No mistakes left', '1 mistake left before dawn', '{n} mistakes left before dawn'],
      obj: { win: 'The window', book: 'The red book', cup: 'The cup', coat: 'The coat', sketch: 'The sketch on the wall' },
      inspect: 'Inspect: {o}', lensT: '{o}', theCard: 'The card', thisOne: 'This one', pick: 'This is the one', back: 'Back',
      wrong: { lean: 'Wrong: its flame leans the other way.', dot: 'Wrong: the little dot under the base is missing.', base: 'Wrong: it has no base.', two: 'Wrong: two details are off, the flame and the dot.' },
      sunUp: 'The sky turns pale.',
      litT: 'The lamp flares. The drawing finishes itself.', litP: 'That is what we do: your homepage, designed and built before you pay. With your content, in 5 working days.',
      sunT: 'Dawn. Yasser is back.', sunP: '“Morning already? We’ll finish it together.” That is what we do: your homepage, built before you pay, in 5 working days.',
      yasser: '“Morning already? We’ll finish it together.”',
      cta: 'My free Preview', replay: 'Replay the night', backLit: 'The lamp has stayed on since your last visit. The drawing is finished.', backSun: 'It has been daylight in the studio since your last visit. The drawing is still waiting.',
      motion: 'Motion', sound: 'Sound', scene: 'Yasser’s studio before dawn: a desk lamp lights an unfinished drawing, Kūro the black cat sits beside a half-open drawer.'
    },
    ar: {
      intro: 'الساعة الخامسة فجرًا. خرج ياسر للتو. سمع <b>كورو</b> شيئًا في الدرج. <strong>المس الدرج ←</strong>',
      drawer: 'الدرج المفتوح قليلًا', kuro: 'كورو', phone: 'هاتف ياسر', paper: 'الرسم غير المكتمل',
      open: 'افتح الدرج', kuroPet: 'يرمش كورو ببطء. عند القطط، هذا يعني «أنا أحبك». لا تخبر أحدًا.',
      paperSay: 'صفحة رئيسية مرسومة إلى النصف. الأعلى بالحبر، والباقي ينتظر.',
      phoneSay: 'يضيء الهاتف: «عندك سؤال؟ راسلنا، نرد في يوم العمل التالي.»', phoneGo: 'اطرح سؤالًا',
      opened: 'بطاقة مقلوبة على وجهها، مربوطة بخيط ذهبي. على ظهرها فانوس صغير.', look: 'اقلب البطاقة',
      card: 'فانوس كورو. أما الخيط الذهبي فيعبر الورشة ويخرج من النافذة.', why: 'لماذا هذا الرمز؟', later: 'لاحقًا',
      panelCap: 'في هذه الأثناء، الساعة 4:58',
      panel: 'ياسر يفعل كل شيء وحده: يرسم، يبرمج، يسلّم، ولا يطلب المساعدة أبدًا. كل ليلة يضع كورو فانوسًا على ما تركه ناقصًا. لكن هذه البطاقة ليست من كورو. إنها معلّقة بخيط ذهبي يخرج من النافذة نحو المدينة، نحو شيء أكبر بكثير من رسم لم يكتمل. لتتبعه، جد الفانوس الحقيقي الوحيد في الورشة قبل الفجر. الباقي خدع.',
      play: 'العب: قبل الفجر', gameSay: 'خمسة فوانيس في الورشة. واحد فقط يطابق البطاقة. المس شيئًا لتفحصه.',
      cardTitle: 'البطاقة', sun: 'الشمس', sunLeft: ['لم يبق أي خطأ مسموح', 'بقي خطأ واحد قبل الفجر', 'بقي خطآن قبل الفجر', 'بقيت {n} أخطاء قبل الفجر'],
      obj: { win: 'زجاج النافذة', book: 'الكتاب الأحمر', cup: 'الفنجان', coat: 'المعطف', sketch: 'الرسم على الحائط' },
      inspect: 'افحص: {o}', lensT: '{o}', theCard: 'البطاقة', thisOne: 'هذا', pick: 'هذا هو', back: 'رجوع',
      wrong: { lean: 'خطأ: لهبه يميل إلى الجهة الأخرى.', dot: 'خطأ: تنقصه النقطة الصغيرة تحت القاعدة.', base: 'خطأ: ليست له قاعدة.', two: 'خطأ: تفصيلان لا يطابقان، اللهب والنقطة.' },
      sunUp: 'السماء تشحب.',
      litT: 'يشتعل المصباح. يكتمل الرسم.', litP: 'هذه مهنتنا: صفحتك الرئيسية، مصممة ومبنية قبل أن تدفع. بمحتواك، في 5 أيام عمل.',
      sunT: 'الفجر. عاد ياسر.', sunP: '«الصباح بالفعل؟ نكمله معًا.» هذه مهنتنا: صفحتك الرئيسية، مبنية قبل أن تدفع، في 5 أيام عمل.',
      yasser: '«الصباح بالفعل؟ نكمله معًا.»',
      cta: 'معاينتي المجانية', replay: 'أعد الليلة', backLit: 'بقي المصباح مضاءً منذ زيارتك الأخيرة. الرسم مكتمل.', backSun: 'الورشة في ضوء النهار منذ زيارتك الأخيرة. الرسم ما زال ينتظر.',
      motion: 'الحركة', sound: 'الصوت', scene: 'ورشة ياسر قبل الفجر: مصباح مكتب يضيء رسمًا غير مكتمل، وكورو القط الأسود جالس قرب درج مفتوح قليلًا.'
    }
  }[lang];
  var left = function (n) { var a = T.sunLeft; return fmt(a[Math.min(n, a.length - 1)], { n: n }); };
  var fmt = function (s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); };

  /* ---------- the world: 1400 x 1000 units, painted back to front ---------- */
  var WW = 1400, WH = 1000;
  var C = { night: '#0F1E30', night2: '#1A2D45', wall: '#1d1b22', wall2: '#26222a', wood: '#6E4B33', wood2: '#4E3524', wood3: '#3a281c', cream: '#F3ECE1', kraft: '#D8CBB8', ink: '#211E1B', red: '#A34135', redDeep: '#7E2F26', amber: '#F0B05A', brass: '#D2B26A', teal: '#236660', pencil: '#8f8578' };
  var K = { body: [4, 4, 315, 406, 53, 157], head: [323, 4, 153, 143, 217, 85], earR: [480, 4, 59, 67, 301, 53], earL: [543, 4, 72, 88, 220, 57] };
  var KS = 0.68, KX = 1040, KY = 668;               // Kūro's scale and where his source (0,0) sits: feet on the desk
  var DESK = 668, FRONT = 700;                     // desk top's front edge, the front face starts below it
  var DRAWER = { x: 900, y: 730, w: 300, h: 110 };
  var PAPER = [[560, 586], [830, 574], [858, 682], [530, 694]];  // a sheet lying on the desk, seen from above the front
  var LAMP = { bx: 450, by: 652, jx: 500, jy: 380, sx: 610, sy: 372 };

  /* the lantern from assets/cast/marks.js, plus the details the game compares */
  var MARK_BODY = new Path2D('M11 8h10v14H11z'), MARK_TOP = new Path2D('M13 4h6l2 4H11z'), MARK_BASE = new Path2D('M9 22h14v4H9z');
  var FLAME = new Path2D('M16 12c2 2 2 4 2 5a2 2 0 0 1-4 0c0-1 0-3 2-5z');
  var TRUE_MARK = { lean: -1, dot: 1, base: 1 };
  function paintMark(c, m, glow) {
    c.save();
    c.fillStyle = glow ? C.amber : C.ink;
    c.fill(MARK_TOP); c.fill(MARK_BODY, 'nonzero'); if (m.base) c.fill(MARK_BASE);
    c.fillStyle = glow ? '#fff3d6' : C.kraft;
    c.save(); c.translate(16, 18); c.rotate(m.lean * 0.62); c.translate(-16, -18); c.fill(FLAME); c.restore();
    if (m.dot) { c.fillStyle = glow ? C.amber : C.ink; c.beginPath(); c.arc(16, 29.6, 1.6, 0, 7); c.fill(); }
    c.restore();
  }
  function markSVG(m) {
    var f = 'rotate(' + (m.lean * 36) + ' 16 18)';
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M13 4h6l2 4H11zM11 8h10v14H11z"/>' + (m.base ? '<path d="M9 22h14v4H9z"/>' : '') +
      '<path transform="' + f + '" style="fill:#D8CBB8" d="M16 12c2 2 2 4 2 5a2 2 0 0 1-4 0c0-1 0-3 2-5z"/>' + (m.dot ? '<circle cx="16" cy="29.6" r="1.6"/>' : '') + '</svg>';
  }

  /* the five places the lantern can turn up, each a world point and how big the mark is painted there */
  var SPOTS = {
    win: { x: 200, y: 240, s: 1.4, hit: [140, 180, 120, 130] },
    book: { x: 1103, y: 228, s: 1.0, hit: [1080, 170, 50, 120] },
    cup: { x: 872, y: 634, s: 1.0, hit: [835, 576, 80, 100] },
    coat: { x: 405, y: 876, s: 1.0, hit: [350, 820, 110, 110] },
    sketch: { x: 750, y: 300, s: 1.1, hit: [690, 185, 120, 150] }
  };
  var ORDER = ['win', 'sketch', 'book', 'cup', 'coat'];

  /* ---------- state ---------- */
  var saved = store('numidea-dawn'); if (!saved || saved.v !== 1) saved = { v: 1 };
  var S = {
    beat: 'intro', t: 0, beatT: 0,
    ear: 0, look: 0, blink: 0, tilt: 0, earFlat: 0,
    drawer: 0, card: 0, cardFlip: 0,
    dawn: 0, dawnTo: 0, sunHits: 0,
    lit: saved.end === 'lit' ? 1 : 0, ink: saved.end === 'lit' ? 1 : 0, yasser: saved.end === 'sun' ? 1 : 0,
    marks: null, found: null,
    cam: { x: 760, y: 560, z: 1 }, camTo: { x: 760, y: 560, z: 1 }
  };
  if (saved.end === 'sun') { S.dawn = S.dawnTo = 1; }
  if (saved.end) { S.drawer = 1; S.ear = 0; S.look = 1; if (saved.end === 'lit') S.blink = 1; }   // after a lit night Kūro sleeps

  /* ---------- DOM: canvas, buttons, caption, overlays ---------- */
  root.setAttribute('data-cast-stage', '');
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', T.scene);
  root.insertBefore(cv, root.firstChild ? root.firstChild.nextSibling : null);
  var hot = el('div', 'dawn__hot'); root.appendChild(hot);
  var say = el('div', 'dawn__say'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite'); root.appendChild(say);
  var ctl = el('div', 'dawn__ctl'); root.appendChild(ctl);
  var hud = el('div', 'dawn__hud'); hud.hidden = true; root.appendChild(hud);
  var loupe = el('div', 'dawn__loupe'); loupe.hidden = true; loupe.setAttribute('role', 'dialog'); loupe.setAttribute('aria-modal', 'false'); root.appendChild(loupe);
  var panel = el('div', 'dawn__panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); root.appendChild(panel);
  var end = el('div', 'dawn__end'); end.hidden = true; end.setAttribute('role', 'dialog'); root.appendChild(end);

  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function btn(label, cls, fn) { var b = el('button', 'dawn__btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function caption(htmlText, actions) {
    say.innerHTML = htmlText;   // our own strings only (T above), never visitor or fetched text
    if (actions && actions.length) { var a = el('div', 'dawn__act'); actions.forEach(function (x) { a.appendChild(x); }); say.appendChild(a); }
    capFit();
  }
  var strip = W.matchMedia ? W.matchMedia('(max-width: 599.98px)') : null;
  function capFit() {
    var h = strip && strip.matches && say.textContent ? say.offsetHeight : 0;
    if (h !== capFit.h) { capFit.h = h; root.style.setProperty('--cap', h + 'px'); if (cw) resize(); }
  }

  var ICON = {
    motion: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>',
    sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>'
  };
  var bMotion = el('button'); bMotion.type = 'button'; bMotion.setAttribute('aria-label', T.motion); bMotion.setAttribute('aria-pressed', 'true');
  var bSound = el('button'); bSound.type = 'button'; bSound.setAttribute('aria-label', T.sound);
  ctl.append(bMotion, bSound);
  function syncCtl() {
    bMotion.innerHTML = still() ? ICON.play : ICON.motion; bMotion.setAttribute('aria-pressed', String(!still()));
    bSound.innerHTML = ICON.sound; bSound.setAttribute('aria-pressed', String(soundOn()));
  }
  bMotion.addEventListener('click', function () { motionOff = !motionOff; syncCtl(); kick(); });
  bSound.addEventListener('click', function () { try { W.localStorage.setItem('numidea-sound', soundOn() ? 'off' : 'on'); } catch (e) {} syncCtl(); if (soundOn()) sfx('tick'); });

  /* ---------- sound: tiny WebAudio synth, only when the site's sound is on ---------- */
  var ac = null;
  function soundOn() { try { return W.localStorage.getItem('numidea-sound') === 'on'; } catch (e) { return false; } }
  function sfx(kind) {
    var AC = W.AudioContext || W.webkitAudioContext; if (!soundOn() || !AC) return;
    try {
      ac = ac || new AC(); var t0 = ac.currentTime + 0.01, g = ac.createGain(); g.connect(ac.destination);
      var tone = function (f, at, dur, type, vol) { var o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0 + at); var v = ac.createGain(); v.gain.setValueAtTime(0, t0 + at); v.gain.linearRampToValueAtTime(vol || 0.12, t0 + at + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur); o.connect(v); v.connect(g); o.start(t0 + at); o.stop(t0 + at + dur + 0.02); };
      if (kind === 'drawer') { tone(90, 0, 0.25, 'sawtooth', 0.05); tone(70, 0.08, 0.3, 'triangle', 0.08); }
      else if (kind === 'card') { tone(880, 0, 0.18); tone(1320, 0.06, 0.22); }
      else if (kind === 'wrong') { tone(220, 0, 0.25, 'triangle'); tone(165, 0.12, 0.3, 'triangle'); }
      else if (kind === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, i * 0.09, 0.4); }); }
      else if (kind === 'bird') { tone(2400, 0, 0.08); tone(2900, 0.1, 0.07); tone(2600, 0.2, 0.09); }
      else tone(660, 0, 0.08);
    } catch (e) {}
  }

  /* ---------- assets ---------- */
  var IMG = {};
  function load(name, src) { return new Promise(function (ok) { var i = new Image(); i.decoding = 'async'; i.onload = function () { IMG[name] = i; ok(); }; i.onerror = function () { ok(); }; i.src = src; }); }

  /* ---------- camera ---------- */
  var cw = 0, ch = 0, dpr = 1, sc = 1;
  function fitScale(z) {
    // cover the stage while there is a scene to look at; in the game, keep the whole studio's width
    var cover = Math.max(cw / WW, ch / WH);
    var widthFit = cw / WW;
    var base = S.beat === 'game' || S.beat === 'lens' || S.beat === 'end' && S.camName === 'wide' ? Math.min(cover, cw / 1240) : cover;
    return base * z;
  }
  function clampCam(c, s) {
    var hw = cw / 2 / s, hh = ch / 2 / s;
    var x = hw * 2 >= WW ? WW / 2 : Math.min(WW - hw, Math.max(hw, c.x));
    var y = hh * 2 >= WH ? WH / 2 + (hh * 2 - WH) * 0.0 : Math.min(WH - hh, Math.max(hh, c.y));
    return { x: x, y: y };
  }
  function toScreen(x, y) { var p = clampCam(S.cam, sc); return [(x - p.x) * sc + cw / 2, (y - p.y) * sc + ch / 2]; }
  function shot(name) {
    var narrow = cw / ch < 1.15;
    var map = {
      wide: { x: 760, y: 540, z: 1 },
      kuro: narrow ? { x: 820, y: 560, z: 1.12 } : { x: 790, y: 540, z: 1.08 },
      drawer: { x: 1000, y: 660, z: narrow ? 1.3 : 1.4 },
      card: { x: 1020, y: 620, z: narrow ? 1.4 : 1.5 },
      game: { x: 700, y: 500, z: 1 },
      paper: { x: 800, y: 590, z: narrow ? 1.2 : 1.3 }
    };
    S.camTo = map[name] || map.wide;
    // a tall, thin stage (a 1024 laptop's half column): slide the first shot right so the drawer stays whole
    if (name === 'kuro' && cw && ch) { var hw = cw / 2 / (Math.max(cw / WW, ch / WH) * S.camTo.z); S.camTo = { x: Math.max(S.camTo.x, DRAWER.x + DRAWER.w + 18 - hw), y: S.camTo.y, z: S.camTo.z }; }
    if (still()) S.cam = { x: S.camTo.x, y: S.camTo.y, z: S.camTo.z };
  }

  function resize() {
    var r = cv.getBoundingClientRect();
    cw = Math.max(1, Math.round(r.width)); ch = Math.max(1, Math.round(r.height));
    dpr = Math.min(2, W.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    shot(S.camName || 'kuro'); S.cam = { x: S.camTo.x, y: S.camTo.y, z: S.camTo.z };
    if (S.beat === 'panel' && flow.ready) flow.layout();
    kick();
  }

  /* ---------- painting ---------- */
  var grain = null, wallTex = null, woodTex = null;
  function makeTextures() {
    var n = d.createElement('canvas'); n.width = n.height = 128; var g = n.getContext('2d'); var id = g.createImageData(128, 128);
    for (var i = 0; i < id.data.length; i += 4) { var v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 14; }
    g.putImageData(id, 0, 0); grain = ctx.createPattern(n, 'repeat');
    var w = d.createElement('canvas'); w.width = 256; w.height = 256; g = w.getContext('2d');
    g.fillStyle = C.wall; g.fillRect(0, 0, 256, 256);
    for (i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,240,220,' + (Math.random() * 0.025) + ')'; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 1 + Math.random() * 3); }
    wallTex = ctx.createPattern(w, 'repeat');
    var o = d.createElement('canvas'); o.width = 512; o.height = 64; g = o.getContext('2d');
    g.fillStyle = C.wood; g.fillRect(0, 0, 512, 64);
    for (i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,24,14,' + (0.12 + Math.random() * 0.18) + ')'; g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); var y = Math.random() * 64; g.moveTo(0, y); for (var x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3); g.stroke(); }
    woodTex = ctx.createPattern(o, 'repeat');
  }
  var mix = function (a, b, t) { return a + (b - a) * t; };
  function hexRGB(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function lerpCol(a, b, t) { var A = hexRGB(a), B = hexRGB(b); return 'rgb(' + Math.round(mix(A[0], B[0], t)) + ',' + Math.round(mix(A[1], B[1], t)) + ',' + Math.round(mix(A[2], B[2], t)) + ')'; }
  function skyAt(t) {
    // night -> violet before dawn -> warm morning
    var top = t < .5 ? lerpCol('#0b1626', '#2a2a52', t * 2) : lerpCol('#2a2a52', '#7fa6c9', (t - .5) * 2);
    var mid = t < .5 ? lerpCol('#13243a', '#5a3d64', t * 2) : lerpCol('#5a3d64', '#f2c39a', (t - .5) * 2);
    var low = t < .5 ? lerpCol('#1a2d45', '#c0684e', t * 2) : lerpCol('#c0684e', '#ffe2b8', (t - .5) * 2);
    return [top, mid, low];
  }

  function paint(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc = fitScale(S.cam.z);
    var p = clampCam(S.cam, sc);
    ctx.fillStyle = C.wall; ctx.fillRect(0, 0, cw, ch);
    ctx.save();
    ctx.translate(cw / 2, ch / 2); ctx.scale(sc, sc); ctx.translate(-p.x, -p.y);
    var t = now / 1000, dawn = S.dawn;

    // wall (extends past the world so a wide camera never shows an edge)
    ctx.fillStyle = wallTex || C.wall; ctx.fillRect(-600, -400, WW + 1200, DESK + 400);
    // the window and the sky
    var wx = 110, wy = 100, ww = 340, wh = 400;
    var sky = skyAt(dawn), g = ctx.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, sky[0]); g.addColorStop(.6, sky[1]); g.addColorStop(1, sky[2]);
    ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
    if (dawn < .7) { ctx.fillStyle = 'rgba(255,248,230,' + (0.8 * (1 - dawn / .7)) + ')'; for (var i = 0; i < 26; i++) { var sx = wx + ((i * 97) % ww), sy = wy + ((i * 53) % (wh * .55)); var tw = .5 + .5 * Math.sin(t * 1.3 + i); ctx.fillRect(sx, sy, 2, 2 * tw + .5); } }
    if (IMG.sky) { ctx.save(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip(); var sw = ww * 2.6, shh = sw * IMG.sky.height / IMG.sky.width; ctx.filter = 'brightness(' + mix(.55, .9, dawn) + ')'; ctx.drawImage(IMG.sky, wx - 260, wy + wh - shh + 6, sw, shh); ctx.filter = 'none'; ctx.restore(); }
    if (dawn > .55) { var sun = ctx.createRadialGradient(wx + ww * .7, wy + wh, 0, wx + ww * .7, wy + wh, 260); sun.addColorStop(0, 'rgba(255,226,184,' + ((dawn - .55) * 1.6) + ')'); sun.addColorStop(1, 'rgba(255,226,184,0)'); ctx.fillStyle = sun; ctx.fillRect(wx, wy, ww, wh); }
    // frame + mullions
    ctx.strokeStyle = C.wood3; ctx.lineWidth = 18; ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh * .42); ctx.lineTo(wx + ww, wy + wh * .42); ctx.stroke();
    ctx.fillStyle = C.wood2; ctx.fillRect(wx - 26, wy + wh + 6, ww + 52, 18);

    // pinned sketches between the window and the shelf
    pinned(520, 150, 150, 190, -0.05, 'site');
    pinned(690, 185, 120, 150, 0.06, 'kuro');
    pinned(830, 150, 120, 104, -0.03, 'grid');
    // the shelf and its books
    ctx.fillStyle = C.wood2; ctx.fillRect(960, 292, 360, 16); ctx.fillStyle = C.wood3; ctx.fillRect(960, 308, 360, 6);
    var books = [[972, 34, 110, C.teal], [1008, 26, 96, C.kraft], [1036, 40, 120, '#3b332c'], [1078, 50, 124, C.red], [1130, 30, 100, C.brass], [1162, 24, 88, C.night2], [1190, 36, 116, C.redDeep], [1230, 28, 96, C.kraft]];
    books.forEach(function (b) { ctx.fillStyle = b[3]; ctx.fillRect(b[0], 292 - b[2], b[1] - 3, b[2]); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(b[0] + b[1] - 9, 292 - b[2], 6, b[2]); });
    ctx.save(); ctx.translate(1262, 292); ctx.rotate(.32); ctx.fillStyle = C.teal; ctx.fillRect(0, -92, 26, 92); ctx.restore();

    // ambient: the room warms as day comes
    // Yasser comes back at sunrise: he steps in behind the desk, by the window
    if (S.yasser > 0 && IMG.yasser) { ctx.save(); var yx = mix(-260, 150, ease(S.yasser)); ctx.globalAlpha = Math.min(1, S.yasser * 2); ctx.drawImage(IMG.yasser, yx, 250, 400, 400 * IMG.yasser.height / IMG.yasser.width); ctx.restore(); }
    // the desk: top, front, drawer
    var dg = ctx.createLinearGradient(0, 520, 0, FRONT);
    dg.addColorStop(0, C.wood2); dg.addColorStop(1, C.wood);
    ctx.fillStyle = dg; ctx.beginPath(); ctx.moveTo(-600, 560); ctx.lineTo(WW + 600, 560); ctx.lineTo(WW + 600, FRONT); ctx.lineTo(-600, FRONT); ctx.fill();
    if (woodTex) { ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = woodTex; ctx.fillRect(-600, 560, WW + 1200, FRONT - 560); ctx.restore(); }
    ctx.fillStyle = C.wood3; ctx.fillRect(-600, FRONT - 6, WW + 1200, 10);
    ctx.fillStyle = C.wood2; ctx.fillRect(-600, FRONT + 4, WW + 1200, WH - FRONT + 400);
    if (woodTex) { ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = woodTex; ctx.fillRect(-600, FRONT + 4, WW + 1200, WH - FRONT + 400); ctx.restore(); }
    drawer(t);

    // the chair and the coat (bottom-start, foreground left)
    coat();
    // the paper and its drawing
    paperDrawing(t);
    // coffee
    cup(t);
    // the phone, face down; lights up on a tap
    phone(t);
    // the lamp and its light
    lamp(t);
    // Kūro
    kuro(t);
    // the lanterns of the game
    if (S.marks) ORDER.forEach(function (k) { var sp = SPOTS[k], ms = Math.max(sp.s, 24 / (34 * sc)); ctx.save(); ctx.translate(sp.x - 16 * ms, sp.y - 16 * ms); ctx.scale(ms, ms); ctx.globalAlpha = S.found && S.found !== k ? .35 : 1; ctx.fillStyle = 'rgba(243,236,225,.9)'; ctx.beginPath(); ctx.arc(16, 17, 17, 0, 7); ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke(); paintMark(ctx, S.marks[k], S.found === k); ctx.restore(); });
    // the golden thread: tied to the card, out of the drawer, across the desk, out through the window
    if (S.drawer > .05) goldThread(t);
    // the card, out of the drawer
    if (S.card > 0) cardInAir(t);

    ctx.restore();

    // light and air over everything: night tint, lamp bloom, dust, grain, vignette
    var night = (1 - S.dawn) * (S.lit ? .25 : .42);
    ctx.fillStyle = 'rgba(10,20,40,' + night + ')'; ctx.fillRect(0, 0, cw, ch);
    var L = toScreen(LAMP.sx + 40, LAMP.sy + 60), lr = (380 + 160 * S.lit) * sc;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var flick = still() ? 1 : .94 + .06 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
    var lg = ctx.createRadialGradient(L[0], L[1] + 120 * sc, 10 * sc, L[0], L[1] + 120 * sc, lr);
    lg.addColorStop(0, 'rgba(240,176,90,' + (.32 * flick + .2 * S.lit) + ')'); lg.addColorStop(.5, 'rgba(240,150,70,' + (.1 * flick) + ')'); lg.addColorStop(1, 'rgba(240,150,70,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, cw, ch);
    if (S.drawer > .05 && !S.lit) { var D = toScreen(DRAWER.x + DRAWER.w / 2, DRAWER.y + 10); var pulse = still() ? .5 : .5 + .5 * Math.sin(t * 2.4); var dg2 = ctx.createRadialGradient(D[0], D[1], 0, D[0], D[1], 160 * sc); dg2.addColorStop(0, 'rgba(240,176,90,' + (.25 + .2 * pulse) * Math.min(1, S.drawer * 3) * (1 - S.card) + ')'); dg2.addColorStop(1, 'rgba(240,176,90,0)'); ctx.fillStyle = dg2; ctx.fillRect(0, 0, cw, ch); }
    else if (S.drawer <= .05) { var D2 = toScreen(DRAWER.x + DRAWER.w / 2, DRAWER.y + 2); var p2 = still() ? .6 : .5 + .5 * Math.sin(t * 2.4); ctx.fillStyle = 'rgba(240,176,90,' + (.35 + .35 * p2) + ')'; ctx.fillRect(D2[0] - DRAWER.w * .42 * sc, D2[1] - 2 * sc, DRAWER.w * .84 * sc, Math.max(1.5, 3 * sc)); }
    if (S.dawn > .4) { var sunL = toScreen(330, 300); var sg = ctx.createRadialGradient(sunL[0], sunL[1], 0, sunL[0], sunL[1], 900 * sc); sg.addColorStop(0, 'rgba(255,214,170,' + (S.dawn - .4) * .5 + ')'); sg.addColorStop(1, 'rgba(255,214,170,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, cw, ch); }
    ctx.restore();
    if (!still()) dust(t);
    if (grain) { ctx.fillStyle = grain; ctx.fillRect(0, 0, cw, ch); }
    var vg = ctx.createRadialGradient(cw * .55, ch * .5, Math.min(cw, ch) * .3, cw * .55, ch * .5, Math.max(cw, ch) * .8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,8,14,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
  }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function back(x) { x = Math.max(0, Math.min(1, x)); var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function pinned(x, y, w, h, r, kind) {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(r);
    ctx.fillStyle = C.kraft; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2 + 4, h / 2, w - 4, 4);
    ctx.strokeStyle = C.ink; ctx.globalAlpha = .55; ctx.lineWidth = 2.2; ctx.beginPath();
    if (kind === 'site') { ctx.rect(-w / 2 + 12, -h / 2 + 14, w - 24, 14); ctx.moveTo(-w / 2 + 12, -h / 2 + 46); ctx.lineTo(w / 2 - 30, -h / 2 + 46); ctx.moveTo(-w / 2 + 12, -h / 2 + 60); ctx.lineTo(w / 2 - 50, -h / 2 + 60); ctx.rect(-w / 2 + 12, -h / 2 + 78, w - 24, 60); ctx.moveTo(-w / 2 + 12, -h / 2 + 78); ctx.lineTo(w / 2 - 12, -h / 2 + 138); ctx.moveTo(w / 2 - 12, -h / 2 + 78); ctx.lineTo(-w / 2 + 12, -h / 2 + 138); }
    else if (kind === 'kuro') { ctx.moveTo(-30, 30); ctx.quadraticCurveTo(-34, -20, -18, -34); ctx.lineTo(-10, -50); ctx.lineTo(-2, -34); ctx.lineTo(10, -34); ctx.lineTo(18, -50); ctx.lineTo(24, -30); ctx.quadraticCurveTo(38, 0, 30, 30); ctx.closePath(); ctx.moveTo(30, 30); ctx.quadraticCurveTo(50, 40, 44, 10); }
    else { for (var i = -2; i <= 2; i++) { ctx.moveTo(i * 22, -h / 2 + 10); ctx.lineTo(i * 22, h / 2 - 10); ctx.moveTo(-w / 2 + 10, i * 18); ctx.lineTo(w / 2 - 10, i * 18); } }
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(243,236,225,.55)'; ctx.save(); ctx.rotate(-.2); ctx.fillRect(-18, -h / 2 - 8, 36, 14); ctx.restore();
    ctx.restore();
  }

  function drawer(t) {
    var o = ease(S.drawer), x = DRAWER.x, y = DRAWER.y, w = DRAWER.w, h = DRAWER.h;
    // the inside, visible as the front comes toward us
    if (o > 0) {
      ctx.fillStyle = '#1a120c'; ctx.fillRect(x + 8, y - 4, w - 16, 26 * o + 4);
      ctx.fillStyle = C.wood3; ctx.fillRect(x - 6 * o, y + 22 * o, w + 12 * o, 8);
    }
    var fy = y + 30 * o, grow = 1 + .06 * o;
    ctx.save(); ctx.translate(x + w / 2, fy + h / 2); ctx.scale(grow, grow);
    ctx.fillStyle = C.wood; ctx.fillRect(-w / 2, -h / 2, w, h);
    if (woodTex) { ctx.save(); ctx.globalAlpha = .5; ctx.fillStyle = woodTex; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore(); }
    ctx.strokeStyle = C.wood3; ctx.lineWidth = 6; ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
    ctx.fillStyle = C.brass; ctx.fillRect(-36, -6, 72, 12); ctx.fillStyle = 'rgba(255,240,200,.5)'; ctx.fillRect(-36, -6, 72, 3);
    ctx.restore();
    // a second drawer, closed, for scale
    ctx.fillStyle = C.wood; ctx.fillRect(x, y + h + 34, w, h); ctx.strokeStyle = C.wood3; ctx.lineWidth = 6; ctx.strokeRect(x + 3, y + h + 37, w - 6, h - 6);
    ctx.fillStyle = C.brass; ctx.fillRect(x + w / 2 - 36, y + h + 34 + h / 2 - 6, 72, 12);
  }

  function coat() {
    ctx.save(); ctx.translate(140, 30);
    // the chair: two posts and a curved top rail, in front of the desk
    ctx.fillStyle = '#2a1d14'; ctx.fillRect(30, 610, 20, 420); ctx.fillRect(250, 610, 20, 420);
    ctx.beginPath(); ctx.moveTo(18, 600); ctx.quadraticCurveTo(160, 570, 282, 600); ctx.lineTo(282, 628); ctx.quadraticCurveTo(160, 600, 18, 628); ctx.closePath(); ctx.fill();
    // the cream coat thrown over the rail: the back panel, the collar, one sleeve hanging with its red patch (canon)
    ctx.fillStyle = C.cream;
    ctx.beginPath(); ctx.moveTo(40, 596); ctx.quadraticCurveTo(150, 562, 262, 598); ctx.quadraticCurveTo(268, 700, 246, 820); ctx.quadraticCurveTo(170, 846, 96, 826); ctx.quadraticCurveTo(52, 720, 40, 596); ctx.fill();
    ctx.fillStyle = '#e4dacb'; ctx.beginPath(); ctx.moveTo(70, 590); ctx.quadraticCurveTo(150, 566, 232, 592); ctx.lineTo(214, 626); ctx.quadraticCurveTo(150, 606, 88, 626); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.cream; ctx.beginPath(); ctx.moveTo(214, 610); ctx.quadraticCurveTo(262, 660, 258, 760); ctx.lineTo(300, 904); ctx.lineTo(252, 916); ctx.quadraticCurveTo(220, 800, 196, 700); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.red; ctx.save(); ctx.translate(268, 850); ctx.rotate(-.3); ctx.fillRect(-30, -36, 56, 64); ctx.restore();
    ctx.strokeStyle = 'rgba(33,30,27,.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(150, 600); ctx.quadraticCurveTo(140, 720, 160, 836); ctx.moveTo(100, 650); ctx.quadraticCurveTo(110, 740, 104, 820); ctx.moveTo(226, 640); ctx.quadraticCurveTo(250, 720, 268, 800); ctx.stroke();
    ctx.fillStyle = C.ink; [[150, 660], [150, 720], [150, 780]].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, 7); ctx.fill(); });
    ctx.restore();
  }

  /* the drawing: a homepage in pencil, the top already inked; S.ink 0..1 inks the rest stroke by stroke */
  var SKETCH = [
    { ink: 1, p: [[.06, .08], [.94, .08], [.94, .16], [.06, .16], [.06, .08]] },
    { ink: 1, p: [[.1, .26], [.62, .26]] }, { ink: 1, p: [[.1, .33], [.5, .33]] },
    { ink: 0, p: [[.1, .42], [.36, .42], [.36, .5], [.1, .5], [.1, .42]] },
    { ink: 0, p: [[.62, .24], [.92, .24], [.92, .52], [.62, .52], [.62, .24], [.92, .52]] },
    { ink: 0, p: [[.1, .62], [.34, .62], [.34, .86], [.1, .86], [.1, .62]] },
    { ink: 0, p: [[.38, .62], [.62, .62], [.62, .86], [.38, .86], [.38, .62]] },
    { ink: 0, p: [[.66, .62], [.9, .62], [.9, .86], [.66, .86], [.66, .62]] },
    { ink: 0, p: [[.42, .42], [.6, .42]] }
  ];
  function paperDrawing(t) {
    var a = PAPER[0], b = PAPER[1], c4 = PAPER[3];
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); PAPER.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](q[0] + 6, q[1] + 6); }); ctx.fill();
    ctx.fillStyle = '#f4ead8'; ctx.beginPath(); PAPER.forEach(function (q, i) { ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.closePath(); ctx.fill();
    // paper space: unit square to the sheet (affine from three corners; close enough at this tilt)
    ctx.transform(b[0] - a[0], b[1] - a[1], c4[0] - a[0], c4[1] - a[1], a[0], a[1]);
    var todo = SKETCH.filter(function (s) { return !s.ink; }).length, k = 0;
    SKETCH.forEach(function (s) {
      var inked = s.ink ? 1 : Math.max(0, Math.min(1, S.ink * todo - k)); if (!s.ink) k++;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = C.pencil; ctx.lineWidth = .006; ctx.setLineDash(s.ink ? [] : [.012, .008]);
      path(s.p, 1); ctx.stroke(); ctx.setLineDash([]);
      if (inked > 0) { ctx.strokeStyle = C.ink; ctx.lineWidth = .011; path(s.p, inked); ctx.stroke(); }
    });
    if (S.ink >= 1) { ctx.fillStyle = C.red; ctx.fillRect(.1, .42, .26, .08); }
    ctx.restore();
    // the pen, resting
    ctx.save(); ctx.translate(800, 655); ctx.rotate(-.5); ctx.fillStyle = C.ink; ctx.fillRect(-60, -4, 110, 8); ctx.fillStyle = C.red; ctx.fillRect(40, -4, 10, 8); ctx.restore();
  }
  function path(pts, upto) {
    var segs = pts.length - 1, n = upto * segs; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i <= segs; i++) { var f = Math.min(1, n - (i - 1)); if (f <= 0) break; var p = pts[i - 1], q = pts[i]; ctx.lineTo(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); }
  }
  function cup(t) {
    ctx.save(); ctx.translate(872, 666);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(4, 8, 44, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = C.cream; ctx.beginPath(); ctx.moveTo(-32, -70); ctx.lineTo(32, -70); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.cream; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(34, -42, 14, -1.3, 1.3); ctx.stroke();
    ctx.fillStyle = '#3b2618'; ctx.beginPath(); ctx.ellipse(0, -70, 32, 7, 0, 0, 7); ctx.fill();
    if (!S.yasser && !still()) {   // steam: he has not been gone long
      ctx.strokeStyle = 'rgba(243,236,225,.22)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (var i = 0; i < 3; i++) { ctx.beginPath(); for (var y = 0; y < 90; y += 6) { var x = Math.sin(y / 14 + t * 1.6 + i * 2) * (4 + y / 10) + (i - 1) * 12; y ? ctx.lineTo(x, -78 - y) : ctx.moveTo(x, -78); } ctx.stroke(); }
    }
    ctx.restore();
  }
  function phone(t) {
    ctx.save(); ctx.translate(500, 692); ctx.rotate(.12);
    ctx.fillStyle = '#121418'; ctx.fillRect(-40, -12, 80, 18);
    if (S.phone > 0) { ctx.fillStyle = 'rgba(240,176,90,' + (.6 * S.phone) + ')'; ctx.fillRect(-36, -10, 72, 3); }
    ctx.restore();
  }
  function lamp(t) {
    var L = LAMP;
    ctx.save(); ctx.lineCap = 'round';
    ctx.fillStyle = '#16181c'; ctx.beginPath(); ctx.ellipse(L.bx, L.by, 70, 16, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a2d33'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(L.bx, L.by - 6); ctx.lineTo(L.jx, L.jy); ctx.lineTo(L.sx, L.sy); ctx.stroke();
    ctx.fillStyle = C.brass; ctx.beginPath(); ctx.arc(L.jx, L.jy, 10, 0, 7); ctx.fill();
    // the shade, tilted toward the paper
    ctx.translate(L.sx, L.sy); ctx.rotate(.55);
    ctx.fillStyle = '#2a2d33'; ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(16, -6); ctx.lineTo(56, 56); ctx.lineTo(-56, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = S.lit ? '#fff3d6' : '#ffd58a'; ctx.beginPath(); ctx.ellipse(0, 56, 56, 10, 0, 0, 7); ctx.fill();
    ctx.restore();
    // the cone onto the paper
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var cg = ctx.createLinearGradient(L.sx, L.sy, 700, 650);
    cg.addColorStop(0, 'rgba(255,213,138,' + (.22 + .15 * S.lit) + ')'); cg.addColorStop(1, 'rgba(255,213,138,0.03)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(L.sx + 10, L.sy + 50); ctx.lineTo(L.sx + 95, L.sy + 10); ctx.lineTo(900, 690); ctx.lineTo(500, 700); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function goldThread(t) {
    var r = Math.min(1, ease(S.drawer) * 1.4), x0 = DRAWER.x + 46, y0 = DRAWER.y + 16;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function path() { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(760, 900, 470, 770, 392, 664); ctx.bezierCurveTo(340, 600, 300, 560, 292, 510); ctx.lineTo(282, 462); }
    // the run to the window draws itself out as the drawer opens
    ctx.setLineDash([1300 * r, 2000]);
    ctx.strokeStyle = 'rgba(255,214,120,' + (.2 + .3 * S.lit) + ')'; ctx.lineWidth = 10; path(); ctx.stroke();
    ctx.strokeStyle = '#E9B949'; ctx.lineWidth = 3.2; path(); ctx.stroke();
    if (r > .99 && !still()) { ctx.setLineDash([26, 240]); ctx.lineDashOffset = -t * 140; ctx.strokeStyle = 'rgba(255,246,205,.95)'; ctx.lineWidth = 3.2; path(); ctx.stroke(); }
    // the knot to the card while it is out
    if (S.card > 0) {
      var a = ease(S.card), cx = mix(DRAWER.x + DRAWER.w / 2, 1010, a) - 50 * mix(.4, 1, a), cy = mix(DRAWER.y, 590, a) + 80 * mix(.4, 1, a);
      ctx.setLineDash([]); ctx.strokeStyle = '#E9B949'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + cx) / 2, Math.max(y0, cy) + 40, cx, cy); ctx.stroke();
    }
    ctx.restore();
  }
  function cardInAir(t) {
    var a = ease(S.card), f = ease(S.cardFlip);
    var x = mix(DRAWER.x + DRAWER.w / 2, 1010, a), y = mix(DRAWER.y, 590, a), s = mix(.4, 1, a);
    var bob = still() ? 0 : Math.sin(t * 2) * 4 * a;
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(mix(-.3, -.06, a)); ctx.scale(s * Math.abs(Math.cos(f * Math.PI)) || .001, s);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(-56, -82, 120, 172);
    var front = f > .5;
    ctx.fillStyle = front ? C.cream : C.redDeep; ctx.fillRect(-60, -86, 120, 172);
    ctx.strokeStyle = front ? C.red : C.brass; ctx.lineWidth = 5; ctx.strokeRect(-52, -78, 104, 156);
    if (front) { ctx.save(); ctx.translate(-40, -48); ctx.scale(2.5, 2.5); paintMark(ctx, TRUE_MARK, false); ctx.restore(); }
    else { ctx.save(); ctx.translate(-16, -16); paintMark(ctx, { lean: 0, dot: 0, base: 1 }, true); ctx.restore(); }
    ctx.restore();
  }

  /* Kūro: body, then the head (tilts toward you), then the ears; the near ear turns toward the drawer */
  function kpart(name, ox, oy, rot, sx) {
    var r = K[name]; if (!IMG.kuro) return;
    ctx.save(); ctx.translate(ox, oy); if (rot) ctx.rotate(rot); if (sx) ctx.scale(sx, 1);
    ctx.drawImage(IMG.kuro, r[0], r[1], r[2], r[3], r[4] - ox, r[5] - oy, r[2], r[3]);
    ctx.restore();
  }
  function kuro(t) {
    if (!IMG.kuro) return;
    ctx.save(); ctx.translate(KX - 210 * KS, KY - 563 * KS); ctx.scale(KS, KS);
    // breathing
    var br = still() ? 0 : Math.sin(t * 1.7) * .006;
    ctx.save(); ctx.translate(210, 563); ctx.scale(1 + br, 1 - br); ctx.translate(-210, -563);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(200, 566, 160, 18, 0, 0, 7); ctx.fill();
    kpart('body', 0, 0);
    ctx.restore();
    // head: pivot at the neck; tilts toward you when he looks, dips with the ear
    var hx = 296, hy = 206;
    var tilt = -.11 * S.look + .05 * S.ear * (1 - S.look) + S.tilt;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt); ctx.translate(-hx, -hy);
    // ears under the head's outline
    var flat = S.earFlat;
    ctx.save(); ctx.translate(252, 130); ctx.rotate(-.5 * flat); ctx.translate(-252, -130); kpart('earL', 252, 130, 0); ctx.restore();
    kpart('head', 0, 0);
    // the near ear: turns toward the drawer (rotates out, shows its back: narrower)
    var e = S.ear * (1 - S.look * .7);
    var twitch = still() ? 0 : Math.max(0, Math.sin(t * 5.1)) > .995 ? .25 : 0;
    ctx.save(); ctx.translate(335, 112); ctx.rotate(.55 * e + .35 * flat + twitch * (1 - e)); ctx.scale(1 - .32 * e, 1); ctx.translate(-335, -112); kpart('earR', 0, 0); ctx.restore();
    // the eyes: pupils slide toward you, round when curious; blinks
    eyes(t);
    ctx.restore();
    ctx.restore();
  }
  function eyes(t) {
    var lk = S.look, bl = S.blink;
    if (!still() && S.beat !== 'panel') { var cyc = (t % 4.6); if (cyc < .14) bl = Math.max(bl, 1 - Math.abs(cyc - .07) / .07); }
    [[295, 159, 15, 10.5, 1], [348, 157, 7, 9.5, .8]].forEach(function (e) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(e[0], e[1], e[2], e[3], -.08, 0, 7); ctx.clip();
      if (lk > 0 || bl > 0) {
        ctx.fillStyle = '#e8962e'; ctx.fillRect(e[0] - 20, e[1] - 14, 40, 28);
        var g = ctx.createRadialGradient(e[0] - 3, e[1] - 3, 1, e[0], e[1], e[2]); g.addColorStop(0, '#ffc25a'); g.addColorStop(1, '#c46f17'); ctx.fillStyle = g; ctx.fillRect(e[0] - 20, e[1] - 14, 40, 28);
        var px = e[0] + mix(2, -5 * e[4], lk), pw = mix(2, 5.5, lk) * e[4];
        ctx.fillStyle = '#120c08'; ctx.beginPath(); ctx.ellipse(px, e[1] + 1, pw, e[3] * .85, 0, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(px - 2, e[1] - 4, 1.8 * e[4], 0, 7); ctx.fill();
      }
      if (bl > 0) { ctx.fillStyle = '#16110e'; ctx.fillRect(e[0] - 20, e[1] - 14, 40, 28 * bl); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e[0] - e[2], e[1] - 14 + 28 * bl); ctx.lineTo(e[0] + e[2], e[1] - 14 + 28 * bl); ctx.stroke(); }
      ctx.restore();
    });
  }
  var motes = []; for (var mi = 0; mi < 28; mi++) motes.push([Math.random(), Math.random(), .3 + Math.random() * .7]);
  function dust(t) {
    var a = toScreen(560, 400), b = toScreen(900, 690);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    motes.forEach(function (m, i) { var x = mix(a[0], b[0], (m[0] + t * .01 * m[2]) % 1), y = mix(a[1], b[1], (m[1] + Math.sin(t * .3 + i) * .02 + 1) % 1); ctx.fillStyle = 'rgba(255,220,160,' + (.25 * m[2]) + ')'; ctx.fillRect(x, y, 1.6 * m[2] + .4, 1.6 * m[2] + .4); });
    ctx.restore();
  }

  /* ---------- the buttons over the canvas ---------- */
  var spots = [];
  function spot(id, label, rect, fn) { var b = el('button', 'dawn__spot'); b.type = 'button'; b.setAttribute('aria-label', label); b.dataset.id = id; var tip = el('span', 'dawn__tip', label); tip.setAttribute('aria-hidden', 'true'); b.appendChild(tip); b.addEventListener('click', fn); hot.appendChild(b); spots.push({ b: b, r: rect }); return b; }
  function clearSpots() { spots.forEach(function (s) { s.b.remove(); }); spots = []; }
  function placeSpots() {
    spots.forEach(function (s) {
      var r = typeof s.r === 'function' ? s.r() : s.r, p = toScreen(r[0] + r[2] / 2, r[1] + r[3] / 2);
      // keep the button inside the stage: cut it to what shows, drop it when too little of the object is left
      var w = Math.max(44, r[2] * sc), h = Math.max(44, r[3] * sc);
      var x0 = Math.max(0, p[0] - w / 2), x1 = Math.min(cw, p[0] + w / 2), y0 = Math.max(0, p[1] - h / 2), y1 = Math.min(ch, p[1] + h / 2);
      s.b.hidden = x1 - x0 < 30 || y1 - y0 < 30;
      w = Math.max(44, x1 - x0); h = Math.max(44, y1 - y0);
      var cx = Math.min(cw - w / 2, Math.max(w / 2, (x0 + x1) / 2)), cy = Math.min(ch - h / 2, Math.max(h / 2, (y0 + y1) / 2));
      s.b.style.left = cx + 'px'; s.b.style.top = cy + 'px'; s.b.style.width = w + 'px'; s.b.style.height = h + 'px';
      s.b.dataset.al = cx < cw / 3 ? 's' : cx > cw * 2 / 3 ? 'e' : '';
    });
  }
  var KURO_RECT = [950, 330, 190, 330], DRAWER_RECT = [DRAWER.x, DRAWER.y - 10, DRAWER.w, DRAWER.h + 20], PAPER_RECT = [530, 570, 330, 125], PHONE_RECT = [455, 672, 90, 40];

  /* ---------- beats ---------- */
  var tw = [];   // running tweens: {k, from, to, t0, dur, ease, done}
  function tween(k, to, dur, opt) {
    opt = opt || {};
    if (still() || !dur) { S[k] = to; if (opt.done) opt.done(); kick(); return; }
    tw = tw.filter(function (x) { return x.k !== k; });
    tw.push({ k: k, from: S[k], to: to, t0: clock + (opt.delay || 0) * 1000, dur: dur * 1000, e: opt.e || ease, done: opt.done });
    kick();
  }
  function after(sec, fn) { if (still()) { fn(); return; } timers.push({ at: clock + sec * 1000, fn: fn }); kick(); }
  var timers = [];

  function intro() {
    S.beat = 'intro'; S.camName = 'kuro'; shot('kuro');
    clearSpots(); hud.hidden = true; end.hidden = true;
    if (saved.end) return returning();
    caption(T.intro);
    // the shot: lamp first; the ear at 1.2 s, holds; he looks back at 2.6 s
    after(1.2, function () { tween('ear', 1, .38, { e: back }); });
    after(2.6, function () { tween('look', 1, .5); });
    spot('drawer', T.open, DRAWER_RECT, openDrawer);
    spot('kuro', T.kuro, KURO_RECT, petKuro);
    spot('paper', T.paper, PAPER_RECT, function () { caption(T.paperSay); });
    spot('phone', T.phone, PHONE_RECT, ringPhone);
    placeSpots();
  }
  function returning() {
    caption(saved.end === 'lit' ? T.backLit : T.backSun, [btn(T.replay, '', replay), cta()]);
    spot('kuro', T.kuro, KURO_RECT, petKuro);
    spot('phone', T.phone, PHONE_RECT, ringPhone);
    placeSpots();
  }
  function cta() { var a = el('a', 'dawn__btn', T.cta); a.href = '#contact'; a.setAttribute('data-apercu', ''); a.addEventListener('click', function () { track('dawn-cta'); }); return a; }
  function petKuro() { tween('blink', 1, .35, { done: function () { tween('blink', 0, .5, { delay: .25 }); } }); caption(T.kuroPet); sfx('tick'); }
  function ringPhone() {
    S.phone = 1; kick(); after(2.2, function () { S.phone = 0; kick(); });
    var go = btn(T.phoneGo, '', function () {
      track('dawn-chat');
      if (W.NumideaChat && typeof W.NumideaChat.open === 'function') { try { W.NumideaChat.open(lang === 'ar' ? 'عندي سؤال عن المعاينة المجانية' : lang === 'en' ? 'I have a question about the free Preview' : 'J’ai une question sur l’Aperçu gratuit'); return; } catch (e) {} }
      var c = d.getElementById('contact'); if (c) c.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); location.hash = 'contact';
    });
    caption(T.phoneSay, [go]);
  }
  function openDrawer() {
    if (S.beat !== 'intro') return;
    S.beat = 'open'; clearSpots(); track('dawn-drawer'); sfx('drawer');
    S.camName = 'drawer'; shot('drawer');
    tween('look', 0, .3); tween('ear', 1, .2);
    tween('drawer', 1, .7, { done: function () {
      tween('card', 1, .9, { e: back, delay: .1 });
      caption(T.opened);
      var b = spot('card', T.look, function () { var a = ease(S.card); return [mix(DRAWER.x + 90, 950, a), mix(DRAWER.y - 60, 504, a), 120, 172]; }, flipCard);
      placeSpots(); after(.3, function () { try { b.focus({ preventScroll: true }); } catch (e) {} });
    } });
  }
  function flipCard() {
    if (S.beat !== 'open') return;
    S.beat = 'card'; clearSpots(); sfx('card'); track('dawn-card');
    S.camName = 'card'; shot('card');
    tween('cardFlip', 1, .6, { done: function () {
      tween('look', 1, .4);
      var why = btn(T.why, '', openPanel);
      caption(T.card, [why, btn(T.later, 'dawn__btn--ghost', function () { caption(T.card, [btn(T.why, '', openPanel)]); })]);
      try { why.focus({ preventScroll: true }); } catch (e) {}
    } });
  }

  /* ---------- the comic panel (Pretext) ---------- */
  var flow = { ready: false };
  function openPanel() {
    S.beat = 'panel'; track('dawn-panel');
    panel.textContent = '';
    var sheet = el('div', 'dawn__sheet'); panel.appendChild(sheet);
    var cap = el('p', 'dawn__cap', T.panelCap); sheet.appendChild(cap);
    var fl = el('div', 'dawn__flow'); sheet.appendChild(fl);
    var full = el('p', 'sr-only', T.panel); fl.appendChild(full);   // what assistive tech reads; the lines below are its picture
    var img = el('img'); img.alt = ''; img.src = BASE + 'kuro-panel.webp'; img.width = 330; img.height = 531; fl.appendChild(img);
    var lines = el('div', 'dawn__lines'); lines.setAttribute('aria-hidden', 'true'); fl.appendChild(lines);
    var act = el('div', 'dawn__act'); sheet.appendChild(act);
    var playB = btn(T.play, '', startGame); act.appendChild(playB);
    act.appendChild(btn(T.later, 'dawn__btn--ghost', function () { closePanel(); caption(T.card, [btn(T.why, '', openPanel)]); }));
    panel.setAttribute('aria-label', T.panelCap);
    if (strip && W.matchMedia('(max-width: 959.98px)').matches) d.body.appendChild(panel); else if (panel.parentNode !== root) root.appendChild(panel);   // phones: the panel takes the screen, above the site's bar
    panel.hidden = false; root.classList.add('has-panel'); caption('');
    flow = { ready: false, fl: fl, lines: lines, img: img, sheet: sheet, open: still() ? 1 : 0 };
    loadPretext().then(function (P) {
      if (!P) { lines.remove(); full.className = 'dawn__plain'; img.style.opacity = '.18'; return; }
      var probe = el('span', 'dawn__line', 'x'); lines.appendChild(probe);
      var cs = getComputedStyle(probe), fsz = parseFloat(cs.fontSize) || 16; var font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; probe.remove();
      var go = function () {
        flow.P = P; flow.prep = P.prepareWithSegments(T.panel, font); flow.lh = Math.round(fsz * (RTL ? 1.7 : 1.42)); flow.ready = true;
        silhouette(img, function () { flow.layout(); if (!still()) openAnim(); });
      };
      (d.fonts && d.fonts.load ? d.fonts.load(font, T.panel).catch(function () {}) : Promise.resolve()).then(go);
    });
    flow.layout = layoutFlow;
    try { playB.focus({ preventScroll: true }); } catch (e) {}
  }
  function closePanel() { panel.hidden = true; root.classList.remove('has-panel'); panel.textContent = ''; flow = { ready: false }; }
  var ptP = null;
  function loadPretext() {
    if (W.Pretext) return Promise.resolve(W.Pretext);
    if (ptP) return ptP;
    ptP = new Promise(function (ok) { var s = d.createElement('script'); s.src = BASE + 'pretext.js'; s.onload = function () { ok(W.Pretext || null); }; s.onerror = function () { ok(null); }; d.head.appendChild(s); setTimeout(function () { ok(W.Pretext || null); }, 6000); });
    return ptP;
  }
  /* Kūro's outline as free width per text row: scan the panel picture's alpha once */
  function silhouette(img, cb) {
    var run = function () {
      var c = d.createElement('canvas'), w = 66, h = 104; c.width = w; c.height = h; var g = c.getContext('2d');
      g.drawImage(img, 0, 0, w, h); var px; try { px = g.getImageData(0, 0, w, h).data; } catch (e) { px = null; }
      var rows = [];
      for (var y = 0; y < h; y++) { var lo = w; if (px) for (var x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 40) { lo = x; break; } rows.push(lo / w); }
      flow.rows = rows; cb();
    };
    if (img.complete && img.naturalWidth) run(); else { img.onload = run; img.onerror = function () { flow.rows = null; cb(); }; }
  }
  function layoutFlow() {
    if (!flow.ready || !flow.fl) return;
    var P = flow.P, box = flow.fl.getBoundingClientRect(), bw = box.width, bh = box.height;
    var o = ease(flow.open);
    // the visible column opens with the panel: Kūro slides in from the edge, the text gives way line by line
    var ir = flow.img.getBoundingClientRect(), iw = ir.width, ih = ir.height, itop = bh - ih;
    var shift = (1 - o) * iw * .9;
    flow.img.style.transform = (RTL ? 'scaleX(-1) ' : '') + 'translateX(' + (RTL ? shift : shift) + 'px)';
    var cur = { segmentIndex: 0, graphemeIndex: 0 }, y = 0, out = [], gap = 10;
    while (y + flow.lh <= bh + 1) {
      var avail = bw;
      var r0 = (y - itop) / ih, r1 = (y + flow.lh - itop) / ih;
      if (r1 > 0 && flow.rows) {
        var lo = 1; for (var k = Math.max(0, Math.floor(r0 * flow.rows.length)); k <= Math.min(flow.rows.length - 1, Math.ceil(r1 * flow.rows.length)); k++) lo = Math.min(lo, flow.rows[k]);
        var occupied = lo < 1 ? (iw * (1 - lo)) - shift - 6 : 0;   // from the end edge, how much Kūro covers on this row
        if (occupied > 0) avail = bw - occupied - gap;
      }
      if (avail < 60) { y += flow.lh; continue; }
      var line = P.layoutNextLine(flow.prep, avail, cur);
      if (!line) break;
      out.push([line.text, y, avail]); cur = line.end; y += flow.lh;
    }
    var host = flow.lines; host.textContent = '';
    out.forEach(function (l) { var e = el('div', 'dawn__line', l[0].replace(/\s+$/, '')); e.dir = RTL ? 'rtl' : 'ltr'; e.style.top = l[1] + 'px'; e.style.lineHeight = flow.lh + 'px'; e.style[RTL ? 'right' : 'left'] = '0px'; e.style.width = l[2] + 'px'; if (RTL) e.style.textAlign = 'right'; host.appendChild(e); });
    flow.overflow = !!P.layoutNextLine(flow.prep, bw, cur);
    if (flow.overflow && flow.lh > 18) { /* a phone too short for the whole text: tighten once, then accept */ }
  }
  function openAnim() { var t0 = performance.now(); (function step(n) { if (!flow.ready) return; flow.open = Math.min(1, (n - t0) / 900); layoutFlow(); if (flow.open < 1) requestAnimationFrame(step); })(t0); }

  /* ---------- « Avant l'aube » ---------- */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var DECOYS = [{ lean: 1, dot: 1, base: 1, why: 'lean' }, { lean: -1, dot: 0, base: 1, why: 'dot' }, { lean: -1, dot: 1, base: 0, why: 'base' }, { lean: 1, dot: 0, base: 1, why: 'two' }];
  function startGame() {
    closePanel(); track('dawn-play');
    S.beat = 'game'; S.found = null; S.sunHits = 0; S.lit = 0; S.ink = 0; S.yasser = 0; tween('dawn', 0, 0); S.camName = 'game'; shot('game');
    tween('card', 0, .4); tween('look', 1, .3); tween('earFlat', 0, .2);
    var keys = shuffle(ORDER.slice()), m = {};
    m[keys[0]] = TRUE_MARK; for (var i = 1; i < keys.length; i++) m[keys[i]] = DECOYS[i - 1];
    S.marks = m;
    hud.innerHTML = ''; var card = el('div', 'dawn__card'); card.innerHTML = markSVG(TRUE_MARK); card.setAttribute('role', 'img'); card.setAttribute('aria-label', T.cardTitle);
    var sun = el('div', 'dawn__sun'); hud.append(card, sun); hud.hidden = false; syncSun();
    clearSpots();
    ORDER.forEach(function (k) { spot('g-' + k, fmt(T.inspect, { o: T.obj[k] }), SPOTS[k].hit, function () { inspect(k); }); });
    placeSpots();
    caption(T.gameSay);
    try { spots[0].b.focus({ preventScroll: true }); } catch (e) {}
  }
  function syncSun() {
    var s = hud.querySelector('.dawn__sun'); if (!s) return; s.textContent = '';
    var lab = el('span', '', T.sun); lab.setAttribute('aria-hidden', 'true'); s.appendChild(lab);
    for (var i = 0; i < 3; i++) { var dot = el('i', i < S.sunHits ? 'on' : ''); dot.setAttribute('aria-hidden', 'true'); s.appendChild(dot); }
    var sr = el('span', 'sr-only', left(3 - S.sunHits)); s.appendChild(sr);
  }
  var lastSpot = null;
  function inspect(k) {
    if (S.beat !== 'game') return; lastSpot = k; S.beat = 'lens';
    loupe.textContent = ''; var lens = el('div', 'dawn__lens'); loupe.appendChild(lens);
    lens.appendChild(el('h3', '', T.obj[k])); loupe.setAttribute('aria-label', T.obj[k]);
    var pair = el('div', 'dawn__pair');
    var f1 = el('figure'); f1.innerHTML = markSVG(S.marks[k]); f1.appendChild(el('figcaption', '', T.thisOne));
    var f2 = el('figure'); f2.innerHTML = markSVG(TRUE_MARK); f2.appendChild(el('figcaption', '', T.theCard));
    pair.append(f1, f2); lens.appendChild(pair);
    var a = el('div', 'dawn__act'); var pick = btn(T.pick, '', function () { choose(k); }); a.append(pick, btn(T.back, 'dawn__btn--ghost', closeLens)); lens.appendChild(a);
    loupe.hidden = false; try { pick.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeLens() { loupe.hidden = true; S.beat = 'game'; var s = spots.filter(function (x) { return x.b.dataset.id === 'g-' + lastSpot; })[0]; if (s) try { s.b.focus({ preventScroll: true }); } catch (e) {} }
  function choose(k) {
    loupe.hidden = true;
    var m = S.marks[k];
    if (m === TRUE_MARK) return win(k);
    S.beat = 'game'; S.sunHits++; syncSun(); sfx('wrong'); track('dawn-miss');
    tween('dawn', S.sunHits / 3 * .62, .9); tween('earFlat', 1, .15, { done: function () { tween('earFlat', 0, .5, { delay: .7 }); } });
    if (S.sunHits === 2) sfx('bird');
    if (S.sunHits >= 3) return sunrise();
    var s = spots.filter(function (x) { return x.b.dataset.id === 'g-' + k; })[0]; if (s) { s.b.disabled = true; s.b.setAttribute('aria-disabled', 'true'); }
    caption(T.wrong[m.why] + ' ' + T.sunUp + ' <b>' + left(3 - S.sunHits) + '</b>');
    var next = spots.filter(function (x) { return !x.b.disabled; })[0]; if (next) try { next.b.focus({ preventScroll: true }); } catch (e) {}
  }
  function win(k) {
    S.beat = 'end'; S.found = k; clearSpots(); hud.hidden = true; sfx('win'); track('dawn-found');
    saved = { v: 1, end: 'lit' }; store('numidea-dawn', saved);
    S.camName = 'paper'; shot('paper');
    tween('lit', 1, .6); tween('look', 0, .3); tween('blink', 1, .4, { delay: .6, done: function () { tween('blink', 0, .6, { delay: .5 }); } });
    tween('ink', 1, 2.2, { delay: .5, e: function (x) { return x; }, done: function () { outcome('lit'); } });
    try { W.dispatchEvent(new CustomEvent('numidea:dawn', { detail: { end: 'lit' } })); } catch (e) {}
  }
  function sunrise() {
    S.beat = 'end'; clearSpots(); hud.hidden = true; track('dawn-sunrise');
    saved = { v: 1, end: 'sun' }; store('numidea-dawn', saved);
    S.camName = 'wide'; shot('wide');
    tween('dawn', 1, 1.6); tween('yasser', 1, 1.1, { delay: 1, done: function () { outcome('sun'); } });
    caption(T.yasser);
    try { W.dispatchEvent(new CustomEvent('numidea:dawn', { detail: { end: 'sun' } })); } catch (e) {}
  }
  function outcome(kind) {
    caption('');
    end.textContent = ''; end.setAttribute('aria-label', kind === 'lit' ? T.litT : T.sunT);
    end.appendChild(el('h3', '', kind === 'lit' ? T.litT : T.sunT)); end.appendChild(el('p', '', kind === 'lit' ? T.litP : T.sunP));
    var a = el('div', 'dawn__act'); var c = cta(); a.append(c, btn(T.replay, 'dawn__btn--ghost', replay)); end.appendChild(a);
    end.hidden = false; try { c.focus({ preventScroll: true }); } catch (e) {}
    S.marks = kind === 'lit' ? S.marks : null;
  }
  function replay() {
    saved = { v: 1 }; store('numidea-dawn', saved); track('dawn-replay');
    end.hidden = true; S.marks = null; S.found = null;
    ['lit', 'ink', 'yasser', 'drawer', 'card', 'cardFlip', 'dawn', 'look', 'ear', 'earFlat', 'blink'].forEach(function (k) { S[k] = 0; });
    tw = []; timers = []; intro();
    var b = spots[0]; if (b) try { b.b.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- the loop: runs only while something moves and the scene is on screen ---------- */
  var clock = 0, raf = 0, visible = true, last = 0;
  function frame(n) {
    raf = 0; clock = n;
    tw = tw.filter(function (x) { var p = (n - x.t0) / x.dur; if (p < 0) return true; if (p >= 1) { S[x.k] = x.to; if (x.done) x.done(); return false; } S[x.k] = x.from + (x.to - x.from) * x.e(p); return true; });
    timers = timers.filter(function (x) { if (n >= x.at) { x.fn(); return false; } return true; });
    var c = S.cam, k = still() ? 1 : Math.min(1, (n - (last || n)) / 1000 * 3.2); last = n;
    c.x += (S.camTo.x - c.x) * k; c.y += (S.camTo.y - c.y) * k; c.z += (S.camTo.z - c.z) * k;
    paint(n); placeSpots();
    var moving = tw.length || timers.length || Math.abs(S.camTo.x - c.x) + Math.abs(S.camTo.y - c.y) + Math.abs(S.camTo.z - c.z) * 100 > .3;
    if (visible && !d.hidden && (!still() || moving)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && cw) raf = requestAnimationFrame(frame); }
  if ('IntersectionObserver' in W) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(root);
  d.addEventListener('visibilitychange', function () { if (!d.hidden) { last = 0; kick(); } });
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { syncCtl(); kick(); });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!loupe.hidden) { e.preventDefault(); closeLens(); }
    else if (!panel.hidden) { e.preventDefault(); closePanel(); caption(T.card, [btn(T.why, '', openPanel)]); }
  });

  /* ---------- start ---------- */
  syncCtl();
  Promise.all([load('kuro', BASE + 'kuro.webp'), load('sky', SITE + 'hub/img/studio/night/skyline-1320.webp'), load('yasser', SITE + 'hub/bible/art/rig-y-glance.webp')]).then(function () {
    if (!IMG.kuro) return;   // without Kūro there is no scene: the poster stays
    makeTextures();
    if ('ResizeObserver' in W) new ResizeObserver(resize).observe(root); else W.addEventListener('resize', resize);
    resize(); intro();
    requestAnimationFrame(function (n) { frame(n); root.classList.add('is-live'); });
  });
})();
