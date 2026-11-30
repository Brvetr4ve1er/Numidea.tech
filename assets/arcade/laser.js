/* Numidea Labs — the arcade: « Le point rouge » (the dock's toy, assets/arcade/arcade.js).
   The laser pen at Kūro's side in the dock. Press it and a red dot appears where the pointer is (a finger's dot sits
   a little above the finger, so it stays in sight); Kūro jumps out of the dock, runs along the bottom of the screen
   after it and pounces when it comes low enough. Three catches and he is satisfied: the game counts as cleared.
   It is a toy, so it plays over the page for as long as the visitor wants: Escape, the pen again, or the strip at
   the bottom stops it, and so do 25 seconds without a move. Nothing on the page can be clicked while it plays. */
(function () {
  'use strict';
  var A = window.NumideaArcade; if (!A) return;
  var WORDS = {
    how: { fr: 'Bouge le point rouge : Kūro le chasse et bondit dessus quand il passe assez bas. Trois prises et il est content.', en: 'Move the red dot: Kūro chases it and pounces when it comes low enough. Three catches and he is happy.', ar: 'حرّك النقطة الحمراء: يطاردها كورو ويقفز عليها حين تنخفض بما يكفي. ثلاث مرات ويكون راضيًا.' },
    tip: { fr: 'Bouge le point · prises : {n}/3 · toucher ici ou Échap pour arrêter', en: 'Move the dot · catches: {n}/3 · tap here or Esc to stop', ar: 'حرّك النقطة · الإمساكات: {n}/3 · المس هنا أو Esc للتوقف' },
    label: { fr: 'Prises', en: 'Catches', ar: 'الإمساكات' },
    end: { fr: 'Kūro s’étire, très fier de lui. Le point rouge, lui, n’a rien compris.', en: 'Kūro stretches, very proud of himself. The red dot never understood.', ar: 'يتمطّى كورو فخورًا بنفسه. أما النقطة الحمراء فلم تفهم شيئًا.' }
  };
  var last = null;

  function toy(o) {
    last = o;
    var d = document, W = window, au = o.audio, T = o.words, M = o.motion;
    var lay = d.createElement('div'); lay.className = 'arc-laser'; lay.setAttribute('role', 'application'); lay.setAttribute('aria-label', T(WORDS.how));
    var cv = d.createElement('canvas'); lay.appendChild(cv);
    var tip = d.createElement('button'); tip.type = 'button'; tip.className = 'arc-laser-tip'; lay.appendChild(tip);
    d.body.appendChild(lay); d.documentElement.classList.add('arc-laser-on');
    if (o.pen) o.pen.setAttribute('aria-pressed', 'true');
    au.ctx();
    var x = cv.getContext('2d'), k = 1, Wd = 0, H = 0;
    var fit = function () { k = Math.min(2, W.devicePixelRatio || 1); Wd = innerWidth; H = innerHeight; cv.width = Wd * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); };
    fit(); W.addEventListener('resize', fit);
    var spr = new Image(); spr.src = '/carte/img/kuro-walk.webp';   /* one copy: the map's walk sheet, same bytes (2026-11-30) */
    var dot = null, dotA = 0, moved = Date.now(), n = 0, ended = false, held = 0;
    var floor = function () { return H - 70; };
    var pen = o.pen ? o.pen.getBoundingClientRect() : { left: Wd - 60, top: H - 60 };
    var K = { x: pen.left, y: floor(), vx: 0, vy: 0, air: false, face: -1, sit: 0, cool: 0, fr: 0 };
    var say = function () { tip.textContent = T(WORDS.tip).replace('{n}', n); };
    say();

    function point(e) {
      var touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      dot = { x: e.clientX, y: e.clientY - (touch ? 44 : 0) }; dotA = 1; moved = Date.now();
    }
    var pm = function (e) { point(e); };
    lay.addEventListener('pointermove', pm); lay.addEventListener('pointerdown', function (e) { if (e.target === tip) return; e.preventDefault(); point(e); });
    var stop = function () { if (ended) return; ended = true; W.removeEventListener('resize', fit); d.removeEventListener('keydown', kd, true); if (lay.parentNode) lay.parentNode.removeChild(lay); d.documentElement.classList.remove('arc-laser-on'); if (o.pen) o.pen.setAttribute('aria-pressed', 'false'); o.done(n); };
    tip.addEventListener('click', stop);
    var kd = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); } };
    d.addEventListener('keydown', kd, true);
    if (o.pen) { var again = function (e) { if (!ended) { e.preventDefault(); e.stopImmediatePropagation(); stop(); } o.pen.removeEventListener('click', again, true); }; o.pen.addEventListener('click', again, true); }

    function mrrp() { au.tone(560, 0.12, 'sine', 0.14, 0, null, 760); au.tone(760, 0.16, 'sine', 0.12, au.now() + 0.11, null, 520); }
    var paws = [], tPrev = 0;
    function frame(ms) {
      if (ended) return;
      var dt = tPrev ? Math.min(0.05, (ms - tPrev) / 1000) : 0; tPrev = ms;
      if (Date.now() - moved > 25000) { stop(); return; }
      if (!dot || Date.now() - moved > 1500) dotA = Math.max(0, dotA - dt * 1.5);
      var fy = floor();
      /* Kūro: run under the dot, pounce when it is low and near, sit a moment after a catch */
      if (K.sit > 0) { K.sit -= dt; }
      else if (!K.air && dot && dotA > 0.2) {
        var dx = dot.x - (K.x + 54);
        K.cool = Math.max(0, K.cool - dt);
        if (Math.abs(dx) > 8) { K.vx = Math.sign(dx) * Math.min(420, Math.abs(dx) * 4); K.face = Math.sign(dx); } else K.vx = 0;
        if (Math.abs(dx) < 90 && dot.y > fy - 280 && dot.y < fy + 20 && !K.cool) {
          var up = Math.max(60, fy - dot.y + 40), tt = 0.42;
          K.air = true; K.vy = -Math.sqrt(2 * 2400 * up); K.vx = dx / tt; au.noise(0.12, 0.08, 0, 2500);
        }
      } else if (!K.air) K.vx *= 0.85;
      if (K.air) {
        K.vy += 2400 * dt;
        if (dot && dotA > 0.2 && Math.hypot(dot.x - (K.x + 54 + K.face * 30), dot.y - (K.y - 70)) < 44 && !held) {
          n++; held = 1; say(); mrrp(); paws.push({ x: dot.x, y: dot.y, t: ms }); K.vx *= 0.3;
        }
      }
      K.x += K.vx * dt; K.y += K.vy * dt;
      if (K.y >= fy) { if (K.air) { K.air = false; K.cool = 0.45; if (held) { K.sit = 0.8; held = 0; if (n >= 3) setTimeout(stop, 900); } } K.y = fy; K.vy = 0; }
      K.x = Math.max(-20, Math.min(Wd - 90, K.x));
      /* draw */
      x.clearRect(0, 0, Wd, H);
      x.fillStyle = 'rgba(13,10,8,.18)'; x.fillRect(0, 0, Wd, H);
      if (spr.complete && spr.naturalWidth) {
        var fr = K.sit > 0 ? 5 : K.air ? 2 : Math.abs(K.vx) > 30 ? Math.floor(ms / 70) % 5 : 0;
        x.save(); x.translate(K.x + 54, 0); x.scale(K.face < 0 ? -1 : 1, 1); x.drawImage(spr, fr * 135, 0, 135, 114, -54, K.y - 91, 108, 91); x.restore();
      }
      paws = paws.filter(function (p) { var a = (ms - p.t) / 900; if (a > 1) return false; x.globalAlpha = 1 - a; x.fillStyle = '#1d1712';
        x.beginPath(); x.ellipse(p.x, p.y + 5, 10, 8, 0, 0, Math.PI * 2); x.fill(); [[-10, -6], [-4, -12], [4, -12], [10, -6]].forEach(function (q) { x.beginPath(); x.ellipse(p.x + q[0], p.y + q[1], 4, 5, 0, 0, Math.PI * 2); x.fill(); }); x.globalAlpha = 1; return true; });
      if (dot && dotA > 0) {
        var r = 6 + (M ? Math.sin(ms / 90) * 1 : 0);
        var g = x.createRadialGradient(dot.x, dot.y, 0, dot.x, dot.y, r * 4); g.addColorStop(0, 'rgba(255,40,20,' + 0.55 * dotA + ')'); g.addColorStop(1, 'rgba(255,40,20,0)');
        x.fillStyle = g; x.beginPath(); x.arc(dot.x, dot.y, r * 4, 0, Math.PI * 2); x.fill();
        x.fillStyle = 'rgba(255,60,40,' + dotA + ')'; x.beginPath(); x.arc(dot.x, dot.y, r, 0, Math.PI * 2); x.fill();
        x.fillStyle = 'rgba(255,230,220,' + dotA + ')'; x.beginPath(); x.arc(dot.x, dot.y, r * 0.4, 0, Math.PI * 2); x.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  A.def('laser', {
    how: WORDS.how, label: WORDS.label, endLine: WORDS.end, toy: toy,
    /* « Play again » on the result card: close the card and let the dot out again */
    start: function () { setTimeout(function () { A.close(true); if (last) toy(last); }, 0); return {}; }
  });
})();
