/* Numidea Labs — the arcade: « Mise en prod » (the Studio's game, assets/arcade/arcade.js).
   The hosting card's server rack, live. Packets fall down three cables toward the rack's ports; hit each lane as
   its packet reaches the line, on the beat, and the tune plays (the tune is made of the packets you send: miss one
   and its note is missing). Three deploys, each faster: staging, preprod, prod. Every miss heats the rack; at the
   top of the gauge it blows up (the cut-out « boom » drawing from the character bible's props). The relaxed mode
   keeps the rack just under the limit. Keys: A S D or ← ↓ →, or tap the lanes.
   The look: a server room at night, green LEDs, a terminal log that writes the deploy as you play it. */
(function () {
  'use strict';
  var A = window.NumideaArcade; if (!A) return;
  var WORDS = {
    how: { fr: 'Les paquets descendent les trois câbles vers la baie. Tape la bonne voie quand le paquet touche la ligne, en rythme : chaque paquet envoyé joue sa note. Trois déploiements, de plus en plus vite. Chaque raté chauffe la baie… et à fond, elle saute.',
      en: 'Packets fall down three cables to the rack. Hit the right lane as each packet reaches the line, on the beat: every packet you send plays its note. Three deploys, faster each time. Every miss heats the rack… and at the top, it blows.',
      ar: 'تنزل الحزم عبر ثلاثة كوابل نحو الخزانة. اضغط المسار الصحيح حين تلمس الحزمة الخط، على الإيقاع: كل حزمة ترسلها تعزف نغمتها. ثلاث عمليات نشر، أسرع في كل مرة. كل خطأ يسخّن الخزانة… وفي الأقصى، تنفجر.' },
    keys: { fr: 'A S D ou ← ↓ → pour les trois voies, Échap pour quitter', en: 'A S D or ← ↓ → for the three lanes, Esc to quit', ar: 'A S D أو ← ↓ → للمسارات الثلاثة، Esc للخروج' },
    stages: { fr: ['STAGING', 'PRÉPROD', 'PROD'], en: ['STAGING', 'PRE-PROD', 'PROD'], ar: ['تجريبي', 'ما قبل النشر', 'النشر'] },
    perfect: { fr: 'PARFAIT', en: 'PERFECT', ar: 'ممتاز' }, good: { fr: 'OK', en: 'OK', ar: 'جيد' }, miss: { fr: 'RATÉ', en: 'MISS', ar: 'فاتك' },
    heat: { fr: 'Chaleur', en: 'Heat', ar: 'الحرارة' }, combo: { fr: 'combo', en: 'combo', ar: 'سلسلة' },
    win: { fr: 'En ligne', en: 'Live', ar: 'على الهواء' },
    winL: { fr: 'Trois déploiements, {p} % des paquets envoyés. Yasser lève son café vers la baie.', en: 'Three deploys, {p}% of the packets sent. Yasser raises his coffee to the rack.', ar: 'ثلاث عمليات نشر، {p}% من الحزم أُرسلت. ياسر يرفع قهوته نحو الخزانة.' },
    lose: { fr: 'La baie a sauté', en: 'The rack blew up', ar: 'انفجرت الخزانة' },
    loseL: { fr: 'Ça arrive aux meilleurs, une fois. Le mode tranquille garde la baie juste sous la limite.', en: 'Happens to the best of us, once. Relaxed mode keeps the rack just under the limit.', ar: 'يحدث لأفضلنا، مرة. الوضع الهادئ يُبقي الخزانة تحت الحد بقليل.' }
  };
  var LOG = ['$ git push origin main', '✓ build · 812 ms', '✓ images · webp', '✓ css · 9 kB', '✓ tests · 48/48', '→ upload · edge', '✓ cache · purge', '→ deploy · numedialab.dev', '✓ 200 OK', '✓ lighthouse · 98', '→ dns · ok', '✓ sitemap.xml', '✓ ssl · valid'];
  var LW = 640, LH = 400, HIT = 334, LANES = [300, 420, 540], LANEW = 112, FALL = 1.35;
  var STAGES = [{ bpm: 90, bars: 6, dens: 0.38, dbl: 0 }, { bpm: 104, bars: 6, dens: 0.5, dbl: 0.06 }, { bpm: 120, bars: 8, dens: 0.6, dbl: 0.14 }];
  var PITCH = [[62, 65, 69], [60, 64, 67], [57, 62, 65]];   // the lanes' notes, by chord of the bar (Dm, C, Am-ish)
  var COL = ['#38d7c0', '#ffb547', '#ff5a3c'];

  A.def('deploy', {
    how: WORDS.how, keys: WORDS.keys,
    start: function (api) {
      var T = api.words, R = api.relaxed, M = api.motion, au = api.audio, L = api.lang;
      var C = api.canvas(LW, LH), x = C.x, cv = C.cv;
      var rack = api.img('rack.webp'), boom = api.img('rack-boom.webp');
      var notes = [], judge = [], parts = [], log = [], heat = 0, score = 0, combo = 0, sent = 0, total = 0, stage = -1, stageAt = 0, over = false, blown = 0, banner = null, flashL = [0, 0, 0], logI = 0, shake = 0;
      var seq = null, t0 = 0;

      /* a stage: its chart in steps (eighths), its own sequencer at its own tempo */
      function startStage(i) {
        stage = i; var S = STAGES[i], st = 2 * 4 * S.bars;
        if (seq) seq.stop();
        seq = api.seq(S.bpm, beat);
        t0 = seq.t0; var e8 = 60 / S.bpm / 2, last = -1;
        for (var k = 8; k < st; k++) {                     // the first bar is the count-in
          if (Math.random() > S.dens * (k % 2 ? 0.7 : 1.3)) continue;
          var ln = Math.floor(Math.random() * 3); if (ln === last && Math.random() < 0.6) ln = (ln + 1 + Math.floor(Math.random() * 2)) % 3; last = ln;
          notes.push({ t: t0 + k * e8, l: ln, bar: Math.floor(k / 8), s: 0 }); total++;
          if (Math.random() < S.dbl) { notes.push({ t: t0 + k * e8, l: (ln + 1 + Math.floor(Math.random() * 2)) % 3, bar: Math.floor(k / 8), s: 0 }); total++; }
        }
        stageAt = t0 + st * e8 + e8 * 4;
        banner = { t: T(WORDS.stages)[i], life: 1.4 };
        push('— ' + T(WORDS.stages)[i] + ' —');
      }
      /* the beat: a kick on every beat, the hats between, a bass that walks; the lanes' notes are the player's */
      function beat(i, t) {
        var st = i % 16, bar = Math.floor(i / 16) % 4;
        if (st % 4 === 0) au.kick(t, 0.5);
        if (st % 4 === 2) au.tek(t, 0.1);
        if (st === 4 || st === 12) au.noise(0.09, 0.12, t, 1800, 'm');
        if (st % 2 === 0) au.tone(api.NOTE([38, 36, 33, 36][bar] + (st % 8 === 6 ? 12 : 0)), 0.16, 'sawtooth', 0.07, t, 'm');
      }
      function push(line) { log.push({ s: line, t: au.now() }); if (log.length > 7) log.shift(); }
      startStage(0);

      function press(l) {
        if (over) return;
        flashL[l] = 1;
        var now = au.now(), best = null, dtb = 1;
        notes.forEach(function (n) { if (!n.s && n.l === l) { var dt = Math.abs(n.t - now); if (dt < dtb) { dtb = dt; best = n; } } });
        if (best && dtb < 0.15) {
          best.s = dtb < 0.06 ? 2 : 1; sent++; combo++;
          score += (best.s === 2 ? 100 : 50) * (1 + Math.min(4, Math.floor(combo / 8)) * 0.25);
          heat = Math.max(0, heat - 2);
          au.tone(api.NOTE(PITCH[best.bar % 3][l] + 12), 0.22, 'square', 0.09); au.tone(api.NOTE(PITCH[best.bar % 3][l]), 0.3, 'triangle', 0.1);
          judge.push({ l: l, w: T(best.s === 2 ? WORDS.perfect : WORDS.good), t: now, c: COL[l] });
          for (var i = 0; i < (best.s === 2 ? 10 : 5); i++) parts.push({ x: LANES[l], y: HIT, vx: (Math.random() * 2 - 1) * 200, vy: -Math.random() * 260, life: 0.5, c: COL[l] });
          if (Math.random() < 0.35) push(LOG[logI++ % LOG.length]);
        } else { au.tone(90, 0.08, 'square', 0.06); combo = 0; heatUp(3); }
      }
      function heatUp(n) { heat = Math.min(R ? 92 : 100, heat + n); if (heat >= 100 && !over) blow(); }
      function blow() {
        over = true; blown = au.now(); if (seq) seq.stop();
        au.noise(1.2, 0.6, 0, 80); au.tone(80, 1, 'sawtooth', 0.25, 0, null, 30);
        if (M) shake = 0.8;
        for (var i = 0; i < 60; i++) parts.push({ x: 110, y: 200, vx: (Math.random() * 2 - 1) * 420, vy: -Math.random() * 520, life: 1.2 + Math.random(), c: ['#ffb547', '#ff5a3c', '#3a332c', '#cfc6b8'][i % 4], big: 1 });
        api.end({ win: false, score: Math.round(score), hold: 1800, title: T(WORDS.lose), line: T(WORDS.loseL) });
      }
      function finish() {
        over = true; if (seq) seq.stop();
        [0, 4, 7, 12, 16].forEach(function (n, k) { au.tone(api.NOTE(62 + n), 0.4, 'square', 0.08, au.now() + k * 0.09); });
        var p = total ? Math.round(sent / total * 100) : 0;
        push('✓ ' + 'numedialab.dev · live');
        api.end({ win: true, score: Math.round(score), hold: 1500, title: T(WORDS.win), line: T(WORDS.winL).replace('{p}', p) });
      }

      var KEYS = { a: 0, q: 0, ArrowLeft: 0, s: 1, ArrowDown: 1, d: 2, ArrowRight: 2 };
      var kd = function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYS) { e.preventDefault(); if (!e.repeat) press(KEYS[k]); } };
      document.addEventListener('keydown', kd);
      var pd = function (e) { e.preventDefault(); var p = C.pt(e); var l = p.x < LANES[0] + LANEW / 2 ? 0 : p.x < LANES[1] + LANEW / 2 ? 1 : 2; press(l); };
      cv.addEventListener('pointerdown', pd);

      api.hud(T(WORDS.stages)[0]);
      api.loop(function (dt, t) {
        var now = au.now();
        /* misses: a packet past the line */
        notes.forEach(function (n) { if (!n.s && now - n.t > 0.16) { n.s = -1; combo = 0; heatUp(R ? 5 : 7); judge.push({ l: n.l, w: T(WORDS.miss), t: now, c: '#8b8178' }); } });
        if (!over && stage >= 0 && now > stageAt) { if (stage < STAGES.length - 1) startStage(stage + 1); else finish(); }
        heat = Math.max(0, heat - dt * 1.5);
        shake = Math.max(0, shake - dt);
        api.hud(T(WORDS.stages)[Math.max(0, stage)] + ' · ' + Math.round(score) + (combo > 4 ? ' · ' + T(WORDS.combo) + ' ×' + combo : '') + ' · ' + T(WORDS.heat) + ' ' + Math.round(heat) + '%');

        x.save();
        if (shake && M) x.translate((Math.random() * 2 - 1) * 14 * shake, (Math.random() * 2 - 1) * 9 * shake);
        // the room
        var g = x.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#08120f'); g.addColorStop(1, '#0d1a16'); x.fillStyle = g; x.fillRect(-20, -20, LW + 40, LH + 40);
        x.fillStyle = 'rgba(255,90,60,' + (heat / 100) * 0.28 + ')'; x.fillRect(-20, -20, LW + 40, LH + 40);
        // the rack (or what is left of it)
        var ri = blown ? boom : rack;
        if (ri.complete && ri.naturalWidth) { var rh = 380, rw = ri.naturalWidth * rh / ri.naturalHeight; x.drawImage(ri, blown ? 110 - rw / 2 : 40, 12, rw, rh); }
        if (!blown) for (var k = 0; k < 9; k++) { x.fillStyle = (Math.floor(t * 6 + k * 1.7) % 3) ? '#4cff8a' : '#123d24'; if (flashL[k % 3] > 0.5) x.fillStyle = COL[k % 3]; x.fillRect(84 + (k % 3) * 18, 120 + Math.floor(k / 3) * 34, 6, 3); }
        // the terminal
        x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(214, 12, 412, 96); x.font = '600 11px "Geist Mono", ui-monospace, monospace'; x.textAlign = 'left';
        log.forEach(function (l, i) { x.fillStyle = /^✓/.test(l.s) ? '#4cff8a' : /^—/.test(l.s) ? '#ffb547' : '#9fd8c9'; x.fillText(l.s, 224, 28 + i * 12.5); });
        // the lanes, their cables, the line
        LANES.forEach(function (lx, l) {
          x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(lx - LANEW / 2 + 6, 116, LANEW - 12, LH - 116);
          x.strokeStyle = 'rgba(159,216,201,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, 116); x.lineTo(lx, HIT); x.stroke();
          flashL[l] = Math.max(0, flashL[l] - dt * 5);
          x.fillStyle = COL[l]; x.globalAlpha = 0.25 + flashL[l] * 0.75; x.fillRect(lx - LANEW / 2 + 10, HIT - 3, LANEW - 20, 6); x.globalAlpha = 1;
          x.font = '700 13px "Geist Mono", monospace'; x.textAlign = 'center'; x.fillStyle = 'rgba(243,232,210,.45)'; x.fillText(['A ←', 'S ↓', 'D →'][l], lx, HIT + 34);
        });
        // the packets
        notes.forEach(function (n) {
          if (n.s > 0) return; var k = 1 - (n.t - now) / FALL; if (k < 0 || n.s < 0 && now - n.t > 0.4) return;
          var y = 116 + (HIT - 116) * k, lx = LANES[n.l];
          x.globalAlpha = n.s < 0 ? 0.3 : 1; x.fillStyle = COL[n.l]; x.fillRect(lx - 26, y - 11, 52, 22); x.fillStyle = '#08120f'; x.fillRect(lx - 20, y - 4, 40, 2); x.fillRect(lx - 20, y + 2, 26, 2); x.globalAlpha = 1;
        });
        // judgements and sparks
        judge = judge.filter(function (j) { var a = now - j.t; if (a > 0.6) return false; x.globalAlpha = 1 - a / 0.6; x.fillStyle = j.c; x.font = '900 22px "Archivo Condensed", sans-serif'; x.textAlign = 'center'; x.fillText(j.w, LANES[j.l], HIT - 30 - a * 40); x.globalAlpha = 1; return true; });
        parts = parts.filter(function (q) { q.life -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; x.fillStyle = q.c; var sz = q.big ? 7 : 3; x.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz); return q.life > 0; });
        // the heat gauge, up the rack's side
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(20, 40, 8, 320); var hc = heat > 75 ? '#ff5a3c' : heat > 45 ? '#ffb547' : '#4cff8a'; x.fillStyle = hc; x.fillRect(20, 360 - 3.2 * heat, 8, 3.2 * heat);
        // the stage banner, slanted
        if (banner) { banner.life -= dt; x.save(); x.globalAlpha = Math.min(1, banner.life * 2); x.translate(LW / 2 + 90, 200); x.rotate(-0.1); x.font = '900 54px "Archivo Condensed", sans-serif'; x.textAlign = 'center'; x.lineWidth = 9; x.strokeStyle = '#08120f'; x.strokeText(banner.t, 0, 0); x.fillStyle = '#f3e8d2'; x.fillText(banner.t, 0, 0); x.restore(); if (banner.life <= 0) banner = null; }
        x.restore();
      });
      return { stop: function () { if (seq) seq.stop(); document.removeEventListener('keydown', kd); cv.removeEventListener('pointerdown', pd); } };
    }
  });
})();
