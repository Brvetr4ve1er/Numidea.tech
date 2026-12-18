/* Numidea Labs — the Lanterne's missions (hub/lesson.js, 2026-12-04, thread « Make the Lanterne courses really teach »).
   One mission per act teaches one skill in three steps, set in the act's head (hub/src/lanterne/ex/<slug>/_act-<id>.html,
   a [data-ms="<act>"] slot):
     1. the example: the goal, the method, then Kūro solves one or two cases aloud, one reasoning step per press;
     2. the practice: cases drawn at random from a pool (a retry draws others), each question answered with the reason
        for the pick, right or wrong; a case counts when every question is right at the first try; the clue is marked
        in the case once it is answered;
     3. the transfer: unseen cases, no clue and no correction until the end, a one-line reason in the learner's words,
        then the score, each case's reasons and Kūro's sentence beside the learner's.
   A final mission ("final": 1) is the transfer alone. Words and cases: hub/lanterne/missions/<slug>.<lang>.js
   (window.LANT_MS, built from hub/src/lanterne/missions/<slug>.<lang>.json by scripts/lib/lanterne.mjs), fetched when a
   slot nears the screen. Text goes in by textContent only. Progress on this device only ('<atlas store>-ms', every access
   in try/catch): the example seen, the best practice run, the transfer's score; the learner's sentence is never stored.
   Feedback (2026-12-05): an option may carry « then », what happens next if you do it, shown first, then « why »; an option
   « def » is defensible: not wrong, not the best, half a point in the transfer; a mission that states real-world facts
   (« facts ») lists its sources « src » with the date each was checked.
   Nothing moves by itself; every change answers a press. Without this script the districts work as before. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var slots = [].slice.call(d.querySelectorAll('[data-ms]'));
  if (!slots.length) return;
  var DATA = {}; try { DATA = JSON.parse(d.getElementById('lant-data').textContent); } catch (e) { return; }
  var lang = window.NUMIDEA_LANG || root.getAttribute('lang') || 'fr';
  if (['fr', 'en', 'ar'].indexOf(lang) < 0) lang = 'fr';
  /* a slot may name another book (data-ms-book, 2026-12-14: the season pages, hub/lanterne/saison-01.html, play missions of
     several books): its words come from that book's file and its progress is that book's own key, so a test passed in a
     season is passed in the book's atlas too, and pays once */
  var bookOf = function (s) { return s.getAttribute('data-ms-book') || DATA.slug; };
  var keyOf = function (b) { return (b === DATA.slug && DATA.store ? DATA.store : 'numidea-lanterne-' + b) + '-ms'; };
  var KEY = keyOf(DATA.slug), BOOK = DATA.slug;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var el = function (tag, cls, text) { var n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  var fill = function (s, v) { return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };
  /* a score may carry a half (a defensible pick): shown with the language's own decimal mark */
  var num = function (x) { return String(x).replace('.', lang === 'en' ? '.' : ','); };
  var VERD = { right: '✓ ', def: '≈ ', wrong: '✕ ' };
  /* what a pick says: the verdict, then what happens if you do it, then why; the better move when it was not the best */
  function feedback(op, v, best) {
    var fb = el('p', 'ms-q__fb'); fb.setAttribute('data-v', v);
    fb.appendChild(el('b', null, VERD[v] + (v === 'right' ? U.right : v === 'def' ? U.def : U.wrong) + ' '));
    if (op.then) fb.appendChild(el('span', 'ms-q__then', op.then + ' '));
    fb.appendChild(d.createTextNode(op.why));
    if (best && v !== 'right') { var ra = el('span', 'ms-q__ans'); ra.appendChild(el('b', null, U.better + ' ')); ra.appendChild(d.createTextNode(best.t + (best.then ? '. ' + best.then : '') + ' ' + best.why)); fb.appendChild(ra); }
    return fb;
  }
  var load = function (k) { try { var v = JSON.parse(localStorage.getItem(k || KEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  var emit = function (name, detail) { try { d.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {} };
  var U = null, M = null;

  /* text with its URLs isolated left-to-right (Arabic pages) and, once revealed, its clue marked */
  function rich(n, text, clue) {
    n.textContent = '';
    var s = String(text), at = clue ? s.indexOf(clue) : -1, parts = at < 0 ? [[s, 0]] : [[s.slice(0, at), 0], [clue, 1], [s.slice(at + clue.length), 0]];
    parts.forEach(function (p) {
      var box = p[1] ? el('mark', 'ms-clue') : d.createDocumentFragment();
      String(p[0]).split(/(https?:\/\/\S+|\+?\d[\d x]{6,}\d)/).forEach(function (bit, i) {
        if (!bit) return;
        if (i % 2) { var b = el('bdi', null, bit); b.setAttribute('dir', 'ltr'); box.appendChild(b); } else box.appendChild(d.createTextNode(bit));
      });
      n.appendChild(box);
    });
  }
  /* a case as the learner sees it: the channel, who it seems to come from, the context, the message or the screen */
  function caseNode(c, reveal) {
    var box = el('div', 'ms-case ms-case--' + c.kind);
    var top = el('p', 'ms-case__k');
    top.appendChild(el('b', null, U.from[c.kind] || ''));
    if (c.from) { top.appendChild(d.createTextNode(' · ')); var f = el('span'); rich(f, c.from); top.appendChild(f); }
    box.appendChild(top);
    if (c.ctx) box.appendChild(el('p', 'ms-case__ctx', c.ctx));
    if (c.kind === 'screen') {
      var bal = el('p', 'ms-case__bal'); bal.appendChild(el('span', null, U.bal)); var bv = el('b', null, c.bal); bv.setAttribute('dir', 'ltr'); bal.appendChild(bv); box.appendChild(bal);
      var ul = el('ul', 'ms-case__lines');
      (c.lines || []).forEach(function (l) {
        var li = el('li', l.s === 'wait' ? 'is-wait' : '');
        var nm = el('span', 'ms-case__t'); rich(nm, l.t, reveal && c.clue && l.t.indexOf(c.clue) > -1 ? c.clue : null); li.appendChild(nm);
        if (l.s === 'wait') li.appendChild(el('i', 'ms-case__w', U.wait));
        var a = el('b', 'ms-case__a' + (reveal && c.clue === l.a ? ' ms-clue' : ''), l.a); a.setAttribute('dir', 'ltr'); li.appendChild(a);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    } else {
      var body = el('p', 'ms-case__b'); rich(body, c.body, reveal ? c.clue : null); box.appendChild(body);
    }
    return box;
  }
  /* one question: each option is a button; a pick shows its reason; returns { node, right(): first-try right } */
  function question(q, onRight, lockOnPick) {
    var wrap = el('fieldset', 'ms-q'), first = null, done = false;
    wrap.appendChild(el('legend', 'ms-q__ask', q.ask));
    var opts = el('div', 'ms-q__opts'), fbs = el('div', 'ms-q__fbs'); fbs.setAttribute('aria-live', 'polite');
    q.o.forEach(function (op, j) {
      var b = el('button', 'ms-opt', op.t); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (done) return;
        /* a wrong pick keeps its mark and its reason, so the mistake stays readable beside the answer */
        if (b.getAttribute('data-v') === 'wrong' || b.getAttribute('data-v') === 'def') return;
        [].forEach.call(opts.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var ok = !!op.ok, df = !ok && !!op.def, v = ok ? 'right' : df ? 'def' : 'wrong'; if (first == null) first = ok;
        b.setAttribute('data-v', v);
        var fb = feedback(op, v, null);
        if (!ok) fb.appendChild(d.createTextNode(' ' + (df ? U.defNote : U.retry)));
        fbs.appendChild(fb);
        if (ok) { done = true; [].forEach.call(opts.children, function (x) { if (x !== b) x.disabled = true; }); if (onRight) onRight(); }
      });
      opts.appendChild(b);
    });
    wrap.appendChild(opts); wrap.appendChild(fbs);
    return { node: wrap, first: function () { return first === true; } };
  }
  /* a transfer question: a pick, no reason until the copy is handed in */
  function quietQuestion(q) {
    var wrap = el('fieldset', 'ms-q'), pick = -1;
    wrap.appendChild(el('legend', 'ms-q__ask', q.ask));
    var opts = el('div', 'ms-q__opts');
    q.o.forEach(function (op, j) {
      var b = el('button', 'ms-opt', op.t); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { if (wrap.disabled) return; pick = j; [].forEach.call(opts.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
      opts.appendChild(b);
    });
    wrap.appendChild(opts);
    return {
      node: wrap, picked: function () { return pick; },
      grade: function () {
        wrap.disabled = true;
        var op = q.o[pick], ok = !!op.ok, df = !ok && !!op.def, v = ok ? 'right' : df ? 'def' : 'wrong';
        [].forEach.call(opts.children, function (x, j) { x.disabled = true; if (q.o[j].ok) x.setAttribute('data-v', 'right'); else if (j === pick) x.setAttribute('data-v', v); });
        wrap.appendChild(feedback(op, v, q.o.filter(function (o) { return o.ok; })[0]));
        return ok ? 1 : df ? 0.5 : 0;
      }
    };
  }
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; };
  /* a practice draw: not the cases of the last run where the pool allows, at least one honest case when there is one */
  function draw(m, last) {
    var idx = m.pool.map(function (c, i) { return i; }), fresh = shuffle(idx.filter(function (i) { return (last || []).indexOf(i) < 0; })), old = shuffle(idx.filter(function (i) { return (last || []).indexOf(i) > -1; }));
    var out = fresh.concat(old).slice(0, Math.min(m.draw || 5, idx.length));
    var honest = function (i) { return m.pool[i].fiable === 1; };
    if (m.pool.some(function (c) { return c.fiable === 1; }) && !out.some(honest)) { var h = shuffle(idx.filter(honest))[0]; out[out.length - 1] = h; }
    if (m.pool.some(function (c) { return c.fiable === 0; }) && out.every(honest)) { var t = shuffle(idx.filter(function (i) { return m.pool[i].fiable === 0; }))[0]; out[0] = t; }
    return shuffle(out);
  }

  function mount(slot) {
    var id = slot.getAttribute('data-ms'), m = M[id]; if (!m) return;
    var S = load(), R = function () { return S[id] || (S[id] = {}); }, book = BOOK, KEY_ = KEY;
    /* only this mission's entry is written back, over what the key holds now: two missions of one book on a page never undo each other */
    var keep = function (x) { var now = load(KEY_), was = now[id] && now[id].tr, tr = x[id] && x[id].tr; if (was && tr && was.n === tr.n) tr.b = Math.max(tr.b || 0, was.b || 0, was.s || 0); var wp = now[id] && now[id].pr, pr = x[id] && x[id].pr; if (wp && pr) pr.best = Math.max(pr.best || 0, wp.best || 0); now[id] = x[id]; try { localStorage.setItem(KEY_, JSON.stringify(now)); } catch (e) {} };
    var lab = $('[data-ms-label]', slot), act = lab ? lab.textContent.trim() : '';
    slot.textContent = '';
    /* the card, always on show in the act's head */
    var card = el('div', 'ms-card');
    var k = el('p', 'ms-card__k', fill(U.k, { act: act }));
    var h = el('h3', 'ms-card__h', m.title); h.id = 'ms-' + id + '-h'; h.tabIndex = -1;
    var goal = el('p', 'ms-card__goal'); goal.appendChild(el('b', null, U.goal + ' ')); goal.appendChild(d.createTextNode(m.goal));
    /* real-world facts carry their sources and the date they were checked */
    var srcP = null;
    if (m.src && m.src.length) {
      var dts = m.src.map(function (x) { return x.d; }).sort(); srcP = el('p', 'ms-card__src');
      srcP.appendChild(el('b', null, fill(U.srcK, { d: dts[dts.length - 1] }) + ' '));
      m.src.forEach(function (x, i) {
        if (i) srcP.appendChild(d.createTextNode(' · '));
        if (x.u && /^https:\/\//.test(x.u)) { var a = el('a', null, x.t); a.href = x.u; a.rel = 'noopener'; srcP.appendChild(a); } else srcP.appendChild(d.createTextNode(x.t));
      });
    }
    /* a div, not a p: the build bakes this card in the markup (build-hub.mjs bakeMs), where a list cannot sit in a p */
    var meta = el('div', 'ms-card__meta'); var min = el('span', 'ms-card__min', fill(U.min, { n: m.min })); meta.appendChild(min);
    var chips = el('ol', 'ms-chips'); meta.appendChild(chips);
    var go = el('button', 'btn btn--amber ms-card__go'); go.type = 'button'; go.setAttribute('aria-expanded', 'false');
    var status = el('p', 'ms-card__st'); status.setAttribute('aria-live', 'polite');
    card.appendChild(k); card.appendChild(h); card.appendChild(goal); if (srcP) card.appendChild(srcP); card.appendChild(meta); card.appendChild(status); card.appendChild(go);
    var panel = el('div', 'ms-panel'); panel.hidden = true; panel.id = 'ms-' + id + '-p'; go.setAttribute('aria-controls', panel.id);
    slot.appendChild(card); slot.appendChild(panel);
    var steps = m.final ? [2] : [0, 1, 2];

    function paint() {
      var r = R(); chips.textContent = '';
      steps.forEach(function (s) {
        var st = s === 0 ? (r.ex ? U.st.done : U.st.todo) : s === 1 ? (r.pr ? fill(U.st.score, { n: r.pr.best, N: r.pr.n }) : U.st.todo) : (r.tr ? fill(U.st.score, { n: num(r.tr.s), N: r.tr.n }) : U.st.todo);
        var li = el('li', 'ms-chip' + ((s === 0 && r.ex) || (s === 1 && r.pr && r.pr.best >= m.pass) || (s === 2 && r.tr && r.tr.s === r.tr.n) ? ' is-done' : ''));
        if (!m.final) li.appendChild(el('b', null, (s + 1) + '. '));
        li.appendChild(d.createTextNode(U.steps[s] + ' · ' + st)); chips.appendChild(li);
      });
      var started = r.ex || r.pr || r.tr;
      go.textContent = panel.hidden ? (r.tr ? U.again : started ? U.resume : U.start) : U.close;
      status.textContent = r.tr ? fill(r.tr.s >= Math.ceil(r.tr.n * 2 / 3) ? U.done : U.doneLow, { n: num(r.tr.s), N: r.tr.n }) : '';
      status.hidden = !r.tr;
    }
    go.addEventListener('click', function () {
      if (panel.hidden) { panel.hidden = false; go.setAttribute('aria-expanded', 'true'); var r = R(); open(m.final ? 2 : r.ex ? (r.pr ? 2 : 1) : 0); }
      else { panel.hidden = true; go.setAttribute('aria-expanded', 'false'); h.focus({ preventScroll: true }); }
      paint();
    });

    /* the step tabs, then the step's own body */
    function open(s) {
      panel.textContent = '';
      if (!m.final) {
        var nav = el('ol', 'ms-tabs');
        steps.forEach(function (x) {
          var li = el('li'), b = el('button', 'ms-tab', (x + 1) + '. ' + U.steps[x]); b.type = 'button';
          if (x === s) b.setAttribute('aria-current', 'step');
          b.addEventListener('click', function () { open(x); });
          li.appendChild(b); nav.appendChild(li);
        });
        panel.appendChild(nav);
      }
      var body = el('div', 'ms-step'); panel.appendChild(body);
      (s === 0 ? example : s === 1 ? practice : transfer)(body);
      var hd = $('.ms-step__h', body); if (hd) { hd.tabIndex = -1; hd.focus({ preventScroll: false }); }
      paint();
    }

    function example(body) {
      body.appendChild(el('h4', 'ms-step__h', U.method));
      var ml = el('ul', 'ms-method');
      m.method.forEach(function (x) { var li = el('li'); li.appendChild(el('b', null, x.h)); li.appendChild(el('span', null, x.t)); ml.appendChild(li); });
      body.appendChild(ml);
      var ex = 0, area = el('div', 'ms-ex'); body.appendChild(area);
      var showEx = function () {
        var e = m.example[ex], n = 0; area.textContent = '';
        area.appendChild(el('p', 'k', U.watch + (m.example.length > 1 ? ' · ' + fill(U.exN, { i: ex + 1, N: m.example.length }) : '')));
        area.appendChild(caseNode(e.case, false));
        var ol = el('ol', 'ms-think'); ol.setAttribute('aria-live', 'polite'); area.appendChild(ol);
        var more = el('button', 'btn ms-more', U.more); more.type = 'button'; area.appendChild(more);
        var add = function () {
          var st = e.steps[n++], li = el('li'); li.appendChild(el('b', null, st.h)); li.appendChild(el('span', null, st.t)); ol.appendChild(li);
          if (n >= e.steps.length) {
            more.remove();
            var last = ex === m.example.length - 1, nx = el('button', 'btn btn--amber', last ? U.toPractice : U.nextEx); nx.type = 'button';
            if (last) { R().ex = 1; keep(S); paint(); }
            nx.addEventListener('click', function () { if (last) open(1); else { ex++; showEx(); var k2 = $('.k', area); if (k2) { k2.tabIndex = -1; k2.focus(); } } });
            area.appendChild(nx);
          }
        };
        more.addEventListener('click', add);
        add();
      };
      showEx();
    }

    function practice(body) {
      var r = R(), run = draw(m, r.last), i = 0, score = 0;
      r.last = run; keep(S);
      var head = el('h4', 'ms-step__h'), area = el('div', 'ms-run');
      body.appendChild(head); body.appendChild(area);
      var next = function () {
        if (i >= run.length) return end();
        var c = m.pool[run[i]], qs = [], at = 0;
        head.textContent = fill(U.caseN, { i: i + 1, N: run.length });
        area.textContent = '';
        var cn = caseNode(c, false); area.appendChild(cn);
        var qa = el('div', 'ms-qs'); area.appendChild(qa);
        var foot = el('div', 'ms-foot'); area.appendChild(foot);
        var ask = function () {
          var q = question(c.qs[at], function () {
            at++;
            if (at < c.qs.length) return ask();
            /* the case is answered: its clue marked, the next case offered */
            var fresh = caseNode(c, true); area.replaceChild(fresh, cn); cn = fresh;
            if (c.clue) { var cl = el('p', 'ms-cluenote'); cl.appendChild(el('b', null, U.clue + ' ')); cl.appendChild(d.createTextNode(c.clue)); foot.appendChild(cl); }
            if (qs.every(function (x) { return x.first(); })) score++;
            var nb = el('button', 'btn btn--amber', i + 1 < run.length ? U.nextCase : U.seeScore); nb.type = 'button';
            nb.addEventListener('click', function () { i++; next(); head.focus({ preventScroll: false }); });
            foot.appendChild(nb);
          });
          qs.push(q); qa.appendChild(q.node);
        };
        ask();
      };
      var end = function () {
        var rr = R(), pass = score >= m.pass;
        rr.pr = { best: Math.max(score, rr.pr ? rr.pr.best : 0), n: run.length }; keep(S); paint();
        head.textContent = fill(U.prScore, { n: score, N: run.length });
        area.textContent = '';
        area.appendChild(el('p', 'ms-end ' + (pass ? 'is-pass' : 'is-short'), pass ? U.prPass : fill(U.prFail, { p: m.pass, N: run.length })));
        var row = el('p', 'ms-row');
        var again = el('button', 'btn', U.prAgain); again.type = 'button'; again.addEventListener('click', function () { open(1); });
        var on = el('button', 'btn' + (pass ? ' btn--amber' : ''), pass ? U.toTransfer : U.toTransferAnyway); on.type = 'button'; on.addEventListener('click', function () { open(2); });
        if (pass) { row.appendChild(on); row.appendChild(again); } else { row.appendChild(again); row.appendChild(on); }
        area.appendChild(row);
        emit('numidea:mission', { atlas: book, id: id, step: 'practice', score: score, of: run.length });
      };
      next();
    }

    function transfer(body) {
      var T = m.transfer;
      body.appendChild(el('p', 'k k--red', U.trK));
      body.appendChild(el('h4', 'ms-step__h', m.final ? m.goal : U.trIntro));
      if (m.final) body.appendChild(el('p', 'ms-step__lead', U.trIntro));
      var all = [];
      T.cases.forEach(function (c, ci) {
        var box = el('section', 'ms-tcase'); box.appendChild(el('p', 'ms-tcase__n', fill(U.caseN, { i: ci + 1, N: T.cases.length })));
        var cn = caseNode(c, false); box.appendChild(cn);
        var qs = c.qs.map(function (q) { var x = quietQuestion(q); box.appendChild(x.node); return x; });
        all.push({ c: c, box: box, cn: cn, qs: qs });
        body.appendChild(box);
      });
      var lab = el('label', 'ms-reason'); var lt = el('span', null, U.reasonLabel); var ta = el('textarea'); ta.rows = 2; ta.placeholder = U.reasonPh; ta.maxLength = 400;
      lab.appendChild(lt); lab.appendChild(ta); body.appendChild(lab);
      var msg = el('p', 'ms-msg'); msg.setAttribute('aria-live', 'polite'); body.appendChild(msg);
      var sub = el('button', 'btn btn--amber', U.submit); sub.type = 'button'; body.appendChild(sub);
      sub.addEventListener('click', function () {
        if (all.some(function (a) { return a.qs.some(function (q) { return q.picked() < 0; }); })) { msg.textContent = U.missing; return; }
        var n = 0, N = 0;
        all.forEach(function (a) {
          var fresh = caseNode(a.c, true); a.box.replaceChild(fresh, a.cn); a.cn = fresh;
          a.qs.forEach(function (q) { N++; n += q.grade(); });
        });
        ta.readOnly = true; sub.remove(); msg.textContent = '';
        var rr = R(), pb = rr.tr ? (rr.tr.b != null ? rr.tr.b : rr.tr.s) : 0; rr.tr = { s: n, n: N, b: Math.max(n, rr.tr && rr.tr.n === N ? pb : 0) }; keep(S); paint();
        var res = el('div', 'ms-debrief');
        res.appendChild(el('h4', 'ms-step__h', fill(U.trScore, { n: num(n), N: N })));
        var cmp = el('div', 'ms-cmp');
        var yours = el('div', 'ms-cmp__y'); yours.appendChild(el('p', 'k', U.yours)); yours.appendChild(el('p', null, ta.value.trim() || U.noReason));
        var his = el('div', 'ms-cmp__k'); his.appendChild(el('p', 'k', U.kuros)); his.appendChild(el('p', null, T.model));
        cmp.appendChild(yours); cmp.appendChild(his); res.appendChild(cmp);
        res.appendChild(el('p', 'ms-end ' + (n >= Math.ceil(N * 2 / 3) ? 'is-pass' : 'is-short'), fill(n >= Math.ceil(N * 2 / 3) ? U.done : U.doneLow, { n: num(n), N: N })));
        var row = el('p', 'ms-row');
        var redo = el('button', 'btn', U.redo); redo.type = 'button'; redo.addEventListener('click', function () { open(2); });
        row.appendChild(redo);
        if (!m.final) { var bp = el('button', 'btn', U.redoPractice); bp.type = 'button'; bp.addEventListener('click', function () { open(1); }); row.appendChild(bp); }
        res.appendChild(row);
        body.appendChild(res);
        var hh = $('.ms-step__h', res); hh.tabIndex = -1; hh.focus({ preventScroll: false });
        emit('numidea:mission', { atlas: book, id: id, step: 'transfer', score: n, of: N });
      });
    }
    paint();
    /* the baked card was pressed before its words arrived: the mission opens now */
    slot.setAttribute('data-ms-on', '');
    if (slot.hasAttribute('data-ms-want')) { slot.removeAttribute('data-ms-want'); go.click(); go.focus(); }
  }
  /* the card is baked in the markup (build-hub.mjs bakeMs, 2026-12-18) so the act head keeps its height from the first paint;
     a press on its button before the words arrive loads them, and the mission opens once mounted */
  slots.forEach(function (s) {
    s.addEventListener('click', function (e) {
      if (s.hasAttribute('data-ms-on') || !(e.target.closest && e.target.closest('.ms-card__go'))) return;
      s.setAttribute('data-ms-want', ''); start();
    });
  });

  /* the words and cases: fetched once a slot nears the screen (or is focused), with the page's cache stamp */
  var started = false;
  function start() {
    if (started) return; started = true;
    var me = $('script[src*="lesson.js"]'), ver = ((me && /\?v=\d+/.exec(me.getAttribute('src'))) || [''])[0];
    /* one book's file at a time: each sets window.LANT_MS, kept per book before the next one loads */
    var books = []; slots.forEach(function (s) { var b = bookOf(s); if (b && books.indexOf(b) < 0) books.push(b); });
    var all = window.LANT_MSB = window.LANT_MSB || {};
    var next = function (i) {
      if (i >= books.length) { emit('numidea:ms-ready', { books: books }); return; }
      var b = books[i], x = d.createElement('script'); window.LANT_MS = null; x.src = 'missions/' + b + '.' + lang + '.js' + ver;
      x.onload = function () {
        var L = window.LANT_MS;
        if (L && L.ui && L.missions) {
          all[b] = L; U = L.ui; M = L.missions; BOOK = b; KEY = keyOf(b);
          slots.forEach(function (s) { if (bookOf(s) === b) mount(s); });
        }
        next(i + 1);
      };
      x.onerror = function () { next(i + 1); };
      d.head.appendChild(x);
    };
    next(0);
  }
  /* a page that is all missions (a season) loads them at once */
  if (DATA.msNow) start();
  else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); } }, { rootMargin: '400px 0px' });
    slots.forEach(function (s) { io.observe(s.closest('.acthead') || s); });
    /* a hidden act head has no box: watch the districts' view too */
    var v = $('.view'); if (v) io.observe(v);
  } else start();
})();
