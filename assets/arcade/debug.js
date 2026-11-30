/* Numidea Labs — the arcade: « Débug express » (the Scène's game, assets/arcade/arcade.js).
   A real page from the Scène, as it went live, with five bugs slipped in: a block pushed out of line, a colour
   gone wrong, an element missing, one duplicated, a picture gone blurry or mirrored. Find them before Kūro does:
   he walks over the screen and puts his paw on one every few seconds. Hold « Maquette » (or Space) to see the page
   as it was designed. Each run draws new bugs on one of four client pages, so it never plays the same way twice.
   The look: an inspector over the page (grid, rulers, a crosshair that reads its coordinates), the finds circled
   in red ink. The relaxed mode sends Kūro to sleep (no stealing) and shows a hint after a while. */
(function () {
  'use strict';
  var A = window.NumideaArcade; if (!A) return;
  var WORDS = {
    how: { fr: 'Voici une vraie page client, mise en ligne… avec 5 bugs glissés dedans. Touche chaque bug avant que Kūro ne pose sa patte dessus. Maintiens « Maquette » pour revoir la page telle qu’elle a été dessinée.',
      en: 'Here is a real client page, gone live… with 5 bugs slipped in. Tap each bug before Kūro puts his paw on it. Hold « Design » to see the page as it was drawn.',
      ar: 'هذه صفحة عميل حقيقية نُشرت… وفيها 5 أخطاء مدسوسة. المس كل خطأ قبل أن يضع كورو مخلبه عليه. اضغط مطوّلًا على «التصميم» لترى الصفحة كما رُسمت.' },
    keys: { fr: 'Maintiens Espace pour la maquette, Échap pour quitter', en: 'Hold Space for the design, Esc to quit', ar: 'اضغط مطوّلًا على المسافة لرؤية التصميم، Esc للخروج' },
    mock: { fr: 'Maquette', en: 'Design', ar: 'التصميم' },
    you: { fr: 'Toi', en: 'You', ar: 'أنت' },
    found: { fr: 'Bug trouvé', en: 'Bug found', ar: 'وجدت خطأ' },
    stole: { fr: 'Kūro en a trouvé un', en: 'Kūro found one', ar: 'كورو وجد واحدًا' },
    miss: { fr: 'Rien ici', en: 'Nothing here', ar: 'لا شيء هنا' },
    win: { fr: 'Prod sauvée', en: 'Prod saved', ar: 'أنقذت النشر' },
    winL: { fr: '{n} bugs sur 5 avant Kūro. Il fait semblant de chasser une mouche.', en: '{n} bugs out of 5 before Kūro. He pretends he was chasing a fly.', ar: '{n} أخطاء من 5 قبل كورو. يتظاهر بأنه كان يطارد ذبابة.' },
    lose: { fr: 'Kūro a l’œil', en: 'Kūro has the eye', ar: 'كورو عينه حادة' },
    loseL: { fr: 'Kūro en a trouvé plus que toi. Le mode tranquille l’endort.', en: 'Kūro found more than you. Relaxed mode puts him to sleep.', ar: 'وجد كورو أكثر منك. الوضع الهادئ يجعله ينام.' }
  };
  var PAGES = [['bordjsteel', 'bordjsteel.dz'], ['alliancetravel', 'alliancetravel.app'], ['almaflowclim', 'almaflowclim'], ['nomara', 'nomara-voyages']];
  var LW = 720, LH = 450;

  A.def('debug', {
    how: WORDS.how, keys: WORDS.keys,
    start: function (api) {
      var T = api.words, R = api.relaxed, M = api.motion, au = api.audio;
      var C = api.canvas(LW, LH), x = C.x, cv = C.cv;
      var pg = PAGES[Math.floor(Math.random() * PAGES.length)];
      var im = api.img('../previews/' + pg[0] + '-720.webp');
      var orig = document.createElement('canvas'), prod = document.createElement('canvas');
      orig.width = prod.width = LW; orig.height = prod.height = LH;
      var ox = orig.getContext('2d', { willReadFrequently: true }), px = prod.getContext('2d', { willReadFrequently: true });
      var bugs = [], ready = false, mine = 0, his = 0, t0 = 0, now = 0, nextSteal = 0, marks = [], ptr = null, hold = false, over = false;
      var STEAL = 11, kuroX = -60, kuroTo = null;

      /* ---- the bugs: five busy rectangles, far apart, each broken a different way ---- */
      function busy(r) {
        var dd = ox.getImageData(r.x, r.y, r.w, r.h).data, n = 0, s = 0, s2 = 0;
        for (var i = 0; i < dd.length; i += 16) { var l = dd[i] * 0.3 + dd[i + 1] * 0.59 + dd[i + 2] * 0.11; s += l; s2 += l * l; n++; }
        var m = s / n; return s2 / n - m * m;
      }
      function apart(a, b) { return a.x + a.w + 40 < b.x || b.x + b.w + 40 < a.x || a.y + a.h + 40 < b.y || b.y + b.h + 40 < a.y; }
      function build() {
        ox.drawImage(im, 0, 0, LW, LH); px.drawImage(orig, 0, 0);
        var cands = [];
        for (var i = 0; i < 260; i++) {
          var w = 56 + Math.random() * 110, h = 28 + Math.random() * 70;
          var r = { x: Math.round(18 + Math.random() * (LW - w - 36)), y: Math.round(18 + Math.random() * (LH - h - 36)), w: Math.round(w), h: Math.round(h) };
          r.v = busy(r); cands.push(r);
        }
        cands.sort(function (a, b) { return b.v - a.v; });
        var OPS = ['shift', 'hue', 'erase', 'dup', 'pix', 'flip'].sort(function () { return Math.random() - 0.5; });
        /* from the busiest third, at random, and never two in the same sixth of the page: the bugs spread over it */
        var pool = cands.slice(0, 90).filter(function (c) { return c.v >= 150; }).sort(function () { return Math.random() - 0.5; }), zone = {};
        for (var k = 0; k < pool.length && bugs.length < 5; k++) {
          var c = pool[k], z = Math.floor((c.x + c.w / 2) / (LW / 3)) + 3 * Math.floor((c.y + c.h / 2) / (LH / 2));
          if (zone[z] || !bugs.every(function (b) { return apart(b, c); })) continue;
          zone[z] = 1; c.op = OPS[bugs.length]; bugs.push(c);
        }
        for (k = 0; k < cands.length && bugs.length < 5; k++) { c = cands[k]; if (bugs.indexOf(c) < 0 && bugs.every(function (b) { return apart(b, c); })) { c.op = OPS[bugs.length]; bugs.push(c); } }
        bugs.forEach(breakIt);
        ready = true; t0 = now; nextSteal = now + STEAL + 4;
        api.hud(T(WORDS.you) + ' 0 · Kūro 0 · ' + bugs.length + ' bugs');
      }
      function breakIt(b) {
        var X = b.x, Y = b.y, Wd = b.w, H = b.h;
        if (b.op === 'shift') { var dx = 10 + Math.round(Math.random() * 6), dy = 5; px.fillStyle = avg(b); px.fillRect(X, Y, Wd, H); px.drawImage(orig, X, Y, Wd, H, X + dx, Y + dy, Wd, H); b.w += dx; b.h += dy; }
        else if (b.op === 'hue') { var id = px.getImageData(X, Y, Wd, H), p = id.data; for (var i = 0; i < p.length; i += 4) { var r = p[i]; p[i] = p[i + 2]; p[i + 2] = p[i + 1]; p[i + 1] = r; } px.putImageData(id, X, Y); }
        else if (b.op === 'erase') { px.fillStyle = avg(b); px.fillRect(X, Y, Wd, H); }
        else if (b.op === 'dup') { var sx = X + Wd + 10 < LW - Wd ? X + Wd : X - Wd; px.drawImage(orig, Math.max(0, sx), Y, Wd, H, X, Y, Wd, H); }
        else if (b.op === 'pix') { var s = document.createElement('canvas'); s.width = Math.max(2, Wd / 9 | 0); s.height = Math.max(2, H / 9 | 0); s.getContext('2d').drawImage(orig, X, Y, Wd, H, 0, 0, s.width, s.height); px.imageSmoothingEnabled = false; px.drawImage(s, 0, 0, s.width, s.height, X, Y, Wd, H); px.imageSmoothingEnabled = true; }
        else if (b.op === 'flip') { px.save(); px.translate(X + Wd, Y); px.scale(-1, 1); px.drawImage(orig, X, Y, Wd, H, 0, 0, Wd, H); px.restore(); }
      }
      function avg(b) {   // the colour around a box, to paint a hole the page's own colour
        var d1 = ox.getImageData(Math.max(0, b.x - 3), Math.max(0, b.y - 3), 2, 2).data, d2 = ox.getImageData(Math.min(LW - 2, b.x + b.w + 2), Math.min(LH - 2, b.y + b.h + 2), 2, 2).data;
        return 'rgb(' + ((d1[0] + d2[0]) >> 1) + ',' + ((d1[1] + d2[1]) >> 1) + ',' + ((d1[2] + d2[2]) >> 1) + ')';
      }
      if (im.complete && im.naturalWidth) build(); else im.onload = function () { build(); };

      /* ---- the music: slow, a little nervous when Kūro is about to find one ---- */
      var CH = [[50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 59], [45, 49, 52, 55]];
      var seq = api.seq(84, function (i, t) {
        var st = i % 16, bar = Math.floor(i / 16) % 4;
        if (st === 0 || st === 10) au.kick(t, 0.35);
        if (st === 4 || st === 12) au.tek(t, 0.09);
        if (st % 4 === 0) au.tone(api.NOTE(CH[bar][st / 4] + 12), 0.5, 'triangle', 0.05, t, 'm');
        if (st === 0) au.tone(api.NOTE(CH[bar][0] - 12), 0.9, 'sine', 0.18, t, 'm');
        if (!R && nextSteal - now < 3 && st % 2 === 1) au.tek(t, 0.05);
      });

      function resolve(b, who) {
        b.who = who; if (who === 'you') mine++; else his++;
        marks.push({ b: b, who: who, t: now });
        api.hud(T(WORDS.you) + ' ' + mine + ' · Kūro ' + his + ' · ' + (bugs.length - mine - his) + ' bugs');
        api.say(T(who === 'you' ? WORDS.found : WORDS.stole));
        if (mine + his >= bugs.length) finish();
      }
      function finish() {
        if (over) return; over = true;
        var win = mine > his, sec = now - t0;
        if (win) [0, 4, 7, 11].forEach(function (n, k) { au.tone(api.NOTE(62 + n), 0.4, 'triangle', 0.14, au.now() + k * 0.1); });
        api.end({ win: win, score: mine * 100 + (win ? Math.max(0, Math.round((90 - sec) * 4)) : 0), hold: 1300,
          title: T(win ? WORDS.win : WORDS.lose), line: T(win ? WORDS.winL : WORDS.loseL).replace('{n}', mine) });
      }
      function tap(e) {
        e.preventDefault(); if (!ready || over) return;
        var p = C.pt(e), hitB = null;
        bugs.forEach(function (b) { if (!b.who && p.x > b.x - 16 && p.x < b.x + b.w + 16 && p.y > b.y - 16 && p.y < b.y + b.h + 16) hitB = b; });
        if (hitB) { resolve(hitB, 'you'); au.tone(880, 0.08, 'square', 0.1); au.tone(1320, 0.12, 'square', 0.1, au.now() + 0.07); }
        else { marks.push({ miss: p, t: now }); au.tone(120, 0.15, 'sawtooth', 0.12); api.say(T(WORDS.miss)); if (!R) nextSteal -= 2; }
      }
      var move = function (e) { ptr = C.pt(e); };
      cv.addEventListener('pointerdown', tap); cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', function () { ptr = null; });
      /* the design, held: a button in the bar, and Space */
      var mb = document.createElement('button'); mb.type = 'button'; mb.className = 'arc-btn arc-ghost arc-mock'; mb.textContent = T(WORDS.mock);
      var bar = api.root.querySelector('.arc-bar'); bar.insertBefore(mb, bar.children[1]);
      var on = function (e) { e.preventDefault(); hold = true; mb.setAttribute('aria-pressed', 'true'); }, off = function () { hold = false; mb.setAttribute('aria-pressed', 'false'); };
      mb.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { mb.addEventListener(ev, off); });
      var kd = function (e) { if (e.key === ' ') { e.preventDefault(); hold = true; } }, ku = function (e) { if (e.key === ' ') hold = false; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);

      /* ---- draw helpers ---- */
      function ink(b, col, k) {   // a hand-drawn ellipse: two passes, a little off
        var cx = b.x + b.w / 2, cy = b.y + b.h / 2, rx = b.w / 2 + 14, ry = b.h / 2 + 12;
        x.strokeStyle = col; x.lineWidth = 3.5; x.lineCap = 'round';
        for (var p = 0; p < 2; p++) { x.beginPath(); for (var a = 0; a <= Math.PI * 2 * Math.min(1, k) + 0.3; a += 0.15) { var j = 1 + Math.sin(a * 3 + p * 2 + b.x) * 0.04; var X = cx + Math.cos(a - 0.6) * rx * j + p * 2, Y = cy + Math.sin(a - 0.6) * ry * j - p; a ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
      }
      function paw(cx, cy, s, col) {
        x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy + 4 * s, 9 * s, 7 * s, 0, 0, Math.PI * 2); x.fill();
        [[-9, -6], [-3, -11], [4, -11], [10, -6]].forEach(function (o) { x.beginPath(); x.ellipse(cx + o[0] * s, cy + o[1] * s, 3.4 * s, 4.2 * s, 0, 0, Math.PI * 2); x.fill(); });
      }

      api.loop(function (dt, t) {
        now = t;
        if (!ready) { x.fillStyle = '#0f1420'; x.fillRect(0, 0, LW, LH); return; }
        /* Kūro walks to his next find, then puts his paw on it */
        if (!R && !over && now >= nextSteal) {
          var left = bugs.filter(function (b) { return !b.who; });
          if (left.length) { kuroTo = left[Math.floor(Math.random() * left.length)]; }
          nextSteal = now + STEAL;
        }
        if (kuroTo) {
          var tx = kuroTo.x + kuroTo.w / 2; kuroX += Math.sign(tx - kuroX) * Math.min(Math.abs(tx - kuroX), 420 * dt);
          if (Math.abs(tx - kuroX) < 2) { if (!kuroTo.who) { resolve(kuroTo, 'kuro'); au.tone(700, 0.12, 'sine', 0.12, 0, null, 480); au.tone(520, 0.18, 'sine', 0.1, au.now() + 0.12, null, 660); } kuroTo = null; }
        }
        x.drawImage(hold ? orig : prod, 0, 0);
        // the inspector: grid, rulers, the label of the build
        x.strokeStyle = 'rgba(60,180,255,.10)'; x.lineWidth = 1; x.beginPath();
        for (var gx = 0; gx < LW; gx += 24) { x.moveTo(gx + 0.5, 0); x.lineTo(gx + 0.5, LH); } for (var gy = 0; gy < LH; gy += 24) { x.moveTo(0, gy + 0.5); x.lineTo(LW, gy + 0.5); } x.stroke();
        x.fillStyle = 'rgba(10,14,24,.86)'; x.fillRect(0, 0, LW, 14); x.fillRect(0, 0, 14, LH);
        x.fillStyle = '#7fc8ff'; for (var rx = 0; rx < LW; rx += 24) x.fillRect(rx, rx % 96 ? 9 : 4, 1, rx % 96 ? 5 : 10); for (var ry = 0; ry < LH; ry += 24) x.fillRect(ry % 96 ? 9 : 4, ry, ry % 96 ? 5 : 10, 1);
        x.font = '600 11px "Geist Mono", ui-monospace, monospace'; x.textAlign = 'left';
        var tag = (hold ? 'maquette' : 'prod') + ' · ' + pg[1]; x.fillStyle = hold ? '#2f6b3a' : '#c0392b'; x.fillRect(LW - 14 - (tag.length * 7 + 14), 20, tag.length * 7 + 14, 18); x.fillStyle = '#fff'; x.fillText(tag, LW - 14 - tag.length * 7 - 7, 33);
        // the marks
        marks.forEach(function (m) {
          var k = Math.min(1, (now - m.t) / 0.25);
          if (m.miss) { if (now - m.t > 0.7) return; x.strokeStyle = 'rgba(192,57,43,' + (1 - (now - m.t) / 0.7) + ')'; x.lineWidth = 3; x.beginPath(); x.moveTo(m.miss.x - 8, m.miss.y - 8); x.lineTo(m.miss.x + 8, m.miss.y + 8); x.moveTo(m.miss.x + 8, m.miss.y - 8); x.lineTo(m.miss.x - 8, m.miss.y + 8); x.stroke(); return; }
          if (m.who === 'you') { ink(m.b, '#e03a2a', M ? k : 1); x.fillStyle = '#e03a2a'; x.font = '900 18px "Archivo Condensed", sans-serif'; x.fillText('✓', m.b.x + m.b.w + 10, m.b.y - 2); }
          else paw(m.b.x + m.b.w / 2, m.b.y + m.b.h / 2, M ? 1.6 + (1 - k) : 1.6, 'rgba(20,16,14,.72)');
        });
        // the relaxed mode's hint: a soft glow on one bug after 20 s without a find
        if (R && !over && now - (marks.length ? marks[marks.length - 1].t : t0) > 20) { var hb = bugs.filter(function (b) { return !b.who; })[0]; if (hb) { x.strokeStyle = 'rgba(255,220,120,' + (0.35 + 0.25 * Math.sin(now * 4)) + ')'; x.lineWidth = 6; x.strokeRect(hb.x - 8, hb.y - 8, hb.w + 16, hb.h + 16); } }
        // Kūro, a small black shape walking the bottom edge, and his clock
        if (!R) {
          var kp = Math.max(0, Math.min(1, 1 - (nextSteal - now) / STEAL));
          x.fillStyle = 'rgba(10,14,24,.86)'; x.fillRect(14, LH - 10, LW - 14, 10); x.fillStyle = kp > 0.75 ? '#ff5a3c' : '#7fc8ff'; x.fillRect(14, LH - 10, (LW - 14) * kp, 10);
          paw(Math.max(30, Math.min(LW - 20, kuroX)), LH - 30 + (M ? Math.abs(Math.sin(now * 10)) * -3 : 0), 1, '#14100e');
        }
        // the crosshair that reads its coordinates
        if (ptr && !over) {
          x.strokeStyle = 'rgba(127,200,255,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(ptr.x, 14); x.lineTo(ptr.x, LH); x.moveTo(14, ptr.y); x.lineTo(LW, ptr.y); x.stroke();
          x.fillStyle = '#7fc8ff'; x.font = '600 10px "Geist Mono", monospace'; x.fillText(Math.round(ptr.x) + ', ' + Math.round(ptr.y), ptr.x + 6, ptr.y - 6);
        }
      });
      return { stop: function () { seq.stop(); cv.removeEventListener('pointerdown', tap); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); } };
    }
  });
})();
