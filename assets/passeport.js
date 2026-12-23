/* Numedia Labs — the passeport (2026-12-21, step 4 of the owner's plan « Next 15 site steps »).
   The player's progress (Encre, cards, seals, the season) lived in one browser's localStorage only: clear the cache or
   change phone and the run was gone. A passeport is a code (« K7Q2M-9XD4R ») that keeps it on the server
   (api/passeport.js, a D1 table): no account, no password, no e-mail. Whoever holds the code holds the save.

   Two jobs, one file:
   1. SYNC, on every page that loads assets/carry.js once a code is kept on this device ('numidea-passeport'):
      on load, the device's progress keys go up and the server's merge comes back; a key the server has better
      (another phone played further) is written here, and the next page shows it. On leaving the page (pagehide),
      the keys go up again if they changed. Preferences (language, theme, sound) never travel.
   2. THE PANEL, in any [data-passeport] slot (the Librairie's passport): create a passeport, type one in on a new
      phone, see the code and the Encre left to spend at the Comptoir, forget it on this device.
   Nothing here runs while the server says it has no database (GET /api/passeport → ready:false): the panel stays hidden.
   Window API for other scripts: window.numideaPasseport = { code(), sync(), keys() }. */
(function () {
  'use strict';
  var KEY = 'numidea-passeport', SENT = 'numidea-passeport-sent';
  var SYNC = /^numidea-(save|seals|arcade|marks|pages|card|bank|bank-card|npc-seen|npc-met|carte-stamps|carte-quest|counted|lanterne-[a-z0-9-]{1,60}|lessons(-[a-z0-9]{1,40})?|ep-[a-z0-9-]{1,60})$/;
  var d = document, ls = null;
  try { ls = window.localStorage; } catch (e) { return; }
  if (!ls) return;

  var code = function () { try { return ls.getItem(KEY) || ''; } catch (e) { return ''; } };
  function keys() {
    var o = {};
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && SYNC.test(k)) o[k] = ls.getItem(k); }
    return o;
  }
  var sig = function (o) { var s = JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; })), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  function call(body, keepalive) {
    return fetch('/api/passeport', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: !!keepalive, credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (j) { return r.ok ? j : Promise.reject(j.error || r.status); }, function () { return Promise.reject(r.status); }); });
  }
  /* take what the server holds better (its merge is key by key: api/_passeport.js merge()); true when anything here
     changed. sent is the snapshot this device sent: a key played on since then (another tab, the page still open) is
     left as it is now, so a newer value here is never written over. */
  function adopt(server, sent) {
    var changed = false;
    Object.keys(server || {}).forEach(function (k) {
      if (!SYNC.test(k) || typeof server[k] !== 'string') return;
      var now = ls.getItem(k);
      if (now === server[k] || (sent && now !== (typeof sent[k] === 'string' ? sent[k] : null))) return;
      try { ls.setItem(k, server[k]); changed = true; } catch (e) {}
    });
    if (changed) { try { sessionStorage.setItem(SENT, sig(keys())); } catch (e) {} }
    return changed;
  }
  /* as api/_passeport.js normCode reads it, shown in two groups */
  var norm = function (v) { var x = String(v).toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return x.length === 10 ? x.slice(0, 5) + '-' + x.slice(5) : x; };
  var last = null;   // the last answer: { encre, rank, spent, wallet }
  function sync(leaving) {
    var c = code(); if (!c) return Promise.resolve(null);
    var k = keys(), s = sig(k), was = null;
    try { was = sessionStorage.getItem(SENT); } catch (e) {}
    if (leaving && was === s) return Promise.resolve(last);
    return call({ op: 'save', code: c, keys: k }, leaving).then(function (j) {
      var changed = adopt(j.keys, k);
      try { sessionStorage.setItem(SENT, sig(keys())); } catch (e) {}
      last = { encre: j.encre, rank: j.rank, spent: j.spent, wallet: j.wallet, changed: changed };
      paintAll();
      return last;
    }, function (e) {
      if (e === 'code') { try { ls.removeItem(KEY); } catch (x) {} paintAll(); }   // a code the server no longer knows
      return null;
    });
  }
  window.numideaPasseport = { code: code, sync: sync, keys: keys, last: function () { return last; } };

  /* ---------- the panel ---------- */
  var L = (d.documentElement.getAttribute('lang') || 'fr').slice(0, 2);
  var T = {
    fr: { k: '/ PASSEPORT', h: 'Garder ma progression', lead: 'Ta progression vit dans ce navigateur. Un passeport la garde sur notre serveur : un code, sans compte ni mot de passe. Note-le, et ta partie te suit sur un autre téléphone.',
      make: 'Créer mon passeport', have: 'J’ai déjà un code', enter: 'Ton code de passeport', go: 'Reprendre ma partie', mine: 'Ton code', copy: 'Copier', copied: 'Copié ✓',
      keep: 'Note ce code quelque part. Qui a le code a la partie : ne le partage pas.', wallet: function (w, e) { return w + ' Encre à dépenser au comptoir · ' + e + ' gagnée'; },
      shop: 'Dépenser mon Encre au comptoir →', forget: 'Oublier ce passeport sur cet appareil', forgetAsk: 'Ta progression reste ici et sur le serveur ; seul le code est retiré de cet appareil.', yes: 'Oui, oublier', no: 'Garder',
      bad: 'Ce code n’ouvre aucun passeport. Vérifie les dix caractères.', busy: 'Trop d’essais : réessaie dans quelques minutes.', down: 'Le serveur ne répond pas. Ta progression reste dans ce navigateur.',
      got: 'Partie récupérée. La page se recharge…', newer: 'Une partie plus avancée est arrivée d’un autre appareil.', reload: 'Recharger', saved: 'Sauvegardé' },
    en: { k: '/ PASSPORT', h: 'Keep my progress', lead: 'Your progress lives in this browser. A passport keeps it on our server: one code, no account, no password. Write it down and your game follows you to another phone.',
      make: 'Create my passport', have: 'I already have a code', enter: 'Your passport code', go: 'Resume my game', mine: 'Your code', copy: 'Copy', copied: 'Copied ✓',
      keep: 'Write this code down. Whoever has the code has the game: don’t share it.', wallet: function (w, e) { return w + ' Encre to spend at the counter · ' + e + ' earned'; },
      shop: 'Spend my Encre at the counter →', forget: 'Forget this passport on this device', forgetAsk: 'Your progress stays here and on the server; only the code leaves this device.', yes: 'Yes, forget', no: 'Keep',
      bad: 'That code opens no passport. Check the ten characters.', busy: 'Too many tries: try again in a few minutes.', down: 'The server is not answering. Your progress stays in this browser.',
      got: 'Game restored. Reloading the page…', newer: 'A further game arrived from another device.', reload: 'Reload', saved: 'Saved' },
    ar: { k: '/ جواز السفر', h: 'احفظ تقدّمي', lead: 'تقدّمك محفوظ في هذا المتصفح فقط. جواز السفر يحفظه على خادمنا: رمز واحد، بلا حساب ولا كلمة مرور. اكتبه، فتتبعك لعبتك إلى هاتف آخر.',
      make: 'أنشئ جوازي', have: 'لديّ رمز', enter: 'رمز جواز السفر', go: 'استأنف لعبتي', mine: 'رمزك', copy: 'انسخ', copied: 'نُسخ ✓',
      keep: 'اكتب هذا الرمز في مكان آمن. من يملك الرمز يملك اللعبة: لا تشاركه.', wallet: function (w, e) { return w + ' حبر للإنفاق في الكونتوار · ' + e + ' مكتسب'; },
      shop: 'أنفق حبري في الكونتوار ←', forget: 'انسَ هذا الجواز على هذا الجهاز', forgetAsk: 'يبقى تقدّمك هنا وعلى الخادم؛ يُزال الرمز من هذا الجهاز فقط.', yes: 'نعم، انسَه', no: 'أبقِه',
      bad: 'هذا الرمز لا يفتح أي جواز. تحقّق من الأحرف العشرة.', busy: 'محاولات كثيرة: أعد المحاولة بعد دقائق.', down: 'الخادم لا يجيب. يبقى تقدّمك في هذا المتصفح.',
      got: 'استُعيدت اللعبة. تُعاد تحميل الصفحة…', newer: 'وصلت لعبة أكثر تقدّمًا من جهاز آخر.', reload: 'أعد التحميل', saved: 'محفوظ' },
  }[L === 'en' || L === 'ar' ? L : 'fr'];
  var num = function (n) { try { return Number(n).toLocaleString(L === 'ar' ? 'ar-DZ-u-nu-latn' : L === 'en' ? 'en-US' : 'fr-FR'); } catch (e) { return String(n); } };
  var el = function (tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  var slots = [].slice.call(d.querySelectorAll('[data-passeport]'));
  var root = (function () { var s = d.querySelector('script[src*="carry.js"]'); var m = s && /^(.*\/)assets\/carry\.js/.exec(s.getAttribute('src')); return m ? m[1] : '/'; })();

  function style() {
    if (d.getElementById('pp-style')) return;
    var s = el('style'); s.id = 'pp-style';
    s.textContent = '.pp{border:2px solid var(--ink,#211e1b);padding:18px;margin-block:0 28px;background:var(--cream,#f5ecdc);display:grid;gap:12px;max-inline-size:62ch}'
      + '.pp__k{margin:0;font:700 var(--fs-label,13px)/1 var(--f-mono,monospace);letter-spacing:.08em}'
      + '.pp__h{margin:0;font:900 var(--fs-h3,26px)/.95 var(--f-cond,sans-serif);text-transform:uppercase}'
      + '.pp p{margin:0}.pp__row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
      + '.pp button,.pp a.pp__btn{min-block-size:44px;padding:0 16px;border:2px solid var(--ink,#211e1b);background:transparent;color:inherit;font:700 var(--fs-body,16px) var(--f-body,sans-serif);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}'
      + '.pp .pp__go{background:var(--ink,#211e1b);color:var(--cream,#f5ecdc)}'
      + '.pp input{min-block-size:44px;padding:0 12px;border:2px solid var(--ink,#211e1b);font:700 18px var(--f-mono,monospace);letter-spacing:.12em;text-transform:uppercase;inline-size:15ch;background:#fff;color:#211e1b}'
      + '.pp__code{font:900 clamp(22px,4vw,30px)/1 var(--f-mono,monospace);letter-spacing:.12em;direction:ltr;unicode-bidi:isolate}'
      + '.pp__w{font-weight:700}.pp__msg{font-size:var(--fs-small,14px)}.pp__msg.is-err{color:var(--red,#b3261e)}'
      + '.pp :focus-visible{outline:3px solid var(--amber,#f0b04a);outline-offset:2px}'
      + ':root:lang(ar) .pp__h{text-transform:none}';
    d.head.appendChild(s);
  }

  function paint(slot) {
    var c = code();
    slot.textContent = '';
    var box = el('section', 'pp'); box.setAttribute('aria-labelledby', 'pp-h');
    box.appendChild(el('p', 'pp__k', T.k));
    var h = el('h3', 'pp__h', T.h); h.id = 'pp-h'; box.appendChild(h);
    var m = el('p', 'pp__msg'); m.setAttribute('role', 'status');
    var say = function (t, err) { m.textContent = t; m.className = 'pp__msg' + (err ? ' is-err' : ''); };
    var fail = function (e) { say(e === 'code' ? T.bad : e === 'busy' || e === 429 ? T.busy : T.down, true); };

    if (!c) {
      box.appendChild(el('p', '', T.lead));
      var row = el('div', 'pp__row'), make = el('button', 'pp__go', T.make), have = el('button', '', T.have);
      make.type = have.type = 'button';
      row.appendChild(make); row.appendChild(have); box.appendChild(row);
      var form = el('form', 'pp__row'); form.hidden = true; form.noValidate = true;
      var lab = el('label', 'sr', T.enter); lab.htmlFor = 'pp-in';
      var inp = el('input'); inp.id = 'pp-in'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 14; inp.placeholder = 'XXXXX-XXXXX'; inp.setAttribute('aria-label', T.enter);
      var go = el('button', 'pp__go', T.go); go.type = 'submit';
      form.appendChild(lab); form.appendChild(inp); form.appendChild(go); box.appendChild(form);
      make.addEventListener('click', function () {
        make.disabled = true;
        call({ op: 'new', keys: keys() }).then(function (j) {
          try { ls.setItem(KEY, j.code); sessionStorage.setItem(SENT, sig(keys())); } catch (e) {}
          last = { encre: j.encre, rank: j.rank, spent: j.spent, wallet: j.wallet };
          count('passeport-new'); paintAll(true);
        }, function (e) { make.disabled = false; fail(e); });
      });
      have.addEventListener('click', function () { form.hidden = false; inp.focus(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault(); go.disabled = true;
        // 'save', not 'load': this phone's own progress is merged in key by key, never thrown away
        var mine = keys();
        call({ op: 'save', code: inp.value, keys: mine }).then(function (j) {
          try { ls.setItem(KEY, norm(inp.value)); } catch (x) {}
          adopt(j.keys, mine); count('passeport-load'); say(T.got);
          // the page read the old progress when it loaded: show the restored one, then save the merge
          setTimeout(function () { sync().then(function () { location.reload(); }); }, 600);
        }, function (err) { go.disabled = false; fail(err); inp.focus(); });
      });
    } else {
      var show = el('div', 'pp__row');
      show.appendChild(el('span', 'pp__label', T.mine + ' :'));
      var cd = el('span', 'pp__code', c); show.appendChild(cd);
      var cp = el('button', '', T.copy); cp.type = 'button'; show.appendChild(cp); box.appendChild(show);
      box.appendChild(el('p', 'pp__msg', T.keep));
      if (last) box.appendChild(el('p', 'pp__w', T.wallet(num(last.wallet), num(last.encre))));
      var acts = el('div', 'pp__row');
      var shop = el('a', 'pp__btn', T.shop); shop.href = root + 'comptoir/' + (L === 'fr' ? '' : '?lang=' + L); acts.appendChild(shop);
      var fg = el('button', '', T.forget); fg.type = 'button'; acts.appendChild(fg); box.appendChild(acts);
      if (last && last.changed) {
        var nb = el('div', 'pp__row'); nb.appendChild(el('span', '', T.newer));
        var rl = el('button', 'pp__go', T.reload); rl.type = 'button'; rl.addEventListener('click', function () { location.reload(); });
        nb.appendChild(rl); box.appendChild(nb);
      }
      cp.addEventListener('click', function () {
        Promise.resolve().then(function () { return navigator.clipboard.writeText(c); }).then(function () { cp.textContent = T.copied; setTimeout(function () { cp.textContent = T.copy; }, 2000); }, function () {});
      });
      fg.addEventListener('click', function () {
        if (fg.dataset.ask) { try { ls.removeItem(KEY); } catch (e) {} last = null; count('passeport-forget'); paintAll(true); return; }
        fg.dataset.ask = '1'; fg.textContent = T.yes; say(T.forgetAsk);
      });
    }
    box.appendChild(m);
    slot.appendChild(box);
    slot.hidden = false;
  }
  var ready = false;
  function paintAll(focus) {
    if (!ready || !slots.length) return;
    slots.forEach(paint);
    if (focus) { var f = slots[0].querySelector('.pp__code, .pp__go'); if (f) { f.tabIndex = -1; f.focus(); } }
  }
  var count = function (what) { try { if (window.numideaGame) window.numideaGame(what); } catch (e) {} };

  /* ---------- 3. the community counter (2026-12-21, plan step 14): La Carte shows what every player finished this week
     (api/community.js). This device reports what it finished since its last report: lessons (every district done) and
     traps beaten (« Ma banque, sans piège »'s districts and passed missions, the story episodes). What it already
     reported is kept in 'numidea-counted' (a progress key, so a passeport restored elsewhere does not count twice); the
     first time, everything already done is taken as counted and nothing is sent. ---------- */
  var CKEY = 'numidea-counted', game = null;
  function finished(D) {
    var out = [], get = function (k) { try { return JSON.parse(ls.getItem(k)); } catch (e) { return null; } };
    D.books.forEach(function (b) {
      var S = get(b.store), ids = [].concat.apply([], b.acts.map(function (a) { return a.d; }));
      var ok = S && S.v === 1 && S.d ? ids.filter(function (id) { var r = S.d[id]; return !!(r && r.a && r.x); }) : [];
      ok.forEach(function (id) { out.push('l:' + b.slug + ':' + id); if (b.slug === 'banque') out.push('s:' + id); });
      if (b.slug === 'banque') {
        var ms = get(b.store + '-ms') || {};
        ((D.missions || {}).banque || []).forEach(function (id) {
          var r = ms[id] && ms[id].tr;
          if (r && typeof r.s === 'number' && r.n > 0 && Math.max(r.s, typeof r.b === 'number' ? Math.min(r.b, r.n) : 0) >= Math.ceil(r.n * 2 / 3)) out.push('s:ms:' + id);
        });
      }
    });
    var sv = get('numidea-save');
    if (sv && sv.ep) Object.keys(sv.ep).forEach(function (k) { if (sv.ep[k] && sv.ep[k].done === true) out.push('s:ep:' + k); });
    return out;
  }
  function report(leaving) {
    if (!game) return;
    var now = finished(game), was = null;
    try { was = JSON.parse(ls.getItem(CKEY) || 'null'); } catch (e) {}
    if (!Array.isArray(was)) { try { ls.setItem(CKEY, JSON.stringify(now)); } catch (e) {} return; }
    var fresh = now.filter(function (x) { return was.indexOf(x) < 0; });
    if (!fresh.length) return;
    var n = { scams: fresh.filter(function (x) { return x.charAt(0) === 's'; }).length, lessons: fresh.filter(function (x) { return x.charAt(0) === 'l'; }).length };
    try { ls.setItem(CKEY, JSON.stringify(was.concat(fresh).slice(-2000))); } catch (e) { return; }
    fetch('/api/community', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(n), keepalive: !!leaving, credentials: 'same-origin' }).catch(function () {});
  }
  window.numideaCommunity = { report: report };

  fetch('/api/passeport', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j.ready) return;
    ready = true;
    fetch(root + 'assets/nav/game.json', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (D) {
      if (!D || !Array.isArray(D.books)) return;
      game = D; report();
      window.addEventListener('pagehide', function () { report(true); });
    }, function () {});
    if (slots.length) { style(); paintAll(); }
    sync();
    var leave = function () { sync(true); };
    window.addEventListener('pagehide', leave);
    d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') leave(); });
  }, function () { /* no server (a static preview): the page works as before */ });
})();
