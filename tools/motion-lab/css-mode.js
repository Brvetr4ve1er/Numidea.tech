/* Numidea Labs — the motion lab's "Page motion" mode (2026-12-18): every page's own CSS motion.
   It reads the framed page's stylesheets through the CSSOM: every style rule that sets an animation or
   a transition, where it comes from (file, @media chain, selector), what it matches on this page and
   whether it is running. An edit is a longhand set on that rule in the page (live, nothing reloads);
   "Save to source" sends the longhands to the lab server, which writes them into that rule in the file
   (tools/motion-lab/css-patch.js). The site tempo (the --m-* tokens of assets/tokens.css) edits the same
   way, for every page at once. Freeze + the slider put every animation on the page at one time. */

const $ = (s) => document.querySelector(s);
const A_PROPS = ['animation-duration', 'animation-delay', 'animation-timing-function', 'animation-iteration-count'];
const T_PROPS = ['transition-duration', 'transition-delay', 'transition-timing-function'];
const LABEL = { 'animation-duration': 'Duration', 'animation-delay': 'Delay', 'animation-timing-function': 'Easing', 'animation-iteration-count': 'Repeats',
  'transition-duration': 'Transition duration', 'transition-delay': 'Transition delay', 'transition-timing-function': 'Transition easing' };

export function cssMode({ frame }) {
  const S = { rows: [], sel: null, edits: new Map(), tempo: {}, tempoBase: {}, frozen: false };
  const win = () => frame.contentWindow, doc = () => frame.contentDocument;
  const say = (m, ok) => { const s = $('#cStatus'); s.textContent = m; s.className = 'status ' + (ok ? 'ok' : ok === false ? 'bad' : ''); };

  /* ---- reading the page ---- */
  function collect() {
    const d = doc(); if (!d) return [];
    const W = win(), out = [];
    const all = d.getAnimations ? d.getAnimations({ subtree: true }) : [];
    const walk = (list, media, href) => {
      for (const r of list) {
        if (r instanceof W.CSSMediaRule) walk(r.cssRules, [...media, '@media ' + r.conditionText], href);
        else if (W.CSSSupportsRule && r instanceof W.CSSSupportsRule) walk(r.cssRules, [...media, '@supports ' + r.conditionText], href);
        else if (W.CSSContainerRule && r instanceof W.CSSContainerRule) walk(r.cssRules, [...media, '@container ' + r.conditionText], href);
        else if (r instanceof W.CSSStyleRule) {
          const st = r.style, get = (p) => st.getPropertyValue(p).trim();
          const anim = !!(get('animation-name') && get('animation-name') !== 'none') || !!get('animation') || A_PROPS.some((p) => get(p));
          const trans = !!get('transition') || T_PROPS.some((p) => get(p));
          if (!anim && !trans) continue;
          let els = [];
          try { els = [...d.querySelectorAll(r.selectorText)]; } catch {}
          const names = get('animation-name');
          const running = all.some((a) => a.effect && els.includes(a.effect.target) && (a.animationName ? names.split(/\s*,\s*/).includes(a.animationName) : !!a.transitionProperty));
          out.push({ rule: r, href, media, selector: r.selectorText, anim, trans, names, els, running });
        }
      }
    };
    for (const s of d.styleSheets) { let rs; try { rs = s.cssRules; } catch { continue; } walk(rs, [], s.href); }
    return out;
  }
  const file = (href) => { if (!href) return null; try { return new URL(href).pathname.replace(/^\//, ''); } catch { return null; } };
  const where = (r) => (file(r.href) || 'inline <style> in this page') + (r.media.length ? ' · ' + r.media.join(' › ') : '');

  /* ---- the list ---- */
  function draw() {
    const q = $('#cFind').value.trim().toLowerCase(), used = $('#cUsed').checked, tr = $('#cTrans').checked;
    const list = $('#cList'); list.textContent = '';
    const shown = S.rows.filter((r) => (!used || r.els.length) && (tr || r.anim) &&
      (!q || (r.selector + ' ' + r.names + ' ' + where(r)).toLowerCase().includes(q)));
    $('#cCount').textContent = `${shown.length} of ${S.rows.length} motion rules · ${S.rows.filter((r) => r.running).length} running now`;
    shown.slice(0, 400).forEach((r) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-pressed', String(r === S.sel));
      const name = r.names && r.names !== 'none' ? r.names : (r.trans ? 'transition' : 'animation');
      b.innerHTML = '';
      const t = document.createElement('span'); t.textContent = r.selector; if (r.running) t.className = 'on';
      const sm = document.createElement('small'); sm.textContent = `${name} · ${r.els.length} on page${r.running ? ' · running' : ''} · ${where(r)}`;
      b.append(t, sm);
      b.addEventListener('click', () => pick(r));
      li.append(b); list.append(li);
    });
  }
  function pick(r) {
    S.sel = r; draw();
    $('#cEdit').hidden = false;
    $('#cWhere').textContent = `${r.selector}\n${where(r)}`;
    const box = $('#cFields'); box.textContent = '';
    const st = r.rule.style, props = [...(r.anim ? A_PROPS : []), ...(r.trans ? T_PROPS : [])];
    const shorthand = [r.anim && st.getPropertyValue('animation'), r.trans && st.getPropertyValue('transition')].filter(Boolean).join(' | ');
    if (shorthand) { const p = document.createElement('p'); p.className = 'hint mono'; p.textContent = 'As written: ' + shorthand; box.append(p); }
    props.forEach((p) => {
      const lab = document.createElement('label'); lab.textContent = LABEL[p] + ' ';
      const inp = document.createElement('input'); inp.spellcheck = false; inp.dataset.p = p;
      inp.value = st.getPropertyValue(p).trim() || computed(r, p);
      inp.placeholder = computed(r, p);
      inp.addEventListener('change', () => edit(r, p, inp.value.trim()));
      lab.append(inp); box.append(lab);
    });
  }
  // what the first matched element actually gets (the rule may spell it through var() or a shorthand)
  function computed(r, p) { const el = r.els[0]; return el ? win().getComputedStyle(el).getPropertyValue(p).trim() : ''; }

  /* ---- editing, live ---- */
  function edit(r, p, v) {
    if (!v) return;
    if (/[;{}<>]/.test(v)) return say('Not a plain CSS value: ' + v, false);
    const before = r.rule.style.getPropertyValue(p);
    r.rule.style.setProperty(p, v);
    const now = r.rule.style.getPropertyValue(p);
    if (!now || (now === before && v !== before)) { r.rule.style.setProperty(p, before); return say(`The browser refused ${p}: ${v}`, false); }
    if (!S.edits.has(r)) S.edits.set(r, { orig: {} });
    const e = S.edits.get(r); if (!(p in e.orig)) e.orig[p] = before; e[p] = v;
    replay(r);
    // does this rule win on the page? (a later or more specific rule can set the same property)
    const el = r.els[0], got = el ? win().getComputedStyle(el).getPropertyValue(p).trim() : null;
    const want = r.rule.style.getPropertyValue(p).trim();
    const first = (x) => String(x).split(',')[0].trim();
    if (el && first(got) !== first(want) && !/var\(/.test(want)) {
      const winner = S.rows.find((o) => o !== r && o.els.includes(el) && (o.rule.style.getPropertyValue(p) || o.rule.style.getPropertyValue(p.split('-')[0])) && S.rows.indexOf(o) > S.rows.indexOf(r));
      say(`${p}: ${v} is set on this rule, but another rule wins on the page (it still shows ${got})${winner ? ': ' + winner.selector + ' in ' + where(winner) : ''}. Edit that one instead.`, false);
      r.overridden = true;
    } else { r.overridden = false; say(`${p}: ${v} (live; Save to keep it)`, true); }
  }
  function replay(r) {
    (r ? r.els : [...doc().querySelectorAll('*')]).forEach((el) => el.getAnimations().forEach((a) => { if (a.animationName) { a.cancel(); a.play(); if (S.frozen) { a.pause(); a.currentTime = +$('#cScrub').value; } } }));
  }
  $('#cReplay').addEventListener('click', () => S.sel && replay(S.sel));
  $('#cReset').addEventListener('click', () => {
    const r = S.sel, e = r && S.edits.get(r); if (!e) return;
    for (const [p, v] of Object.entries(e.orig)) { if (v) r.rule.style.setProperty(p, v); else r.rule.style.removeProperty(p); }
    S.edits.delete(r); pick(r); replay(r); say('Edits undone.', true);
  });
  $('#cSave').addEventListener('click', async () => {
    const r = S.sel, e = r && S.edits.get(r);
    if (!e) return say('Nothing edited on this rule yet.', false);
    const f = file(r.href);
    if (!f) return say('This rule sits in an inline <style> of the page, which the build writes: edit it in its template by hand. The live change stays until you reload.', false);
    const props = Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'orig'));
    const res = await fetch('/__motion/css', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ file: f, selector: r.selector, media: r.media, props }) });
    const j = await res.json().catch(() => ({}));
    if (j.ok) { S.edits.delete(r); say(`Saved in ${j.file}${j.rebuilt && j.rebuilt.length ? ' (rebuilt ' + j.rebuilt.join(', ') + ')' : ''}. Before committing: npm run bump, npm run check.`, true); }
    else say('Not saved: ' + (j.error || res.status), false);
  });
  ['#cFind', '#cUsed', '#cTrans'].forEach((s) => $(s).addEventListener('input', draw));

  /* ---- the page clock ---- */
  const anims = () => (doc() && doc().getAnimations ? doc().getAnimations({ subtree: true }) : []);
  $('#cFreeze').addEventListener('change', (e) => {
    S.frozen = e.target.checked;
    anims().forEach((a) => { if (S.frozen) { a.pause(); a.currentTime = +$('#cScrub').value; } else a.play(); });
  });
  $('#cScrub').addEventListener('input', (e) => {
    const t = +e.target.value; $('#cTime').textContent = t + ' ms';
    if (!S.frozen) { $('#cFreeze').checked = true; S.frozen = true; }
    anims().forEach((a) => { a.pause(); a.currentTime = t; });
  });
  $('#cRestart').addEventListener('click', () => { anims().forEach((a) => { a.cancel(); a.play(); if (S.frozen) a.pause(); }); $('#cScrub').value = 0; $('#cTime').textContent = '0 ms'; });

  /* ---- the site tempo ---- */
  async function tempo() {
    const box = $('#tempo'); box.textContent = '';
    const txt = await (await fetch('/assets/tokens.css', { cache: 'no-store' })).text();
    S.tempoBase = Object.fromEntries([...txt.matchAll(/(--m-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
    for (const [k, v] of Object.entries(S.tempoBase)) {
      const lab = document.createElement('label'); lab.textContent = k + ' ';
      const inp = document.createElement('input'); inp.value = S.tempo[k] || v; inp.dataset.t = k; inp.spellcheck = false;
      inp.addEventListener('change', () => {
        const val = inp.value.trim(); if (!val || /[;{}<>]/.test(val)) return say('Not a plain CSS value.', false);
        S.tempo[k] = val; doc().documentElement.style.setProperty(k, val); replay(); say(`${k}: ${val} (live on this page; Save to keep it on every page)`, true);
      });
      lab.append(inp); box.append(lab);
    }
  }
  $('#tSave').addEventListener('click', async () => {
    const changed = Object.entries(S.tempo).filter(([k, v]) => S.tempoBase[k] !== v);
    if (!changed.length) return say('No tempo token changed.', false);
    const res = await fetch('/__motion/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tokens: Object.fromEntries(changed) }) });
    const j = await res.json().catch(() => ({}));
    if (j.ok) { changed.forEach(([k, v]) => { S.tempoBase[k] = v; }); say(`Saved ${changed.length} token${changed.length > 1 ? 's' : ''} in ${j.files.length} stylesheets (${j.files.join(', ')}); rebuilt ${j.rebuilt.join(', ')}. Before committing: npm run bump, npm run check.`, true); }
    else say('Not saved: ' + (j.error || res.status), false);
  });

  return {
    refresh() {
      S.sel = null; S.edits.clear(); S.frozen = false; $('#cFreeze').checked = false; $('#cEdit').hidden = true;
      // reapply the unsaved tempo to the fresh page
      for (const [k, v] of Object.entries(S.tempo)) if (S.tempoBase[k] !== v) doc().documentElement.style.setProperty(k, v);
      S.rows = collect(); draw();
      say(`${S.rows.length} motion rules in this page's stylesheets.`, true);
      document.body.dataset.ready = doc().location.pathname;   // for scripts/motion-lab-test.mjs
    },
    tempo,
    get rows() { return S.rows; }, pick, edit
  };
}
