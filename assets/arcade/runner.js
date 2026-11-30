/* Numidea Labs — the arcade: « La route de Kūro » (the 404's game, assets/arcade/arcade.js).
   The page has hit the road; Kūro runs after it, down the night road of the 404's own picture, to the workshop
   that stayed open. Everything sits on the beat: the markers, the potholes and the broken links arrive on the
   darbuka's strokes, so jumping in time is jumping right, and each scrap of the page he catches plays the next
   note of the tune (the tune is the page, put back together). Three sections, each a little faster.
   Tap / click / Space / ↑ to jump, again in the air for a second jump. Three lanterns; the relaxed mode keeps them.
   Drawn here on a canvas (the night, the hills, the road, the workshop); Kūro is his walk cycle from La Carte. */
(function () {
  'use strict';
  var A = window.NumideaArcade; if (!A) return;
  var WORDS = {
    how: { fr: 'La page a pris la route. Kūro court la rattraper : saute les bornes, les nids-de-poule et les liens cassés en rythme, ramasse les morceaux de page et arrive à l’atelier. Un deuxième appui en l’air fait un double saut.',
      en: 'The page hit the road. Kūro runs after it: jump the markers, potholes and broken links on the beat, catch the scraps of the page and reach the workshop. Press again in the air for a double jump.',
      ar: 'الصفحة شدّت الرحال. كورو يركض خلفها: اقفز فوق العلامات والحفر والروابط المكسورة على الإيقاع، اجمع قصاصات الصفحة وصِل إلى الورشة. اضغط مرة ثانية في الهواء لقفزة مزدوجة.' },
    keys: { fr: 'Espace ou ↑ pour sauter, Échap pour quitter', en: 'Space or ↑ to jump, Esc to quit', ar: 'المسافة أو ↑ للقفز، Esc للخروج' },
    pages: { fr: 'Pages', en: 'Pages', ar: 'صفحات' },
    tempo: { fr: 'ALLURE ', en: 'TEMPO ', ar: 'السرعة ' },
    hit: { fr: 'PAF !', en: 'BAM!', ar: 'بام!' },
    win: { fr: 'L’atelier, enfin', en: 'The workshop, at last', ar: 'الورشة، أخيرًا' },
    winL: { fr: 'Kūro rapporte {n} morceaux de la page. Yasser fait semblant de ne pas être ému.', en: 'Kūro brings back {n} scraps of the page. Yasser pretends not to be moved.', ar: 'كورو يعيد {n} قصاصة من الصفحة. ياسر يتظاهر بأنه غير متأثر.' },
    lose: { fr: 'Plus de lanternes', en: 'Out of lanterns', ar: 'نفدت الفوانيس' },
    loseL: { fr: 'La route est longue la nuit. Le mode tranquille garde les lanternes allumées.', en: 'The road is long at night. Relaxed mode keeps the lanterns lit.', ar: 'الطريق طويل في الليل. الوضع الهادئ يُبقي الفوانيس مضاءة.' }
  };
  var LW = 600, LH = 400, GY = 334, KX = 112, PPB = 150;   // logical size, the road's top, Kūro's x, pixels per beat
  var SECTIONS = [112, 124, 138];                           // bpm of each section; speed = PPB * bpm / 60
  var BARS = 8;                                             // bars per section
  // Hijaz on D (the scale of the region's songs): D Eb F# G A Bb C
  var SCALE = [62, 63, 66, 67, 69, 70, 72, 74];
  var TUNE = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 6, 7, 6, 4, 3, 2, 0, 2, 4, 7, 6, 5, 4, 3, 2, 1, 0];

  A.def('runner', {
    how: WORDS.how, keys: WORDS.keys,
    start: function (api) {
      var T = api.words, R = api.relaxed, M = api.motion, au = api.audio;
      var C = api.canvas(LW, LH), x = C.x, cv = C.cv;
      var spr = api.img('/carte/img/kuro-walk.webp')   /* one copy: the map's walk sheet, same bytes (2026-11-30) */;

      /* ---- the course, written in beats ---- */
      var items = [], beat = 8;   // two empty bars to start
      var BAR = {
        A: [['borne', 0], ['scrap', 2, 30]],
        B: [['scrap', 1, 90], ['scrap', 1.5, 130], ['scrap', 2, 90]],
        C: [['hole', 1], ['scrap', 1.5, 160]],
        D: [['chain', 0], ['chain', 2]],
        E: [['stack', 1], ['scrap', 1.1, 230]],
        F: [['scrap', 0, 30], ['scrap', 1, 30], ['scrap', 2, 30], ['scrap', 3, 30]],
        G: [['borne', 0], ['borne', 2], ['scrap', 1, 150]]
      };
      var POOL = [['A', 'B', 'D', 'F', 'A', 'D'], ['A', 'C', 'G', 'B', 'D', 'C', 'F'], ['E', 'C', 'G', 'D', 'E', 'B', 'C', 'A']];
      var secStart = [];
      SECTIONS.forEach(function (bpm, si) {
        secStart.push(beat);
        for (var b = 0; b < BARS; b++) {
          var key = b === 0 && si > 0 ? 'F' : POOL[si][Math.floor(Math.random() * POOL[si].length)];
          BAR[key].forEach(function (it) { items.push({ k: it[0], at: (beat + it[1]) * PPB, h: it[2] || 0, done: false }); });
          beat += 4;
        }
      });
      var END = (beat + 4) * PPB, nScraps = items.filter(function (i) { return i.k === 'scrap'; }).length;

      /* ---- state ---- */
      var s = 0, speed = PPB * SECTIONS[0] / 60, sec = 0, ky = GY, vy = 0, air = 0, jumps = 0, lives = 3, inv = 0, got = 0, note = 0;
      var shake = 0, flash = 0, banner = null, parts = [], over = false, t0 = 0, arrived = 0;
      var stars = []; for (var i = 0; i < 70; i++) stars.push([Math.random() * LW, Math.random() * 230, Math.random() * 1.6 + 0.3, Math.random() * 6]);
      /* the hills as a function of the world's x, so the parallax never seams */
      var hill = function (seed, amp, base) { return function (wx) { return base - amp * (0.55 + 0.25 * Math.sin(wx * 0.011 + seed) + 0.2 * Math.sin(wx * 0.027 + seed * 3)); }; };
      var H1 = hill(1.3, 46, 300), H2 = hill(4.1, 24, 322);

      /* ---- the music: a maqsum on the darbuka, a bass on D, an arp from section two ---- */
      var seq = api.seq(SECTIONS[0], function (i, t) {
        var st = i % 16;
        if (st === 0 || st === 8) au.doum(t, 0.55);
        if (st === 2 || st === 6 || st === 12) au.tek(t, 0.14);
        if (st === 14 && sec > 0) au.tek(t, 0.1);
        if ((st === 0 || st === 10) && !over) au.tone(api.NOTE(st ? 45 : 38), 0.28, 'triangle', 0.22, t, 'm');
        if (sec > 0 && st % 2 === 0 && !over) au.tone(api.NOTE(SCALE[[0, 2, 4, 2, 0, 4, 6, 4][st / 2]] + 12), 0.09, 'square', 0.035, t, 'm');
        if (sec > 1 && st % 4 === 0) au.kick(t, 0.4);
      });

      var jump = function () {
        if (over) return;
        if (!air) { vy = -780; air = 1; jumps = 1; au.tone(520, 0.08, 'square', 0.08, 0, null, 880); }
        else if (jumps < 2) { vy = -660; jumps = 2; au.tone(700, 0.08, 'square', 0.08, 0, null, 1200); burst(KX + 10, ky - 10, '#f3e8d2', 6, 1); }
      };
      var down = function (e) { e.preventDefault(); jump(); };
      cv.addEventListener('pointerdown', down);
      var key = function (e) { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (!e.repeat) jump(); } };
      document.addEventListener('keydown', key);

      function burst(px, py, col, n, small) {
        for (var i = 0; i < n; i++) parts.push({ x: px, y: py, vx: (Math.random() * 2 - 1) * (small ? 120 : 260), vy: -Math.random() * (small ? 160 : 380) - 40, s: small ? 3 : 4 + Math.random() * 6, c: col, life: 0.6 + Math.random() * 0.5, r: Math.random() * 6 });
      }
      function hit() {
        if (inv > 0) return;
        inv = 1.3; au.noise(0.25, 0.35, 0, 200); au.tone(110, 0.3, 'sawtooth', 0.15, 0, null, 50);
        burst(KX + 20, ky - 30, '#d8d1c4', 10); burst(KX + 20, ky - 30, '#c0392b', 6);
        if (M) { shake = 0.35; flash = 0.12; }
        banner = { t: T(WORDS.hit), life: 0.6, big: 0 };
        if (!R) { lives--; api.say(T(WORDS.pages) + ' ' + got + ', ♥ ' + lives); if (lives <= 0) finish(false); }
      }
      function finish(win) {
        if (over) return; over = true;
        if (win) { [0, 4, 7, 12].forEach(function (n, k) { au.tone(api.NOTE(62 + n), 0.5, 'triangle', 0.16, au.now() + k * 0.12); }); }
        else au.tone(220, 0.6, 'sawtooth', 0.12, 0, null, 70);
        api.end({ win: win, score: got * 10 + (win ? lives * 50 : 0), hold: win ? 1600 : 900,
          title: T(win ? WORDS.win : WORDS.lose), line: T(win ? WORDS.winL : WORDS.loseL).replace('{n}', got) });
      }

      /* ---- draw helpers ---- */
      function borne(px, py) {
        x.fillStyle = '#e9e1d2'; x.fillRect(px - 13, py - 44, 26, 44);
        x.fillStyle = '#b8352a'; x.beginPath(); x.moveTo(px - 15, py - 40); x.quadraticCurveTo(px, py - 58, px + 15, py - 40); x.lineTo(px + 15, py - 36); x.lineTo(px - 15, py - 36); x.fill();
        x.strokeStyle = '#9d9384'; x.lineWidth = 1.5; x.strokeRect(px - 8, py - 30, 16, 20);
      }
      function chain(px, py, broken) {
        x.save(); x.translate(px, py - 14); x.rotate(-0.35); x.strokeStyle = '#c7cdd6'; x.lineWidth = 5;
        x.beginPath(); x.ellipse(-9, 0, 10, 6, 0, 0.3, Math.PI * 2 - 0.3); x.stroke();
        x.beginPath(); x.ellipse(11, 0, 10, 6, 0, Math.PI + 0.3, Math.PI * 3 - 0.3); x.stroke();
        if (broken) { x.fillStyle = '#ff5a3c'; x.fillRect(-2, -10, 4, 4); x.fillRect(1, 6, 4, 4); }
        x.restore();
      }
      function scrap(px, py, k) {
        x.save(); x.translate(px, py); x.rotate(Math.sin(k * 3 + px * 0.02) * 0.3);
        x.fillStyle = '#f6efe0'; x.beginPath(); x.moveTo(-10, -12); x.lineTo(9, -13); x.lineTo(11, 3); x.lineTo(6, 12); x.lineTo(-11, 11); x.closePath(); x.fill();
        x.fillStyle = '#5a4c3e'; x.fillRect(-6, -6, 12, 2); x.fillRect(-6, -1, 9, 2); x.fillRect(-6, 4, 11, 2);
        x.restore();
      }
      function hole(px) { x.fillStyle = '#07060a'; x.beginPath(); x.ellipse(px + 50, GY + 9, 54, 12, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#3b3a44'; x.lineWidth = 2; x.stroke(); }

      api.hud(T(WORDS.pages) + ' 0/' + nScraps + ' · ♥♥♥');
      api.loop(function (dt, t) {
        /* ---- advance ---- */
        if (!over || arrived) {
          var ns = Math.min(SECTIONS.length - 1, secStart.filter(function (b) { return s >= b * PPB; }).length - 1);
          if (ns > sec) { sec = ns; seq.bpm = SECTIONS[sec]; banner = { t: T(WORDS.tempo) + (sec + 1), life: 1.2, big: 1 }; au.tone(api.NOTE(74), 0.15, 'square', 0.08); }
          speed = PPB * SECTIONS[sec] / 60;
        }
        if (!over) s += speed * dt;
        vy += 2300 * dt; ky += vy * dt;
        // the road holds him, except over a pothole: he drops in, it costs a lantern, he scrambles out
        var overHole = items.some(function (it) { return it.k === 'hole' && s + KX + 26 > it.at + 8 && s + KX + 26 < it.at + 92; });
        if (!overHole) { if (ky >= GY) { ky = GY; vy = 0; air = 0; jumps = 0; } }
        else if (ky > GY + 34) { hit(); ky = GY; vy = -760; air = 1; jumps = 1; }
        inv = Math.max(0, inv - dt); shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);

        /* ---- collisions ---- */
        var kx0 = s + KX - 4, kx1 = s + KX + 50, ky0 = ky - 52, ky1 = ky - 4;
        items.forEach(function (it) {
          if (it.done) return;
          if (it.k === 'scrap') {
            var sx = it.at, sy = GY - it.h - 20;
            if (sx > kx0 - 12 && sx < kx1 + 12 && sy > ky0 - 16 && sy < ky1 + 16) {
              it.done = true; got++; au.tone(api.NOTE(SCALE[TUNE[note % TUNE.length]] + 12), 0.22, 'triangle', 0.2); note++;
              burst(sx - s, sy, '#f6efe0', 7, 1);
              api.hud(T(WORDS.pages) + ' ' + got + '/' + nScraps + ' · ' + (R ? '∞' : '♥♥♥'.slice(0, Math.max(0, lives))));
            }
          } else if (it.k !== 'hole') {
            var w2 = it.k === 'chain' ? 20 : 14, hh = it.k === 'stack' ? 140 : it.k === 'chain' ? 26 : 46;
            if (it.at + w2 > kx0 + 8 && it.at - w2 < kx1 - 8 && ky > GY - hh + 6) { it.done = true; hit(); }
            else if (it.at + w2 < kx0) it.done = true;
          }
        });
        if (!over && s >= END - KX - 60) { arrived = 1; finish(true); }

        /* ---- draw ---- */
        x.save();
        if (shake && M) x.translate((Math.random() * 2 - 1) * 8 * shake / 0.35, (Math.random() * 2 - 1) * 5 * shake / 0.35);
        var g = x.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#0b1226'); g.addColorStop(0.6, '#1d2a4d'); g.addColorStop(0.86, '#4a4560'); g.addColorStop(1, '#c9773e');
        x.fillStyle = g; x.fillRect(-10, -10, LW + 20, GY + 10);
        stars.forEach(function (st) { x.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.5 + st[3]); x.fillStyle = '#f3e8d2'; x.fillRect((st[0] - s * 0.02 + LW * 4) % LW, st[1], st[2], st[2]); });
        x.globalAlpha = 1;
        // the workshop's light on the horizon, closer as the course goes
        var p = Math.min(1, s / END), wx = 540 - p * 120, ws = 0.5 + p * 1.6;
        var gl = x.createRadialGradient(wx, 300, 2, wx, 300, 40 * ws); gl.addColorStop(0, 'rgba(255,200,110,.9)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = gl; x.fillRect(wx - 60 * ws, 230, 120 * ws, 110);
        // the moon, a thin crescent, the way it hangs over the high plateaus
        x.fillStyle = '#f3e8d2'; x.beginPath(); x.arc(470, 70, 18, 0, Math.PI * 2); x.fill(); x.fillStyle = '#0f1830'; x.beginPath(); x.arc(478, 64, 16, 0, Math.PI * 2); x.fill();
        [[H1, 0.08, '#151b33'], [H2, 0.22, '#0e1221']].forEach(function (L) {
          x.fillStyle = L[2]; x.beginPath(); x.moveTo(-10, GY);
          for (var sx = -10; sx <= LW + 10; sx += 8) x.lineTo(sx, L[0](sx + s * L[1]));
          x.lineTo(LW + 10, GY); x.fill();
        });
        // poles at the roadside, the near parallax that sells the speed
        x.fillStyle = '#0a0d18'; for (var px0 = -((s * 0.6) % 260); px0 < LW + 20; px0 += 260) { x.fillRect(px0, GY - 120, 4, 120); x.fillRect(px0 - 12, GY - 116, 28, 3); }
        x.strokeStyle = 'rgba(10,13,24,.8)'; x.lineWidth = 1; x.beginPath(); for (var px1 = -((s * 0.6) % 260) - 260; px1 < LW + 260; px1 += 260) { x.moveTo(px1 + 2, GY - 114); x.quadraticCurveTo(px1 + 132, GY - 96, px1 + 262, GY - 114); } x.stroke();
        // the workshop itself, riding in at the end
        var bx = END - s + 40;
        if (bx < LW + 200) { x.fillStyle = '#1a1510'; x.fillRect(bx, GY - 150, 190, 150); x.beginPath(); x.moveTo(bx - 10, GY - 150); x.lineTo(bx + 95, GY - 196); x.lineTo(bx + 200, GY - 150); x.fill();
          x.fillStyle = '#ffcf7a'; x.fillRect(bx + 24, GY - 110, 40, 34); x.fillRect(bx + 120, GY - 110, 40, 34); x.fillStyle = '#ffe2a6'; x.fillRect(bx + 76, GY - 76, 36, 76);
          x.fillStyle = '#c0392b'; x.font = '900 18px "Archivo Condensed", sans-serif'; x.textAlign = 'center'; x.fillText('NUMIDEA', bx + 95, GY - 126); }
        // the road
        x.fillStyle = '#26242b'; x.fillRect(-10, GY, LW + 20, LH - GY + 10);
        x.fillStyle = '#3a3842'; x.fillRect(-10, GY, LW + 20, 4);
        x.fillStyle = '#d9d2c2'; for (var dx = -((s * 1) % 80); dx < LW; dx += 80) x.fillRect(dx, GY + 34, 42, 5);
        if (M && sec === 2 && !over) { x.strokeStyle = 'rgba(243,232,210,.25)'; x.lineWidth = 2; for (var k = 0; k < 6; k++) { var yy = 40 + ((k * 53 + t * 900) % 280); x.beginPath(); x.moveTo(LW, yy); x.lineTo(LW - 120 - k * 20, yy); x.stroke(); } }
        // the items
        items.forEach(function (it, k) {
          var px = it.at - s; if (px < -120 || px > LW + 60) return;
          if (it.k === 'hole') hole(px);
          else if (it.done) return;
          else if (it.k === 'borne') borne(px, GY);
          else if (it.k === 'chain') chain(px, GY, true);
          else if (it.k === 'stack') { borne(px, GY); chain(px, GY - 50, true); chain(px, GY - 80, true); chain(px, GY - 110, true); }
          else if (it.k === 'scrap') scrap(px, GY - it.h - 20 + Math.sin(t * 4 + k) * 3, k);
        });
        // Kūro: the walk cycle fast, the stretched frame in the air, sitting at the door when he has arrived
        if (spr.complete && spr.naturalWidth) {
          var fr = arrived && s >= END - KX - 60 ? 5 : air ? 2 : Math.floor(t * (speed / 34)) % 5;
          if (!(inv > 0 && Math.floor(t * 16) % 2)) x.drawImage(spr, fr * 135, 0, 135, 114, KX - 22, ky - 84, 101, 85);
        } else { x.fillStyle = '#000'; x.fillRect(KX, ky - 50, 50, 50); }
        // particles: chunky, they fall
        parts = parts.filter(function (q) { q.life -= dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 8;
          x.save(); x.translate(q.x, q.y); x.rotate(q.r); x.fillStyle = q.c; x.globalAlpha = Math.max(0, Math.min(1, q.life * 2)); x.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); x.restore(); return q.life > 0; });
        // the banner: an impact word, slanted, stamped
        if (banner) {
          banner.life -= dt;
          var a = Math.min(1, banner.life * 3), sc = banner.big ? 1 : 0.8;
          x.save(); x.globalAlpha = a; x.translate(banner.big ? LW / 2 : KX + 60, banner.big ? 140 : ky - 110); x.rotate(-0.12); x.scale(sc, sc);
          x.font = '900 46px "Archivo Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'center';
          x.lineWidth = 8; x.strokeStyle = '#0d0a08'; x.strokeText(banner.t, 0, 0); x.fillStyle = banner.big ? '#f3e8d2' : '#ff5a3c'; x.fillText(banner.t, 0, 0);
          x.restore(); if (banner.life <= 0) banner = null;
        }
        // the progress, a thin line of road at the top
        x.fillStyle = 'rgba(243,232,210,.25)'; x.fillRect(16, 14, LW - 32, 3); x.fillStyle = '#ff5a3c'; x.fillRect(16, 14, (LW - 32) * p, 3);
        x.restore();
        if (flash && M) { x.fillStyle = 'rgba(255,255,255,' + flash * 3 + ')'; x.fillRect(0, 0, LW, LH); }
      });
      return { stop: function () { cv.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); } };
    }
  });
})();
