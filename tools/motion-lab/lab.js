/* Numidea Labs — the motion lab (2026-12-18): the tuning editor for assets/motion/ presets.
   Dev only (npm run motion:lab); never published. It loads a real page with ?motionlab in a frame,
   takes over that page's player (window.NLMotion.players[id]) and drives its clock. Every edit is
   validated (validate.js, the same rules npm run check applies) and, when valid, pushed live with
   player.setPreset(); an invalid edit is listed and the page keeps the last valid one. */
import { validate, serialize, PROPS, EASES, FORMAT } from './validate.js';
import { cssMode } from './css-mode.js';

const $ = (s) => document.querySelector(s);
const FRAME = 1000 / 60;
const S = { p: null, player: null, sel: -1, key: -1, playing: false, loop: false, raf: 0, last: 0, t: 0 };

const status = (msg, ok) => { const s = $('#status'); s.textContent = msg; s.className = 'status ' + (ok ? 'ok' : ok === false ? 'bad' : ''); };
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ---------- the frame: the page, sized like a real screen and scaled to fit ---------- */
function sizeFrame() {
  const [w, h] = $('#screen').value.split('x').map(Number);
  const f = $('#frame'), wrap = $('.frame-wrap'), box = $('.stage');
  f.width = w; f.height = h;
  const k = Math.min(1, (box.clientWidth - 24) / w, (box.clientHeight - 24) / h);
  wrap.style.width = w + 'px'; wrap.style.height = h + 'px'; wrap.style.transform = `scale(${k})`;
  wrap.style.marginBottom = `${-(1 - k) * h}px`;
}
function loadPage() {
  try { sessionStorage.setItem('numidea-intro-home', '1'); } catch {}   // the home intro would cover the hero
  let page = $('#page').value || '/index.html';
  if ($('#rtl').checked && !/^\/(ar|en)\//.test(page)) page = '/ar' + page;
  S.player = null; delete document.body.dataset.ready;
  $('#frame').src = page + (page.includes('?') ? '&' : '?') + 'motionlab';
  status('Loading the page…');
}
const CSS = cssMode({ frame: $('#frame') });
const mode = () => $('#mode').value;
function setMode() {
  const css = mode() === 'css';
  document.querySelectorAll('.css-only').forEach((e) => { e.hidden = !css; });
  document.querySelectorAll('.seq-only').forEach((e) => { e.hidden = css; });
  const fd = $('#frame').contentDocument;
  if (css && fd && /motionlab/.test(fd.location.search) && fd.readyState === 'complete') CSS.refresh();
}
function attach() {
  if (mode() === 'css') { setTimeout(() => CSS.refresh(), 400); }
  if (!S.p) return;
  const w = $('#frame').contentWindow;
  let n = 0;
  const look = () => {
    const pl = w && w.NLMotion && w.NLMotion.players[S.p.id];
    if (pl) { S.player = pl; push(); seek(S.t); status('Attached to ' + S.p.id + ' on ' + $('#page').value, true); return; }
    if (++n > 150) return mode() === 'seq' && status('No player "' + S.p.id + '" on this page after 15 s. Is it the page that plays it? (Page motion mode edits any page.)', false);
    setTimeout(look, 100);
  };
  look();
}

/* ---------- the clock ---------- */
function seek(t) {
  S.t = Math.max(0, Math.min(S.p.duration, t));
  if (S.player) S.player.seek(S.t);
  $('#scrub').value = Math.round(S.t);
  $('#time').textContent = Math.round(S.t) + ' ms';
  const ph = $('#tl .ph'); if (ph) ph.style.left = `calc(200px + (100% - 200px) * ${S.t / S.p.duration})`;
}
function tick(now) {
  if (!S.playing) return;
  const rate = Number($('#rate').value);
  let t = S.t + (now - S.last) * rate; S.last = now;
  if (t >= S.p.duration) { if (S.loop) t = 0; else { seek(S.p.duration); return setPlaying(false); } }
  seek(t);
  S.raf = requestAnimationFrame(tick);
}
function setPlaying(on) {
  S.playing = on; $('#play').textContent = on ? 'Pause' : 'Play';
  cancelAnimationFrame(S.raf);
  if (on) { if (S.t >= S.p.duration) S.t = 0; S.last = performance.now(); S.raf = requestAnimationFrame(tick); }
}

/* ---------- the preset: every edit goes through here ---------- */
function push() {
  const v = validate(S.p);
  if (!v.ok) { status(v.errors.length + ' problem' + (v.errors.length > 1 ? 's' : '') + ' (the page keeps the last valid version):\n' + v.errors.join('\n'), false); return false; }
  if (S.player) { S.player.setPreset(clone(S.p)); S.player.seek(S.t); }
  status('Valid · ' + S.p.tracks.length + ' tracks · ' + S.p.duration + ' ms', true);
  return true;
}
function edit(fn) { fn(); $('#scrub').max = S.p.duration; push(); drawTimeline(); drawTrack(); seek(S.t); }

function setPreset(p, from) {
  S.p = p; S.sel = p.tracks.length ? 0 : -1; S.key = -1;
  $('#duration').value = p.duration; $('#seed').value = p.seed ?? '';
  $('#guard').value = (p.guard || []).join('\n');
  $('#scrub').max = p.duration;
  drawTimeline(); drawTrack(); seek(0);
  if (from === 'import' && S.player && S.player.id !== p.id) { loadPage(); }
  else if (S.player) push();
}

/* ---------- the timeline: one row per track, a diamond per key ---------- */
function drawTimeline() {
  const tl = $('#tl'); tl.textContent = '';
  S.p.tracks.forEach((tr, i) => {
    const row = document.createElement('div'); row.className = 'tr' + (i === S.sel ? ' sel' : '');
    const name = document.createElement('button'); name.type = 'button'; name.className = 'name';
    name.textContent = tr.target + ' · ' + tr.prop; name.title = tr.note || '';
    name.setAttribute('aria-pressed', String(i === S.sel));
    name.addEventListener('click', () => { S.sel = i; S.key = -1; drawTimeline(); drawTrack(); });
    const lane = document.createElement('div'); lane.className = 'lane';
    const ks = tr.keys;
    if (ks.length) { const seg = document.createElement('i'); seg.className = 'seg'; seg.style.left = (ks[0].t / S.p.duration * 100) + '%'; seg.style.width = ((ks.at(-1).t - ks[0].t) / S.p.duration * 100) + '%'; lane.append(seg); }
    ks.forEach((k, j) => {
      const d = document.createElement('button'); d.type = 'button';
      d.className = 'kd' + (i === S.sel && j === S.key ? ' sel' : '');
      d.style.left = (k.t / S.p.duration * 100) + '%';
      d.setAttribute('aria-label', `${tr.target} ${tr.prop}: key ${j + 1} at ${k.t} ms, value ${k.v}`);
      d.addEventListener('click', () => { S.sel = i; S.key = j; seek(k.t); drawTimeline(); drawTrack(); focusKey(); });
      d.addEventListener('keydown', (e) => keyNudge(e, i, j));
      d.addEventListener('pointerdown', (e) => dragKey(e, lane, i, j));
      lane.append(d);
    });
    row.append(name, lane); tl.append(row);
  });
  const ph = document.createElement('i'); ph.className = 'ph'; tl.append(ph);
}
function focusKey() { const d = [...$('#tl').querySelectorAll('.tr')][S.sel]?.querySelectorAll('.kd')[S.key]; if (d) d.focus(); }
function retime(i, j, t) {
  const tr = S.p.tracks[i], ks = tr.keys;
  const lo = j > 0 ? ks[j - 1].t : 0, hi = j < ks.length - 1 ? ks[j + 1].t : S.p.duration;
  ks[j].t = Math.round(Math.max(lo, Math.min(hi, t)));
}
function keyNudge(e, i, j) {
  const step = e.shiftKey ? 100 : 10, k = S.p.tracks[i].keys[j];
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault(); e.stopPropagation();
    S.sel = i; S.key = j;
    edit(() => retime(i, j, k.t + (e.key === 'ArrowLeft' ? -step : step)));
    seek(k.t); focusKey();
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault(); e.stopPropagation(); S.sel = i; S.key = j; removeKey(j);
  }
}
function dragKey(e, lane, i, j) {
  if (e.button !== 0) return;
  const r = lane.getBoundingClientRect();
  const move = (ev) => { edit(() => retime(i, j, (ev.clientX - r.left) / r.width * S.p.duration)); seek(S.p.tracks[i].keys[j].t); };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); focusKey(); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}

/* ---------- the selected track: its keys, values and curves ---------- */
const easeName = (e) => e === undefined ? 'linear' : typeof e === 'string' ? e : Array.isArray(e) ? 'bezier' : 'steps';
function drawTrack() {
  const tr = S.p.tracks[S.sel];
  $('#notrack').hidden = !!tr; $('#trackform').hidden = !tr;
  if (!tr) return;
  $('#tTarget').value = tr.target; $('#tProp').value = tr.prop;
  $('#tJitter').value = tr.jitter || 0; $('#tEnter').checked = !!tr.enter;
  const body = $('#keys'); body.textContent = '';
  const def = PROPS[tr.prop] || { min: -1e3, max: 1e3 };
  tr.keys.forEach((k, j) => {
    const row = document.createElement('tr'); if (j === S.key) row.className = 'sel';
    const td = () => document.createElement('td');
    const t = Object.assign(document.createElement('input'), { type: 'number', value: k.t, min: 0, max: S.p.duration, step: 10 });
    t.setAttribute('aria-label', `key ${j + 1} time, ms`);
    t.addEventListener('change', () => edit(() => { k.t = Number(t.value); }));
    const v = Object.assign(document.createElement('input'), { type: 'number', value: k.v, min: def.min, max: def.max, step: Math.abs(def.max - def.min) > 10 ? 1 : 0.01 });
    v.setAttribute('aria-label', `key ${j + 1} value`);
    v.addEventListener('input', () => { if (v.value !== '') edit(() => { k.v = Number(v.value); }); });
    const e = document.createElement('select'); e.setAttribute('aria-label', `key ${j + 1} ease`);
    [...EASES, 'bezier', 'steps'].forEach((n) => e.append(new Option(n, n)));
    e.value = easeName(k.ease); e.disabled = j === 0;
    e.addEventListener('change', () => edit(() => {
      if (e.value === 'linear') delete k.ease;
      else if (e.value === 'bezier') k.ease = [0.22, 1, 0.36, 1];
      else if (e.value === 'steps') k.ease = { steps: 12 };
      else k.ease = e.value;
      S.key = j;
    }));
    const cell = td(); cell.append(e);
    if (k.ease && k.ease.steps) {
      const n = Object.assign(document.createElement('input'), { type: 'number', value: k.ease.steps, min: 1, max: 200, step: 1 });
      n.style.width = '44px'; n.setAttribute('aria-label', `key ${j + 1} number of steps`);
      n.addEventListener('change', () => edit(() => { k.ease = { steps: Number(n.value) }; }));
      cell.append(n);
    }
    const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', `remove key ${j + 1}`);
    x.addEventListener('click', () => removeKey(j));
    [t, v].forEach((inp) => inp.addEventListener('focus', () => { S.key = j; seek(k.t); drawCurve(); }));
    e.addEventListener('focus', () => { S.key = j; drawCurve(); });
    const a = td(), b = td(), d = td(); a.append(t); b.append(v); d.append(x);
    row.append(a, b, cell, d); body.append(row);
  });
  drawCurve();
}
function removeKey(j) {
  const tr = S.p.tracks[S.sel];
  if (tr.keys.length <= 2) return status('A track keeps at least two keys; remove the track instead.', false);
  edit(() => { tr.keys.splice(j, 1); S.key = Math.min(j, tr.keys.length - 1); });
}
function drawCurve() {
  const tr = S.p.tracks[S.sel], k = tr && tr.keys[S.key];
  const bez = $('#bez'); bez.hidden = !k || S.key === 0;
  if (bez.hidden) return;
  const w = $('#frame').contentWindow, E = (w && w.NLMotion) ? w.NLMotion.easing : null;
  const cv = $('#curve'), g = cv.getContext('2d'), W = cv.width, H = cv.height, pad = 24;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#937F6B'; g.strokeRect(pad, pad, W - 2 * pad, H - 2 * pad);
  if (E) {
    const f = E(k.ease); g.strokeStyle = '#A34135'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 100; i++) { const x = i / 100, y = f(x); const X = pad + x * (W - 2 * pad), Y = H - pad - y * (H - 2 * pad); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }
    g.stroke(); g.lineWidth = 1;
  }
  const arr = Array.isArray(k.ease) ? k.ease : null;
  bez.querySelectorAll('[data-b]').forEach((inp) => { inp.disabled = !arr; inp.value = arr ? arr[inp.dataset.b] : ''; });
}
$('#bez').addEventListener('input', (e) => {
  const tr = S.p.tracks[S.sel], k = tr && tr.keys[S.key];
  if (!k || !Array.isArray(k.ease) || !e.target.dataset.b || e.target.value === '') return;
  const v = Number(e.target.value); k.ease[e.target.dataset.b] = v;
  push(); drawCurve(); seek(S.t);
});

/* ---------- the forms ---------- */
const propOpts = (sel) => Object.keys(PROPS).forEach((p) => sel.append(new Option(`${p} (rest ${PROPS[p].rest}${PROPS[p].unit ? ' ' + PROPS[p].unit : ''})`, p)));
propOpts($('#tProp')); propOpts($('#nProp'));
$('#duration').addEventListener('change', (e) => edit(() => { S.p.duration = Number(e.target.value); }));
$('#seed').addEventListener('change', (e) => edit(() => { if (e.target.value === '') delete S.p.seed; else S.p.seed = Number(e.target.value); }));
$('#guard').addEventListener('change', (e) => edit(() => { S.p.guard = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean); }));
$('#tTarget').addEventListener('change', (e) => edit(() => { S.p.tracks[S.sel].target = e.target.value.trim(); }));
$('#tProp').addEventListener('change', (e) => edit(() => { const tr = S.p.tracks[S.sel]; tr.prop = e.target.value; const r = PROPS[tr.prop].rest; tr.keys[0].v = tr.enter ? tr.keys[0].v : r; tr.keys.at(-1).v = r; }));
$('#tJitter').addEventListener('change', (e) => edit(() => { const n = Number(e.target.value); if (n) S.p.tracks[S.sel].jitter = n; else delete S.p.tracks[S.sel].jitter; }));
$('#tEnter').addEventListener('change', (e) => edit(() => { const tr = S.p.tracks[S.sel]; if (e.target.checked) tr.enter = true; else { delete tr.enter; tr.keys[0].v = PROPS[tr.prop].rest; } }));
$('#addKey').addEventListener('click', () => {
  const tr = S.p.tracks[S.sel], t = Math.round(S.t);
  if (tr.keys.some((k) => k.t === t)) return status('There is already a key at ' + t + ' ms.', false);
  const now = S.player ? S.player.sample(t)[tr.target]?.[tr.prop] : undefined;
  edit(() => { tr.keys.push({ t, v: Math.round((now ?? PROPS[tr.prop].rest) * 1000) / 1000, ease: 'inOut' }); tr.keys.sort((a, b) => a.t - b.t); S.key = tr.keys.findIndex((k) => k.t === t); });
});
$('#delTrack').addEventListener('click', () => { edit(() => { S.p.tracks.splice(S.sel, 1); S.sel = Math.min(S.sel, S.p.tracks.length - 1); S.key = -1; }); });
$('#addTrack').addEventListener('click', () => {
  const target = $('#nTarget').value.trim(), prop = $('#nProp').value;
  if (!target) return status('Name the element (a CSS selector inside ' + S.p.root + ').', false);
  const d = $('#frame').contentDocument, root = d && d.querySelector(S.p.root);
  if (root && !root.querySelector(target)) status('Nothing matches ' + target + ' inside ' + S.p.root + ' on this page; added anyway.', false);
  const r = PROPS[prop].rest, mid = Math.round(S.p.duration / 2);
  edit(() => { S.p.tracks.push({ target, prop, keys: [{ t: 0, v: r }, { t: mid, v: r }, { t: Math.min(S.p.duration, mid + 400), v: r, ease: 'inOut' }] }); S.sel = S.p.tracks.length - 1; S.key = 1; });
});

/* ---------- transport and keyboard ---------- */
$('#play').addEventListener('click', () => setPlaying(!S.playing));
$('#restart').addEventListener('click', () => { seek(0); setPlaying(true); });
$('#loop').addEventListener('change', (e) => { S.loop = e.target.checked; });
$('#scrub').addEventListener('input', (e) => { setPlaying(false); seek(Number(e.target.value)); });
addEventListener('keydown', (e) => {
  const tag = e.target.tagName, typing = (tag === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') || tag === 'TEXTAREA' || tag === 'SELECT';
  if (mode() !== 'seq' || typing || e.target.classList.contains('kd') || !$('#paste').hidden) return;
  if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); setPlaying(!S.playing); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setPlaying(false); seek(S.t + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1) * FRAME); }
  else if (e.key === 'Home') { e.preventDefault(); setPlaying(false); seek(0); }
  else if (e.key === 'End') { e.preventDefault(); setPlaying(false); seek(S.p.duration); }
});

/* ---------- import, export, save ---------- */
function importText(text) {
  let p;
  try { p = JSON.parse(text); } catch (e) { return status('Not JSON: ' + e.message, false), false; }
  const v = validate(p);
  if (!v.ok) return status('Refused, ' + v.errors.length + ' problem' + (v.errors.length > 1 ? 's' : '') + ':\n' + v.errors.join('\n'), false), false;
  setPreset(p, 'import'); status('Imported ' + p.id + '.', true); return true;
}
$('#import').addEventListener('click', () => { $('#paste').hidden = false; $('#pasteText').focus(); });
$('#pasteNo').addEventListener('click', () => { $('#paste').hidden = true; $('#import').focus(); });
$('#pasteOk').addEventListener('click', () => { if (importText($('#pasteText').value)) { $('#paste').hidden = true; $('#import').focus(); } });
$('#pasteFile').addEventListener('click', () => $('#file').click());
$('#paste').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#pasteNo').click(); });
$('#file').addEventListener('change', async (e) => { const f = e.target.files[0]; if (f && importText(await f.text())) $('#paste').hidden = true; e.target.value = ''; });
function guarded(fn) { const v = validate(S.p); if (!v.ok) return status('Fix these first:\n' + v.errors.join('\n'), false); fn(serialize(S.p)); }
$('#export').addEventListener('click', () => guarded((txt) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([txt], { type: 'application/json' })), download: S.p.id + '.json' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); status('Exported ' + S.p.id + '.json', true);
}));
$('#copy').addEventListener('click', () => guarded((txt) => navigator.clipboard.writeText(txt).then(() => status('Copied.', true), () => status('The browser refused the clipboard; use Export.', false))));
$('#save').addEventListener('click', () => guarded(async () => {
  const r = await fetch('/__motion/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ preset: S.p }) });
  const j = await r.json().catch(() => ({}));
  status(j.ok ? 'Saved ' + j.file + '. Then: npm run bump, npm run check, commit.' : 'Not saved:\n' + (j.errors || [r.status]).join('\n'), !!j.ok);
}));

/* ---------- start ---------- */
$('#screen').addEventListener('change', () => { sizeFrame(); });
$('#page').addEventListener('change', loadPage);
$('#mode').addEventListener('change', setMode);
$('#rtl').addEventListener('change', loadPage);
$('#frame').addEventListener('load', attach);
addEventListener('resize', sizeFrame);
$('#preset').addEventListener('change', async (e) => { setPreset(await (await fetch('/assets/motion/presets/' + e.target.value + '.json', { cache: 'no-store' })).json()); loadPage(); });
(async () => {
  let pages = ['index.html'];
  try { pages = await (await fetch('/__motion/pages')).json(); } catch {}
  pages.forEach((p) => $('#page').append(new Option(p, '/' + p)));
  const qs = new URLSearchParams(location.search);
  if (qs.get('page')) $('#page').value = '/' + qs.get('page').replace(/^\//, '');
  if (qs.get('mode') === 'css') $('#mode').value = 'css';
  setMode(); CSS.tempo();
  let ids = [];
  try { ids = await (await fetch('/__motion/presets')).json(); } catch { status('Start the lab with npm run motion:lab (it serves the presets).', false); }
  ids.forEach((id) => $('#preset').append(new Option(id, id)));
  const want = qs.get('preset') || ids[0];
  if (!want) { setPreset({ format: FORMAT, id: 'new-sequence', root: 'main', duration: 2000, seed: 1, guard: ['.btn-primary'], tracks: [] }); sizeFrame(); return loadPage(); }
  $('#preset').value = want;
  setPreset(await (await fetch('/assets/motion/presets/' + want + '.json', { cache: 'no-store' })).json());
  sizeFrame(); loadPage();
})();
