/* Numidea Labs — the arcade: « La route de Kūro » (the 404's game, assets/arcade/arcade.js). Level 2, 2026-11-30.
   The lost page ran off through the Casbah at night; Kūro runs after it, to the workshop that stayed open.
   The choice is the game (owner, 2026-11-30: « voir un joueur décider de monter sur les toits parce qu'il a compris ce
   qu'il pouvait y gagner »). Three times the street forks under a market awning: land on the awning and it throws Kūro
   up onto the roofs, where the golden pages are worth three and a kana seal hangs over the widest gap, but every gap
   is a fall back into the street and a lantern; or stay down in the street, where pages are easy and a stray dog
   waits in the second quarter (he does not climb). The golden pages glint on the roofs before the fork, so the
   offer is seen before it is taken. Something in the alleys is eating pages; in the last stretch it comes out and
   chases Kūro to the workshop door, and the pages he carries are what he throws it to keep his lanterns. What is
   left rebuilds the page: the end says how much of it.
   Controls: tap, click, Space, ↑ or W to jump, again in the air for a second jump. Everything on the darbuka's beat.
   Hazards are announced at the panel's edge before they enter it, at their own height, so a phone reads them early.
   Rules: three lanterns (relaxed mode keeps them, the falls and the bites only cost pages); one Encre reward per
   game (the shell); the three seals are the hidden challenge (an extra sticker, never Encre).
   Drawn here in canvas 2D, provisional flats in ink: the owner's painted layers (Magnific) replace the
   procedural Casbah later through LAYERS. Kūro is the map's walk sheet (one copy). */
(function () {
  'use strict';
  var A = window.NumideaArcade; if (!A) return;
  var L = {
    how: { fr: 'La page s’est enfuie dans la Casbah. Ramène-la à l’atelier. Saute sur un auvent pour monter sur les toits : les pages dorées valent triple, mais chaque chute coûte une lanterne. En bas, la rue est plus sûre. Deuxième appui en l’air : double saut.',
      en: 'The page ran off into the Casbah. Bring it back to the workshop. Land on an awning to climb to the rooftops: golden pages are worth three, but every fall costs a lantern. Down in the street it’s safer. Press again in the air to double jump.',
      ar: 'هربت الصفحة إلى القصبة. أعِدها إلى الورشة. اقفز على مظلّة لتصعد إلى السطوح: الصفحات الذهبية بثلاثة، لكن كل سقطة تكلّفك فانوسًا. في الشارع الأمان أكثر. اضغط مرة ثانية في الهواء لقفزة مزدوجة.' },
    keys: { fr: 'Espace, ↑ ou W : sauter · Échap : quitter', en: 'Space, ↑ or W: jump · Esc: quit', ar: 'Space أو ↑ أو W: قفز · Esc: خروج' },
    pages: { fr: 'Pages', en: 'Pages', ar: 'صفحات' },
    fork1: { fr: 'L’auvent te propulse sur les toits. Pages dorées là-haut, mais un trou = une lanterne.', en: 'The awning throws you onto the roofs. Golden pages up there, but a gap costs a lantern.', ar: 'المظلّة ترفعك إلى السطوح. فوق صفحات ذهبية، لكن كل فجوة بفانوس.' },
    fork2: { fr: 'Un chien rôde dans la rue. Lui, il ne monte pas sur les toits.', en: 'A dog prowls the street. He doesn’t climb roofs.', ar: 'كلب يتجوّل في الشارع. هو ما يطلعش للسطوح.' },
    fork3: { fr: 'Dernière montée. Le dernier sceau est tout en haut.', en: 'Last climb. The last seal is right at the top.', ar: 'آخر صعود. الختم الأخير في الأعلى.' },
    eater: { fr: 'Tu as vu, dans la ruelle ? Quelque chose mange les pages.', en: 'Did you see that, in the alley? Something is eating pages.', ar: 'شفت في الزنقة؟ حاجة راهي تاكل الصفحات.' },
    chase: { fr: 'Il nous suit ! Cours jusqu’à l’atelier !', en: 'It’s after us! Run to the workshop!', ar: 'راهو يتبعنا! اجرِ حتى الورشة!' },
    fed: { fr: 'Il a avalé {n} pages. Il ralentit.', en: 'It swallowed {n} pages. It slows down.', ar: 'بلع {n} صفحات. تباطأ.' },
    lost1: { fr: 'Plus qu’une lanterne.', en: 'One lantern left.', ar: 'بقي فانوس واحد.' },
    roof: { fr: 'Sur les toits.', en: 'On the roofs.', ar: 'فوق السطوح.' },
    seal: { fr: 'Un sceau ! ({n}/3)', en: 'A seal! ({n}/3)', ar: 'ختم! ({n}/3)' },
    pw: { magnet: { fr: 'Aimant à pages', en: 'Page magnet', ar: 'مغناطيس الصفحات' }, shield: { fr: 'Bouclier d’encre', en: 'Ink shield', ar: 'درع الحبر' }, turbo: { fr: 'Turbo', en: 'Turbo', ar: 'تيربو' } },
    hit: { fr: 'PAF !', en: 'BAM!', ar: 'بام!' }, bonk: { fr: 'BONG !', en: 'BONK!', ar: 'بونغ!' }, gulp: { fr: 'GLOUP', en: 'GULP', ar: 'غلب' },
    win1: { fr: 'La page est réparée', en: 'The page is mended', ar: 'الصفحة رجعت كاملة' },
    win2: { fr: 'La page tient, avec des trous', en: 'The page holds, with holes', ar: 'الصفحة صامدة، بثقوب' },
    win3: { fr: 'Une page en lambeaux', en: 'A page in tatters', ar: 'صفحة ممزّقة' },
    winL: { fr: 'Kūro rapporte {n} pages sur {m}. La page perdue est reconstituée à {p} %.{e}', en: 'Kūro brings back {n} pages of {m}. The lost page is {p}% rebuilt.{e}', ar: 'كورو أعاد {n} صفحة من {m}. الصفحة الضائعة رجعت بنسبة {p}%.{e}' },
    winE: { fr: ' Le Mangeur en a avalé {k}.', en: ' The Page-eater swallowed {k}.', ar: ' الآكل بلع {k}.' },
    lose: { fr: 'Plus de lanternes', en: 'Out of lanterns', ar: 'نفدت الفوانيس' },
    loseL: { fr: 'Les toits paient plus, mais les trous ne pardonnent pas. Le mode tranquille garde les lanternes.', en: 'Roofs pay more, but the gaps don’t forgive. Relaxed mode keeps the lanterns.', ar: 'السطوح تربّح أكثر، لكن الفجوات ما ترحمش. الوضع الهادئ يحفظ الفوانيس.' },
    sRoof: { fr: 'Toits pris', en: 'Roofs taken', ar: 'السطوح' }, sLamp: { fr: 'Lanternes', en: 'Lanterns', ar: 'فوانيس' }, sSeal: { fr: 'Sceaux', en: 'Seals', ar: 'أختام' }
  };
  var LW = 600, LH = 400, GY = 346, RY = 212, KX = 96, PPB = 150, AW = GY - 52;   // street top, roof top, Kūro's x, px per beat, awning top
  var BPM = [112, 124, 138];
  var SCALE = [62, 63, 66, 67, 69, 70, 72, 74];                // Hijaz on D
  var TUNE = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 6, 7, 6, 4, 3, 2, 0, 2, 4, 7, 6, 5, 4, 3, 2, 1, 0];
  var INK = '#0d0a08';

  A.def('runner', {
    how: L.how, keys: L.keys,
    start: function (api) {
      var T = api.words, R = api.relaxed, M = api.motion, au = api.audio;
      var C = api.canvas(LW, LH), x = C.x;
      var spr = api.img('/carte/img/kuro-walk.webp');
      var K = api.kit({ label: T(L.pages), count: '0' });
      var rnd = function (a, b) { return a + Math.random() * (b - a); };

      /* ---------- the course, in beats ---------- */
      var plats = [], obs = [], pages = [], pows = [], seals = [], forks = [], dogs = [], eaters = [], b = 4;   // one empty bar
      var P = function (beat) { return beat * PPB; };
      var line = function (from, n, step, y, v) { for (var i = 0; i < n; i++) pages.push({ x: P(from + i * step), y: y, v: v || 1 }); };
      var secAt = [], split = [];
      BPM.forEach(function (bpm, si) {
        secAt.push(b);
        // two street bars
        line(b + 0.5, 4, 0.5, GY - 30); obs.push({ k: si ? 'cart' : 'borne', x: P(b + 4) }); line(b + 5.5, 3, 0.5, GY - 120);
        if (si) obs.push({ k: 'pig', x: P(b + 7), y: GY - 36 });
        b += 8;
        // the fork: the awning, and the golden pages already glinting up on the first roof
        var f = { x: P(b + 1), sec: si, said: 0, took: 0 }; forks.push(f);
        plats.push({ x0: f.x, x1: f.x + 150, y: AW, bounce: 1 });
        var r0 = f.x + 230, r1 = P(b + 22), bx = r0, gi = 0;
        var gaps = [[90, 110, 120], [100, 130, 150, 120], [110, 160, 140, 170]][si];
        while (bx < r1) {
          var wid = gi < gaps.length ? (gi === 1 ? rnd(400, 440) : rnd(260, 340)) : r1 - bx; if (bx + wid > r1) wid = r1 - bx;
          plats.push({ x0: bx, x1: bx + wid, y: RY, roof: 1 });
          for (var px = bx + 60; px < bx + wid - 40; px += 140) pages.push({ x: px, y: RY - 32 - (gi % 2) * 40, v: 3 });
          if (gi === 1 && wid > 200) obs.push({ k: 'dish', x: bx + wid * 0.5, y: RY, lvl: 1 });
          if (gi < gaps.length) {
            var g = gaps[gi];
            if (gi === gaps.length - 1) seals.push({ x: bx + wid + g / 2, y: RY - 128 });
            else pages.push({ x: bx + wid + g / 2, y: RY - 70, v: 3 });
            if (si && gi === 2) obs.push({ k: 'pig', x: bx + wid * 0.5, y: RY - 30, lvl: 1 });
            bx += wid + g; gi++;
          } else bx = r1;
        }
        split.push([r0, r1]);
        // the street under the roofs: plain pages, the cart, a pothole, low and high pigeons; the dog in quarter 2
        line(b + 3, 6, 0.5, GY - 30); obs.push({ k: 'hole', x: P(b + 7) }); line(b + 9, 4, 0.5, GY - 100);
        obs.push({ k: si > 1 ? 'cart' : 'borne', x: P(b + 12) }); obs.push({ k: 'pig', x: P(b + 15), y: si ? GY - 34 : GY - 96 }); line(b + 16, 6, 0.5, GY - 30);
        obs.push({ k: 'borne', x: P(b + 20) });
        if (si === 1) dogs.push({ at: P(b + 3), until: P(b + 22) });
        pows.push({ x: si === 1 ? r0 + 420 : P(b + 10), y: si === 1 ? RY - 40 : GY - 40, k: ['magnet', 'shield', 'turbo'][si] });
        b += 24;
        // the steps down: the last roof ends, the street takes everyone back
        line(b + 1, 4, 0.5, GY - 30);
        if (si < 2) eaters.push({ x: P(b + 2.5), shown: 0, sec: si });   // the alley where it is glimpsed, right after the steps down
        b += 4;
      });
      var chase0 = P(b), END = P(b + 20);
      line(b + 2, 4, 0.5, GY - 30); obs.push({ k: 'borne', x: P(b + 6) }); obs.push({ k: 'pig', x: P(b + 9), y: GY - 34 }); line(b + 10, 4, 0.5, GY - 100);
      obs.push({ k: 'hole', x: P(b + 13) }); obs.push({ k: 'cart', x: P(b + 16) }); line(b + 17, 3, 0.5, GY - 30);
      var bites = [P(b + 4), P(b + 11), P(b + 15)];
      // what a perfect run can carry: the street outside the splits, plus the better side of each split
      var maxV = 0; pages.forEach(function (p) { var inS = split.some(function (s) { return p.x > s[0] - 260 && p.x < s[1]; }); if (!inS) maxV += p.v; });
      split.forEach(function (s) { var r = 0, st = 0; pages.forEach(function (p) { if (p.x > s[0] - 260 && p.x < s[1]) { if (p.y < RY) r += p.v; else st += p.v; } }); maxV += Math.max(r, st); });

      /* ---------- state ---------- */
      var s = 0, sec = 0, ky = GY, vy = 0, air = 0, jumps = 0, on = null, lives = 3, inv = 0, got = 0, eaten = 0, note = 0, combo = 0;
      var roofs = 0, sealN = 0, power = null, powT = 0, shield = 0, freeze = 0, shake = 0, flash = 0, banners = [], parts = [], over = false, started = false, arrived = 0;
      var hl = [], bonus = 0, dog = null, eat = null, low = 0, comeback = 0, onRoof = 0, warned = {};
      var stars = []; for (var i = 0; i < 60; i++) stars.push([Math.random() * LW, Math.random() * 190, Math.random() * 1.5 + 0.3, Math.random() * 6]);
      K.meter(3, 3, R); K.face('y', 'focus'); K.face('k', 'squint'); K.prog(0);

      /* ---------- music: maqsum on the darbuka; the roofs add a high line, the chase doubles the kick ---------- */
      var seq = api.seq(BPM[0], function (i, t) {
        if (!started || over) return;
        var st = i % 16;
        if (st === 0 || st === 8) au.doum(t, 0.55);
        if (st === 2 || st === 6 || st === 12) au.tek(t, 0.14);
        if (st === 14 && sec) au.tek(t, 0.1);
        if (st === 0 || st === 10) au.tone(api.NOTE(st ? 45 : 38), 0.28, 'triangle', 0.22, t, 'm');
        if (onRoof && st % 2 === 0) au.tone(api.NOTE(SCALE[[0, 2, 4, 2, 0, 4, 6, 4][st / 2]] + 24), 0.08, 'square', 0.03, t, 'm');
        if (s > chase0 ? st % 4 === 0 : sec > 1 && st % 8 === 0) au.kick(t, 0.45);
      });

      /* ---------- input ---------- */
      var jump = function () {
        if (over || !started) return;
        if (!air) { vy = -780; air = 1; jumps = 1; on = null; au.tone(520, 0.08, 'square', 0.07, 0, null, 880); }
        else if (jumps < 2) { vy = -660; jumps = 2; au.tone(700, 0.08, 'square', 0.07, 0, null, 1200); burst(KX + 20, ky - 6, '#f3e8d2', 6, 1); }
      };
      var down = function (e) { if (e.button > 0) return; e.preventDefault(); jump(); };
      api.stage.addEventListener('pointerdown', down);
      var key = function (e) { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (!e.repeat) jump(); } };
      document.addEventListener('keydown', key);

      function burst(px, py, col, n, small) { for (var i = 0; i < n; i++) parts.push({ x: px, y: py, vx: rnd(-1, 1) * (small ? 120 : 260), vy: -Math.random() * (small ? 160 : 380) - 40, s: small ? 3 : rnd(4, 9), c: col, life: rnd(0.6, 1.1), r: Math.random() * 6 }); }
      function bang(t, big, col) { banners.push({ t: t, big: big, col: col || '#ff5a3c', life: big ? 1.1 : 0.6 }); }
      function hud() { K.count(String(got)); K.combo(combo, '×'); K.meter(lives, 3, R); }

      /* a hit: the shield takes it, else the eater takes pages in the chase, else a lantern */
      function hurt(why) {
        if (inv > 0 || over) return;
        if (power === 'turbo' && why !== 'fall') return;
        combo = 0; inv = 1.2; hl.push(why + '@' + Math.round(s / PPB) + (onRoof ? 'r' : ''));
        if (shield) { shield = 0; power = null; au.noise(0.2, 0.25, 0, 900); burst(KX + 20, ky - 30, '#7fb3ff', 10, 1); hud(); return; }
        au.noise(0.25, 0.35, 0, 200); au.tone(110, 0.3, 'sawtooth', 0.15, 0, null, 50);
        burst(KX + 20, ky - 30, '#d8d1c4', 10); burst(KX + 20, ky - 30, '#c0392b', 6);
        if (M) { shake = 0.3; flash = 0.08; freeze = 0.09; }
        bang(T(L.hit), 0);
        K.face('y', 'wide', 900);
        if (R) { hud(); return; }
        lives--; hud();
        if (lives === 1) { low = 1; K.face('y', 'sour'); K.line(T(L.lost1), 'y', 1800); }
        if (lives <= 0) finish(false);
      }
      function finish(win) {
        if (over) return; over = true; K.prog(1);
        if (win) [0, 4, 7, 12].forEach(function (n, k) { au.tone(api.NOTE(62 + n), 0.5, 'triangle', 0.16, au.now() + k * 0.12); });
        else au.tone(220, 0.6, 'sawtooth', 0.12, 0, null, 70);
        var pct = Math.min(100, Math.round(got / maxV * 100)), rank = !win ? '' : pct >= 75 && lives === 3 && !R ? 'S' : pct >= 55 ? 'A' : pct >= 30 ? 'B' : 'C';
        api.end({ win: win, score: got * 10 + bonus + (win ? lives * 50 : 0) + sealN * 100, hold: win ? 1500 : 1000, rank: rank, secret: win && sealN === 3,
          face: !win ? 'tired' : rank === 'S' || rank === 'A' ? 'laugh' : rank === 'B' ? 'smug' : 'shy',
          title: T(!win ? L.lose : pct >= 75 ? L.win1 : pct >= 40 ? L.win2 : L.win3),
          line: win ? T(L.winL).replace('{n}', got).replace('{m}', maxV).replace('{p}', pct).replace('{e}', eaten ? T(L.winE).replace('{k}', eaten) : '') : T(L.loseL),
          stats: [[T(L.pages), got + ' / ' + maxV], [T(L.sRoof), roofs + ' / 3'], [T(L.sLamp), R ? '∞' : lives + ' / 3'], [T(L.sSeal), sealN + ' / 3']] });
      }

      /* ---------- drawing: ink flats ---------- */
      var ol = function (w) { x.lineWidth = w || 2.5; x.strokeStyle = INK; x.stroke(); };
      function rr(px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
      function house(px, base, w, h, seed, tone) {   // a Casbah house: a white cube, a dark door arch, a window or two
        x.fillStyle = tone; x.fillRect(px, base - h, w, h);
        x.fillStyle = 'rgba(13,10,8,.55)'; var dx = px + w * (0.25 + (seed % 3) * 0.18);
        x.beginPath(); x.moveTo(dx, base); x.lineTo(dx, base - h * 0.32); x.arc(dx + 7, base - h * 0.32, 7, Math.PI, 0); x.lineTo(dx + 14, base); x.fill();
        if (seed % 2) { x.fillStyle = seed % 5 ? '#ffcf7a' : 'rgba(13,10,8,.6)'; x.fillRect(px + w * 0.62, base - h * 0.72, 7, 9); }
      }
      function farCity(off) {
        var tile = 360, o = -(off % tile);
        for (var t0 = o - tile; t0 < LW + tile; t0 += tile) {
          var id = Math.floor((off + t0 - o) / tile);
          for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) {
            var sd = (id * 31 + r * 7 + c * 13) & 255;
            house(t0 + c * 60 + (r % 2) * 22, 286 - r * 26 + (sd % 9), 44 + sd % 16, 30 + sd % 14, sd, r % 2 ? '#8b8fae' : '#9ea1bd');
          }
          if (id % 2 === 0) { var mx = t0 + 210; x.fillStyle = '#7d809f'; x.fillRect(mx, 150, 26, 120); x.fillRect(mx - 4, 146, 34, 8); x.fillRect(mx + 6, 124, 14, 24); x.fillStyle = '#ffcf7a'; x.fillRect(mx + 10, 172, 6, 10); }
        }
      }
      function midRow(off) {   // facades behind the street: shutters, laundry, dishes
        var tile = 240, o = -(off % tile);
        for (var t0 = o - tile; t0 < LW + tile; t0 += tile) {
          var id = Math.floor((off + t0 - o) / tile), sd = (id * 53) & 255;
          x.fillStyle = sd % 2 ? '#d9d2c6' : '#cfc6b8'; x.fillRect(t0, 228, tile - 8, GY - 228);
          x.fillStyle = '#2f5d8a'; x.fillRect(t0 + 30, 252, 18, 24); x.fillRect(t0 + 150, 252, 18, 24);
          x.fillStyle = '#ffcf7a'; if (sd % 3) x.fillRect(t0 + 34, 256, 10, 16);
          x.strokeStyle = 'rgba(13,10,8,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(t0 + 50, 244); x.quadraticCurveTo(t0 + 100, 256, t0 + 150, 244); x.stroke();
          ['#c0392b', '#f3e8d2', '#2f5d8a'].forEach(function (cl, k) { x.fillStyle = cl; x.fillRect(t0 + 66 + k * 24, 248 + k, 12, 14); });
          x.fillStyle = 'rgba(13,10,8,.35)'; x.fillRect(t0, 228, tile - 8, 4);
        }
      }
      function lamp(px) { x.fillStyle = INK; x.fillRect(px, GY - 120, 5, 120); x.fillRect(px - 10, GY - 124, 24, 6);
        var g = x.createRadialGradient(px + 2, GY - 112, 2, px + 2, GY - 112, 70); g.addColorStop(0, 'rgba(255,207,122,.55)'); g.addColorStop(1, 'rgba(255,207,122,0)'); x.fillStyle = g; x.fillRect(px - 70, GY - 182, 144, 140); }
      function page(px, py, v, k) {
        x.save(); x.translate(px, py); x.rotate(Math.sin(k * 3 + px * 0.02) * 0.25);
        if (v > 1) { x.fillStyle = 'rgba(255,200,80,.35)'; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); }
        x.beginPath(); x.moveTo(-10, -13); x.lineTo(10, -13); x.lineTo(12, 12); x.lineTo(-11, 12); x.closePath(); x.fillStyle = v > 1 ? '#ffd36b' : '#f6efe0'; x.fill(); ol(2);
        x.fillStyle = v > 1 ? '#9a6b12' : '#5a4c3e'; x.fillRect(-6, -6, 12, 2); x.fillRect(-6, -1, 9, 2); x.fillRect(-6, 4, 11, 2);
        x.restore();
      }
      function drawObs(o, px) {
        var y = o.y || GY;
        if (o.k === 'borne') { rr(px - 13, y - 46, 26, 46, 3); x.fillStyle = '#ece4d4'; x.fill(); ol(); x.beginPath(); x.moveTo(px - 15, y - 40); x.quadraticCurveTo(px, y - 60, px + 15, y - 40); x.closePath(); x.fillStyle = '#c0392b'; x.fill(); ol(2); }
        else if (o.k === 'cart') { rr(px - 30, y - 58, 60, 40, 3); x.fillStyle = '#8a5a34'; x.fill(); ol(); x.fillStyle = '#e67e22'; for (var k = 0; k < 4; k++) { x.beginPath(); x.arc(px - 20 + k * 13, y - 62, 7, 0, 7); x.fill(); ol(1.5); }
          x.beginPath(); x.arc(px - 16, y - 10, 10, 0, 7); x.arc(px + 16, y - 10, 10, 0, 7); x.fillStyle = '#3a3029'; x.fill(); ol(2); }
        else if (o.k === 'dish') { x.beginPath(); x.ellipse(px, y - 22, 9, 20, -0.5, 0, 7); x.fillStyle = '#e8e8ee'; x.fill(); ol(2); x.fillStyle = INK; x.fillRect(px - 2, y - 14, 4, 14); }
        else if (o.k === 'hole') { x.fillStyle = '#060509'; x.beginPath(); x.ellipse(px + 50, GY + 10, 56, 12, 0, 0, 7); x.fill(); x.strokeStyle = '#4a4555'; x.lineWidth = 2; x.stroke(); }
        else if (o.k === 'pig') { var fy = o.y + Math.sin(o.t * 9) * 4, fl = Math.sin(o.t * 22) > 0;
          x.beginPath(); x.ellipse(px, fy, 15, 10, 0, 0, 7); x.fillStyle = '#9aa0b4'; x.fill(); ol(2);
          x.beginPath(); x.arc(px - 13, fy - 6, 7, 0, 7); x.fillStyle = '#7d8398'; x.fill(); ol(2); x.fillStyle = '#e67e22'; x.fillRect(px - 23, fy - 6, 5, 3);
          x.beginPath(); x.moveTo(px - 2, fy - 4); x.lineTo(px + 10, fy + (fl ? -22 : 14)); x.lineTo(px + 16, fy - 2); x.closePath(); x.fillStyle = '#c3c7d6'; x.fill(); ol(1.5); }
      }
      function inkBlob(px, py, sc, eatT, t) {   // the Page-eater: ink with paper teeth and two white eyes
        x.save(); x.translate(px, py); x.scale(sc, sc);
        x.beginPath(); for (var a = 0; a <= 6.3; a += 0.35) { var r = 46 + Math.sin(a * 3 + t * 5) * 6 + Math.sin(a * 7 - t * 3) * 3; x.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.9); }
        x.closePath(); x.fillStyle = '#07060a'; x.fill(); x.strokeStyle = '#3d2a4f'; x.lineWidth = 3; x.stroke();
        var m = 8 + Math.abs(Math.sin(eatT * 10)) * 18; x.fillStyle = '#4a0f14'; x.beginPath(); x.ellipse(14, 12, 26, m, 0, 0, 7); x.fill();
        x.fillStyle = '#f6efe0'; for (var k = 0; k < 5; k++) { x.beginPath(); x.moveTo(-8 + k * 10, 12 - m); x.lineTo(-3 + k * 10, 12 - m + 9); x.lineTo(2 + k * 10, 12 - m); x.fill(); }
        x.beginPath(); x.ellipse(-4, -16, 8, 11, 0.2, 0, 7); x.ellipse(24, -14, 7, 10, -0.2, 0, 7); x.fill();
        x.fillStyle = INK; x.beginPath(); x.arc(-1, -14, 3.5, 0, 7); x.arc(26, -12, 3, 0, 7); x.fill();
        x.restore();
      }
      function dogDraw(px, py, t, lunge) {
        x.save(); x.translate(px, py); var l = Math.sin(t * 20) * 5;
        x.beginPath(); x.ellipse(0, -26, 30, 13, lunge ? -0.25 : 0, 0, 7); x.fillStyle = '#b08a5a'; x.fill(); ol(2.5);
        x.beginPath(); x.ellipse(30, -38, 12, 10, 0, 0, 7); x.fill(); ol(2.5); x.beginPath(); x.moveTo(26, -46); x.lineTo(30, -58); x.lineTo(35, -46); x.fill(); ol(2);
        x.fillStyle = INK; x.fillRect(36, -40, 3, 3); x.fillRect(40, -34, 6, 3);
        x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(-18, -18); x.lineTo(-22 + l, 0); x.moveTo(-6, -18); x.lineTo(-2 - l, 0); x.moveTo(12, -18); x.lineTo(10 + l, 0); x.moveTo(22, -18); x.lineTo(26 - l, 0); x.stroke();
        x.beginPath(); x.moveTo(-28, -30); x.quadraticCurveTo(-42, -40 + l, -44, -50); x.stroke();
        x.restore();
      }
      function chip(py, col) { x.save(); x.translate(LW - 18, py); x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fillStyle = col || '#ff5a3c'; x.fill(); ol(2.5); x.fillStyle = '#fff7ec'; x.font = '900 18px "Archivo Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('!', 0, 7); x.restore(); }

      /* ---------- the loop ---------- */
      /* a read-only probe for the repo's play test (scripts), on the dialog element: no global, nothing writable */
      api.root.__probe = function () { return { spd: PPB * BPM[sec] / 60 * (power === 'turbo' ? 1.35 : 1), max: maxV, s: s, ky: ky, vy: vy, air: air, on: on ? (on.roof ? 'roof' : on.bounce ? 'awning' : 'street') : null, onRoof: onRoof, lives: lives, got: got, sec: sec, over: over, started: started, roofs: roofs, seals: sealN, eaten: eaten, combo: combo, hl: hl.join(' '),
        next: obs.filter(function (o) { return !o.done && o.x > s + KX - 30 && o.x < s + KX + 260; }).map(function (o) { return { k: o.k, dx: o.x - s - KX, y: o.y || GY, lvl: o.lvl ? 1 : 0 }; }),
        forks: forks.map(function (f) { return f.x - s - KX; }), gaps: plats.filter(function (p) { return p.roof; }).map(function (p) { return [p.x0 - s - KX, p.x1 - s - KX]; }).filter(function (g) { return g[1] > -60 && g[0] < 400; }),
        dog: dog ? dog.st : null, eat: eat ? eat.st : null, seal: seals.filter(function (q) { return !q.got; }).map(function (q) { return q.x - s - KX; }) }; };
      K.ready(function () { started = true; });
      api.loop(function (dt, t) {
        if (freeze > 0) { freeze -= dt; dt = 0; }
        var spd = PPB * BPM[sec] / 60 * (power === 'turbo' ? 1.35 : 1);
        if (started && !over) {
          var ns = secAt.filter(function (q) { return s >= P(q); }).length - 1;
          if (ns > sec) { sec = ns; seq.bpm = BPM[sec]; }
          s += spd * dt;
          // powers wear off
          if (power && power !== 'shield') { powT -= dt; if (powT <= 0) power = null; }
          /* gravity, platforms (one-way, landed on from above), the street with its potholes */
          var feet0 = ky; vy += 2300 * dt; ky += vy * dt;
          var fx0 = s + KX + 8, fx1 = s + KX + 44, landed = null;
          if (vy >= 0) {
            plats.forEach(function (p) { if (fx1 > p.x0 && fx0 < p.x1 && feet0 <= p.y + 2 && ky >= p.y) { if (!landed || p.y < landed.y) landed = p; } });
            if (!landed && power === 'turbo' && on && on.roof && feet0 <= RY + 2 && ky >= RY) landed = { y: RY, roof: 1, ghost: 1 };   // turbo floats over a gap
            var overHole = obs.some(function (o) { return o.k === 'hole' && fx0 > o.x + 6 && fx1 < o.x + 100; });
            if (!landed && ky >= GY && feet0 <= GY + 2 && !overHole) landed = { y: GY };
          }
          if (landed) {
            if (landed.bounce) { vy = -900; air = 1; jumps = 1; on = null; ky = landed.y; au.tone(300, 0.15, 'triangle', 0.15, 0, null, 900); burst(KX + 26, ky, '#c0392b', 8, 1); }
            else { var wasRoof = on && on.roof; ky = landed.y; vy = 0; air = 0; jumps = 0; on = landed;
              if (landed.roof && !onRoof) { onRoof = 1; var f = forks[sec]; if (f && !f.took) { f.took = 1; roofs++; K.face('k', 'wink', 1400); bang(T(L.roof), 0, '#ffd36b'); } }
              if (!landed.roof) onRoof = 0; }
          } else if (on && (fx1 < on.x0 || fx0 > on.x1)) { on = null; air = 1; jumps = Math.max(jumps, 1); }
          if (on && !on.roof && onRoof) onRoof = 0;
          if (ky > GY + 30 && overHole) { hurt('hole'); ky = GY; vy = -760; air = 1; jumps = 1; }
          // fell off the roofs: the street catches him, a lantern goes (unless it is the end of the roof line)
          if (onRoof && !on && ky > RY + 40) { onRoof = 0; var sp = split[sec]; if (!(sp && s + KX > sp[1] - 40)) { hurt('fall'); K.face('k', 'wide', 900); } }
          inv = Math.max(0, inv - dt);

          /* Kūro's box, then everything he can touch */
          var kx0 = s + KX + 4, kx1 = s + KX + 46, ky0 = ky - 50, ky1 = ky - 4;
          pages.forEach(function (p, k) {
            if (p.got) return;
            if (power === 'magnet' && Math.abs(p.x - (s + KX + 25)) < 150 && Math.abs(p.y - (ky - 28)) < 150) { p.x += (s + KX + 25 - p.x) * dt * 8; p.y += (ky - 28 - p.y) * dt * 8; }
            if (p.x > kx0 - 12 && p.x < kx1 + 12 && p.y > ky0 - 16 && p.y < ky1 + 16) {
              p.got = 1; combo++; got += p.v; bonus += combo >= 10 ? p.v * 10 : 0;
              au.tone(api.NOTE(SCALE[TUNE[note % TUNE.length]] + (p.v > 1 ? 24 : 12)), 0.2, 'triangle', 0.18); note++;
              burst(p.x - s, p.y, p.v > 1 ? '#ffd36b' : '#f6efe0', p.v > 1 ? 9 : 5, 1); hud();
              if (low && !comeback && (p.v > 1 || combo >= 8)) { comeback = 1; K.face('y', 'smug', 2000); }
            }
          });
          seals.forEach(function (q) { if (!q.got && q.x > kx0 - 14 && q.x < kx1 + 14 && q.y > ky0 - 18 && q.y < ky1 + 18) { q.got = 1; sealN++; freeze = M ? 0.12 : 0; au.tone(api.NOTE(74), 0.4, 'sine', 0.2); au.tone(api.NOTE(81), 0.5, 'sine', 0.14, au.now() + 0.08); burst(q.x - s, q.y, '#ff5a3c', 12); bang('走', 1, '#ff5a3c'); K.line(T(L.seal).replace('{n}', sealN), 'k', 1500); K.face('k', 'wink', 1200); } });
          pows.forEach(function (q) { if (!q.got && q.x > kx0 - 14 && q.x < kx1 + 14 && q.y > ky0 - 18 && q.y < ky1 + 18) { q.got = 1; power = q.k; powT = q.k === 'turbo' ? 3.5 : 7; if (q.k === 'shield') shield = 1; au.tone(api.NOTE(69), 0.3, 'square', 0.08, 0, null, api.NOTE(81)); bang(T(L.pw[q.k]), 0, '#7fb3ff'); } });
          obs.forEach(function (o) {
            if (o.done || o.k === 'hole') return;
            if (!!o.lvl !== !!onRoof) { if (o.x + 40 < kx0) o.done = 1; return; }
            if (o.k === 'pig') { o.t = (o.t || 0) + dt; o.x -= 70 * dt; }
            var w2 = o.k === 'cart' ? 28 : o.k === 'pig' ? 15 : 12, top = o.k === 'cart' ? GY - 66 : o.k === 'borne' ? GY - 50 : o.k === 'dish' ? RY - 40 : o.y - 10, bot = o.k === 'pig' ? o.y + 10 : (o.y || GY);
            if (o.x + w2 > kx0 + 8 && o.x - w2 < kx1 - 8 && ky1 > top + 4 && ky0 < bot) { o.done = 1; if (power === 'turbo') { burst(o.x - s, top, '#d8d1c4', 10); au.noise(0.15, 0.25, 0, 600); } else hurt(o.k); }
            else if (o.x + w2 < kx0 - 40) o.done = 1;
          });

          /* the forks: Yasser says it once, when the golden pages are on screen and there is still time to choose */
          forks.forEach(function (f) { if (!f.said && f.x - s < LW + 140 && f.x - s > KX + 120) { f.said = 1; K.line(T([L.fork1, L.fork2, L.fork3][f.sec]), 'y', 3200); if (f.sec === 0) K.face('y', 'grin', 2400); } });
          /* the dog: a street thing; he barks from behind, warns, lunges three times; the roofs are out of his reach */
          dogs.forEach(function (g) {
            if (!dog && !g.on && s > g.at - KX && s < g.until) { g.on = 1; dog = { x: -70, st: 'in', t: 0, n: 0, until: g.until }; K.face('k', 'hiss', 1400); au.noise(0.12, 0.2, 0, 700); au.noise(0.12, 0.2, au.now() + 0.18, 700); }
          });
          if (dog) {
            dog.t += dt;
            if (onRoof && dog.st !== 'out') { dog.st = 'out'; dog.t = 0; K.face('k', 'wink', 1200); }
            if (dog.st === 'in') { dog.x += (KX - 70 - dog.x) * dt * 2; if (dog.t > 1.4) { dog.st = 'warn'; dog.t = 0; } }
            else if (dog.st === 'warn') { if (dog.t > 0.55) { dog.st = 'lunge'; dog.t = 0; au.noise(0.1, 0.3, 0, 500); } }
            else if (dog.st === 'lunge') { dog.x = KX - 70 + Math.sin(Math.min(1, dog.t / 0.35) * Math.PI) * 110;
              if (dog.t > 0.12 && dog.t < 0.25 && ky > GY - 34 && !onRoof) hurt('dog');
              if (dog.t > 0.35) { dog.n++; dog.st = dog.n >= 3 || s > dog.until ? 'out' : 'in'; dog.t = 0; } }
            else { dog.x -= 260 * dt; if (dog.x < -120) dog = null; }
          }
          /* the eater: glimpsed in an alley in quarters 1 and 2, then it comes out for the last stretch */
          eaters.forEach(function (e) { if (!e.shown && e.x - s < LW * 0.7) { e.shown = 1; if (e.sec === 1) { K.line(T(L.eater), 'y', 2600); K.face('y', 'side', 1800); } } });
          if (!eat && s > chase0) { eat = { x: -160, t: 0, bite: 0, st: 'in' }; K.line(T(L.chase), 'y', 2200); K.face('y', 'shock', 1600); K.face('k', 'wide', 1600); au.noise(0.6, 0.3, 0, 120); if (M) shake = 0.35; }
          if (eat) {
            eat.t += dt; var home = -10 + Math.sin(eat.t * 2) * 10;
            if (eat.st === 'in') { eat.x += (home - eat.x) * dt * 2; var nb = bites[eat.bite]; if (nb != null && s > nb - 160) { eat.st = 'warn'; eat.w = 0; } }
            else if (eat.st === 'warn') { eat.w += dt; eat.x += (home - eat.x) * dt * 2; if (eat.w > 0.6) { eat.st = 'lunge'; eat.w = 0; au.noise(0.3, 0.3, 0, 150); } }
            else if (eat.st === 'lunge') { eat.w += dt; eat.x = home + Math.sin(Math.min(1, eat.w / 0.45) * Math.PI) * 120;
              if (eat.w > 0.15 && eat.w < 0.3 && ky > GY - 40 && !eat.hit) { eat.hit = 1; bite(); }
              if (eat.w > 0.45) { eat.st = 'in'; eat.bite++; eat.hit = 0; } }
            eat.eatT = Math.max(0, (eat.eatT || 0) - dt);
          }
          function bite() {
            if (power === 'turbo' || shield) { hurt('eat'); return; }
            var bit = Math.max(5, Math.round(got * 0.2)); if (got >= 5) { got -= bit; eaten += bit; combo = 0; eat.eatT = 0.8; inv = 1; for (var q = 0; q < 5; q++) parts.push({ x: KX + 20, y: ky - 30, vx: -rnd(200, 360), vy: -rnd(60, 220), s: 9, c: '#f6efe0', life: 0.7, r: q });
              bang(T(L.gulp), 0, '#f6efe0'); K.line(T(L.fed).replace('{n}', bit), 'k', 1600); K.face('y', 'sour', 1200); au.tone(160, 0.3, 'sawtooth', 0.1, 0, null, 60); hud(); if (M) freeze = 0.1; }
            else hurt('eat');
          }
          if (s >= END - KX - 60) { arrived = 1; if (eat) { bang(T(L.bonk), 1, '#f3e8d2'); au.noise(0.2, 0.4, 0, 300); } finish(true); }
          K.prog(s / END, chase0 / END);
        }
        shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);

        /* ---------- draw ---------- */
        x.save();
        if (shake && M) x.translate(rnd(-1, 1) * 8 * shake / 0.35, rnd(-1, 1) * 5 * shake / 0.35);
        var g = x.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#0a1024'); g.addColorStop(0.55, '#1f2a52'); g.addColorStop(0.85, '#4b4468'); g.addColorStop(1, '#8a5a6a');
        x.fillStyle = g; x.fillRect(-10, -10, LW + 20, GY + 10);
        stars.forEach(function (st) { x.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.5 + st[3]); x.fillStyle = '#f3e8d2'; x.fillRect((st[0] - s * 0.02 + LW * 9) % LW, st[1], st[2], st[2]); });
        x.globalAlpha = 1;
        x.fillStyle = '#f3e8d2'; x.beginPath(); x.arc(470, 96, 18, 0, 7); x.fill(); x.fillStyle = '#16204a'; x.beginPath(); x.arc(478, 90, 16, 0, 7); x.fill();
        farCity(s * 0.12);
        x.fillStyle = 'rgba(10,16,36,.35)'; x.fillRect(-10, 180, LW + 20, GY - 180);
        midRow(s * 0.5);
        // the eater, glimpsed between two facades (it's in the mid layer, it moves with it)
        eaters.forEach(function (e) { var ex = e.x - s; if (ex > -80 && ex < LW + 80) { x.fillStyle = '#05050a'; x.fillRect(ex - 34, 236, 68, GY - 236); inkBlob(ex, GY - 50, 0.55, t, t); } });
        for (var lp = -((s) % 420); lp < LW + 20; lp += 420) lamp(lp + 300);
        // the street
        x.fillStyle = '#2b2830'; x.fillRect(-10, GY, LW + 20, LH - GY + 10);
        x.fillStyle = '#3e3a46'; for (var cb = -((s) % 36); cb < LW; cb += 36) { x.fillRect(cb, GY + 8, 30, 10); x.fillRect(cb + 18, GY + 24, 30, 10); }
        x.fillStyle = INK; x.fillRect(-10, GY, LW + 20, 3);
        // platforms: the awnings and the roofs
        plats.forEach(function (p) {
          var a = p.x0 - s, z = p.x1 - s; if (z < -40 || a > LW + 40) return;
          if (p.bounce) { x.fillStyle = '#3a3029'; x.fillRect(a + 8, p.y, 5, GY - p.y); x.fillRect(z - 13, p.y, 5, GY - p.y);
            x.beginPath(); x.moveTo(a, p.y + 10); x.lineTo(a + 8, p.y - 4); x.lineTo(z - 8, p.y - 4); x.lineTo(z, p.y + 10); x.closePath(); x.fillStyle = '#c0392b'; x.fill(); ol();
            x.fillStyle = '#f3e8d2'; for (var st2 = a + 14; st2 < z - 14; st2 += 22) x.fillRect(st2, p.y - 2, 10, 10);
            x.save(); x.translate((a + z) / 2, p.y - 26 + Math.sin(t * 6) * 3); x.beginPath(); x.moveTo(-10, 6); x.lineTo(0, -8); x.lineTo(10, 6); x.closePath(); x.fillStyle = '#ffd36b'; x.fill(); ol(2); x.restore(); }
          else { x.fillStyle = '#e2dccf'; x.fillRect(a, p.y, z - a, GY - p.y); x.fillStyle = '#b9b1a2'; x.fillRect(a, p.y, z - a, 9);
            x.fillStyle = 'rgba(13,10,8,.5)'; for (var wx = a + 30; wx < z - 30; wx += 70) { x.beginPath(); x.moveTo(wx, GY); x.lineTo(wx, GY - 40); x.arc(wx + 9, GY - 40, 9, Math.PI, 0); x.lineTo(wx + 18, GY); x.fill(); x.fillStyle = '#ffcf7a'; x.fillRect(wx + 4, p.y + 30, 10, 12); x.fillStyle = 'rgba(13,10,8,.5)'; }
            x.strokeStyle = INK; x.lineWidth = 2.5; x.strokeRect(a, p.y, z - a, GY - p.y + 4); }
        });
        // things to take and things to avoid
        pages.forEach(function (p, k) { if (!p.got) { var px = p.x - s; if (px > -30 && px < LW + 30) page(px, p.y + Math.sin(t * 4 + k) * 3, p.v, k); } });
        seals.forEach(function (q) { if (q.got) return; var px = q.x - s; if (px < -30 || px > LW + 30) return; x.save(); x.translate(px, q.y + Math.sin(t * 3) * 4); x.rotate(-0.15); x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fillStyle = '#fbf4e4'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#c0392b'; x.stroke(); x.fillStyle = '#c0392b'; x.font = '700 18px "Hiragino Mincho ProN","Yu Mincho",serif'; x.textAlign = 'center'; x.fillText('走', 0, 6); x.restore(); });
        pows.forEach(function (q) { if (q.got) return; var px = q.x - s; if (px < -30 || px > LW + 30) return; x.save(); x.translate(px, q.y + Math.sin(t * 5) * 3); rr(-13, -13, 26, 26, 6); x.fillStyle = '#7fb3ff'; x.fill(); ol(2.5); x.fillStyle = INK; x.font = '900 15px "Archivo Condensed",sans-serif'; x.textAlign = 'center'; x.fillText(q.k === 'magnet' ? 'U' : q.k === 'shield' ? '◆' : '»', 0, 5); x.restore(); });
        obs.forEach(function (o) { var px = o.x - s; if (px > -120 && px < LW + 60 && !o.done) drawObs(o, px); else if (o.k === 'hole' && px > -120 && px < LW + 60) drawObs(o, px);
          if (!o.done && o.k !== 'hole' && !!o.lvl === !!onRoof && px > LW && px < LW + 300 && !over) chip(o.k === 'pig' ? o.y : (o.y || GY) - 30, o.k === 'pig' ? '#7d8398' : null); });
        if (dog) { dogDraw(dog.x, GY, t, dog.st === 'lunge'); if (dog.st === 'warn') { x.fillStyle = '#ff5a3c'; x.font = '900 28px "Archivo Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('!', dog.x + 30, GY - 66); } }
        // Kūro
        var fr = over && arrived ? 5 : air ? 2 : Math.floor(t * (spd / 34)) % 5;
        if (shield) { x.beginPath(); x.arc(KX + 26, ky - 34, 42, 0, 7); x.fillStyle = 'rgba(127,179,255,.18)'; x.fill(); x.strokeStyle = 'rgba(127,179,255,.8)'; x.lineWidth = 2; x.stroke(); }
        if (power === 'turbo' && M) { x.strokeStyle = 'rgba(255,211,107,.6)'; x.lineWidth = 3; for (var k2 = 0; k2 < 5; k2++) { var yy = ky - 60 + k2 * 12; x.beginPath(); x.moveTo(KX - 10, yy); x.lineTo(KX - 60 - k2 * 8, yy); x.stroke(); } }
        if (spr.complete && spr.naturalWidth) { if (!(inv > 0 && Math.floor(t * 16) % 2)) x.drawImage(spr, fr * 135, 0, 135, 114, KX - 22, ky - 84, 101, 85); }
        else { x.fillStyle = INK; x.fillRect(KX, ky - 50, 50, 50); }
        if (eat) { var ex2 = eat.x + 30; inkBlob(ex2, GY - 60, 1, eat.eatT ? eat.t : 0, t); if (eat.st === 'warn') { x.fillStyle = '#ff5a3c'; x.font = '900 30px "Archivo Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('!', ex2 + 30, GY - 130); } }
        // the workshop at the end: its door shuts on the eater
        var bx = END - s + 30;
        if (bx < LW + 220) { x.fillStyle = '#1a1510'; x.fillRect(bx, GY - 160, 200, 160); x.beginPath(); x.moveTo(bx - 10, GY - 160); x.lineTo(bx + 100, GY - 206); x.lineTo(bx + 210, GY - 160); x.fill();
          x.fillStyle = '#ffcf7a'; x.fillRect(bx + 24, GY - 118, 40, 34); x.fillRect(bx + 130, GY - 118, 40, 34); x.fillStyle = '#ffe2a6'; x.fillRect(bx + 80, GY - 80, 40, 80);
          x.fillStyle = '#c0392b'; x.font = '900 18px "Archivo Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('NUMIDEA', bx + 100, GY - 134); }
        // particles, then the impact words
        parts = parts.filter(function (q) { q.life -= dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 8;
          x.save(); x.translate(q.x, q.y); x.rotate(q.r); x.fillStyle = q.c; x.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); x.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); x.restore(); return q.life > 0; });
        banners = banners.filter(function (bn) {
          bn.life -= dt; var a = Math.min(1, bn.life * 3);
          x.save(); x.globalAlpha = a; x.translate(bn.big ? LW / 2 : KX + 70, bn.big ? 170 : ky - 104); x.rotate(-0.12);
          x.font = '900 ' + (bn.big ? 56 : 34) + 'px "Archivo Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center';
          x.lineWidth = 8; x.strokeStyle = INK; x.strokeText(bn.t, 0, 0); x.fillStyle = bn.col; x.fillText(bn.t, 0, 0); x.restore(); return bn.life > 0;
        });
        x.restore();
        if (flash && M) { x.fillStyle = 'rgba(255,255,255,' + flash * 3 + ')'; x.fillRect(0, 0, LW, LH); }
        // a soft vignette, the panel's edge
        x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(3, 3, LW - 6, LH - 6);
      });
      return { stop: function () { api.stage.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); } };
    }
  });
})();
