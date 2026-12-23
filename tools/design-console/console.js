/* Numedia Labs — the design console (2026-12-22). `npm run console`, scripts/design-console.mjs.
   The frames show the site's own pages; the console reads their stylesheets through the CSSOM and pairs every
   rule with its place in the source file (same parse on both sides, css-edit.js), so a change can be shown at
   once on the page and written into that rule in the file. After a write the frame takes the file again: what
   is on the canvas is always what is in the code. */
import { rules, decls, split, sides, joinSides, specificity, cmpSpec, shorthands, normSel, normCond, mark } from './css-edit.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k in e && !/^(list|style)$/.test(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter((x) => x != null && x !== false)); return e;
};
const S = { info: null, page: 'index.html', mode: 'select', screens: new Set(['1440x900', '390x844']), boards: [], z: 0.5, x: 60, y: 60, sel: null, src: new Map(), to: 'auto', width: '', state: '', open: new Set(), tab: 'layers', group: 'space', file: null, own: '' };
const WIDTHS = [['', 'Every width'], ['(max-width:599px)', 'Phone only (up to 599)'], ['(max-width:959px)', 'Phone and tablet (up to 959)'], ['(min-width:960px)', 'Desktop only (960 and up)']];
const STATES = ['', ':hover', ':focus-visible', ':active', '::before', '::after'];

/* ---------------- talking to the server ---------------- */
function say(t, kind = '') { const s = $('#status'); s.textContent = t || ''; s.className = 'status ' + kind; }
async function get(p, q = {}) { const r = await (await fetch(`/__console/${p}?${new URLSearchParams(q)}`)).json(); if (!r.ok) throw new Error(r.error); return r; }
let jobs = 0;
async function post(p, b = {}, quiet) {
  jobs++; if (!quiet) say('Writing…', 'busy');
  try { const r = await (await fetch('/__console/' + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-console': '1' }, body: JSON.stringify(b) })).json(); if (!r.ok) throw new Error(r.error); return r; }
  finally { document.body.dataset.jobs = --jobs; }
}
const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { say(e.message, 'bad'); await refresh([...S.src.keys()].filter((f) => f.endsWith('.css')), [], true).catch(() => {}); } };
async function source(f) {
  if (!S.src.has(f)) S.src.set(f, (async () => { const t = await (await fetch('/' + f, { cache: 'no-store' })).text(); return { text: t, rules: rules(t), end: t.indexOf('/* @tokens end */') }; })());
  return S.src.get(f);
}

/* ---------------- the canvas ---------------- */
const world = $('#world'), stage = $('#stage');
function view() { world.style.transform = `translate(${S.x}px,${S.y}px) scale(${S.z})`; world.style.setProperty('--z', S.z); $('#zoomNow').textContent = Math.round(S.z * 100) + '%'; }
function zoomAt(z, cx, cy) { z = Math.min(3, Math.max(0.08, z)); S.x = cx - (cx - S.x) * (z / S.z); S.y = cy - (cy - S.y) * (z / S.z); S.z = z; view(); }
function fit() {
  const w = [...S.screens].reduce((a, s) => a + +s.split('x')[0], 0) + 80 * (S.screens.size - 1), t = Math.max(...[...S.screens].map((s) => +s.split('x')[1]));
  const r = stage.getBoundingClientRect(); S.z = Math.min((r.width - 40) / w, (r.height - 110) / t, 1); S.x = (r.width - w * S.z) / 2; S.y = 40; view();
}
const frameURL = () => `/${S.page}?console`;
function board(size) {
  const [w, t] = size.split('x').map(Number);
  const frame = h('iframe', { title: `${S.page} at ${w} px`, width: w, height: t }), glass = h('div', { class: 'glass' });
  const b = { size, w, frame, glass, rows: [], at: new Map(), el: h('div', { class: 'board' }, h('header', {}, `${w} × ${t}`), frame, glass) };
  b.hover = h('div', { class: 'box hover', hidden: true }); b.marks = h('div'); glass.append(b.marks, b.hover);
  frame.addEventListener('load', guard(() => loaded(b)));
  const point = (e) => { const r = glass.getBoundingClientRect(); return [(e.clientX - r.left) / S.z, (e.clientY - r.top) / S.z]; };
  const under = (e) => { const el = frame.contentDocument?.elementFromPoint(...point(e)); return el && el !== frame.contentDocument.documentElement ? el : null; };
  glass.addEventListener('pointermove', (e) => { if (e.target !== glass) { b.hover.hidden = true; return; } const el = under(e); b.hover.hidden = !el; if (el) put(b.hover, el.getBoundingClientRect()); });
  glass.addEventListener('pointerleave', () => { b.hover.hidden = true; });
  glass.addEventListener('click', (e) => { if (e.target === glass && !S.space) { const el = under(e); if (el) select(el, b); } });
  glass.addEventListener('dblclick', (e) => { if (e.target === glass) typeOn(b); });
  return b;
}
const put = (box, r) => { Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); };
function boards() {
  S.boards.forEach((b) => b.el.remove());
  S.boards = [...S.screens].sort((a, b) => parseInt(b) - parseInt(a)).map(board);
  S.boards.forEach((b) => { world.append(b.el); b.frame.src = frameURL(); b.glass.classList.toggle('off', S.mode === 'browse'); });
  delete document.body.dataset.ready;
}
async function loaded(b) {
  if (b.frame.contentWindow.location.href === 'about:blank') return;
  const d = b.frame.contentDocument, path = b.frame.contentWindow.location.pathname.slice(1).replace(/(^|\/)$/, '$1index.html');
  if (path !== S.page || !new URL(b.frame.contentWindow.location.href).searchParams.has('console')) {   // a link followed in Browse
    if (!S.info.pages.includes(path)) return say(`${path || 'this page'} is not one of the site's pages; it can be looked at, not edited`, 'bad');
    return open(path);
  }
  await d.fonts?.ready?.catch?.(() => {});
  await index(b);
  if (b.keep) { b.frame.contentWindow.scrollTo({ top: b.keep, behavior: 'instant' }); b.keep = 0; }
  if (S.boards.every((x) => x.rows.length)) {
    if (S.again) { const s = S.again; S.again = null; const bb = S.boards.find((x) => x.size === s.size) || S.boards[0], el = refind(bb, s); el ? await select(el, bb, true) : deselect(); }
    if (S.tab === 'layers') layers(); if (S.tab === 'tokens') tokenPane();
    document.body.dataset.ready = S.page;
  }
}

/* every style rule of the framed page, paired with its place in the source */
async function index(b) {
  const W = b.frame.contentWindow, d = b.frame.contentDocument, rows = [];
  const flat = (list, media, out) => { for (const r of list) { if (r instanceof W.CSSStyleRule) out.push({ rule: r, media }); else if (r instanceof W.CSSMediaRule) flat(r.cssRules, [...media, '@media ' + r.conditionText], out); else if (r.cssRules && /^@(supports|container|layer)/i.test(r.cssText)) flat(r.cssRules, [...media, r.cssText.slice(0, r.cssText.indexOf('{')).trim()], out); } return out; };
  const same = (s) => normSel(s).replace(/::(before|after|first-line|first-letter)/g, ':$1').replace(/(^|[\s>+~,(])\*(?=[:.[])/g, '$1').replace(/["\s]/g, '').replace(/\(even\)/g, '(2n)').replace(/\(odd\)/g, '(2n+1)').toLowerCase();
  for (const st of d.styleSheets) {
    let list; try { list = flat(st.cssRules, [], []); } catch { continue; }
    if (st.media.length && !W.matchMedia(st.media.mediaText).matches) continue;
    const f = st.href ? new URL(st.href).pathname.slice(1) : null;
    if (!f) { list.forEach((r) => rows.push({ ...r, file: null, i: -1, selector: r.rule.selectorText })); continue; }
    const src = await source(f), kit = src.end >= 0 ? await source('assets/kit.css') : null;
    let j = 0;
    for (const r of list) {
      let k = j;
      if (list.length !== src.rules.length) {
        // the browser left rules out (an unknown selector), or parts of one inside :is(): the next that reads the same, or starts the same
        const want = same(r.rule.selectorText), seek = (f) => { for (k = j; k < src.rules.length && !f(same(src.rules[k].selector)); k++); };
        seek((s) => s === want); if (k === src.rules.length) seek((s) => s.slice(0, 14) === want.slice(0, 14) && /:(is|where)\(/.test(s));
        if (k === src.rules.length) { rows.push({ ...r, file: null, i: -1, selector: r.rule.selectorText, sheet: f }); continue; }
      }
      j = k + 1;
      const s = src.rules[k]; let file = f, i = k;
      if (s.open < src.end) {   // the copied block: its rules live in kit.css and tokens.css
        const n = kit.rules.findIndex((x) => normSel(x.selector) === normSel(s.selector) && x.media.map(normCond).join() === s.media.map(normCond).join());
        file = n < 0 ? 'assets/tokens.css' : 'assets/kit.css'; i = n < 0 ? 0 : n;
      }
      rows.push({ ...r, file, i, selector: s.selector, sheet: f });
    }
  }
  rows.forEach((r, n) => { r.order = n; });
  b.rows = rows; b.at = new Map();
  for (const r of rows) if (r.file) { const k = r.file + '#' + r.i; (b.at.get(k) || b.at.set(k, []).get(k)).push(r.rule); }
  d.addEventListener('scroll', () => paint(), { passive: true, capture: true });
}
const hidden = (r) => r.sheet === 'assets/home-first.css';   // the first-screen cut repeats styles.css
const live = (r, W) => r.media.every((m) => !/^@media/i.test(m) || W.matchMedia(m.replace(/^@media\s*/i, '')).matches);
/* does the rule style this element in this state, and how strongly */
function strength(r, el, state) {
  let best = null;
  for (const part of split(r.rule.selectorText, ',')) {
    const pe = /::[\w-]+(\([^)]*\))?$/.exec(part)?.[0] || '', act = /:(hover|active|focus(-visible|-within)?)(?![\w-])/.test(part.replace(/:not\([^)]*\)/g, ''));
    let q = part;
    if (state.startsWith('::')) { if (pe !== state || act) continue; q = part.slice(0, -pe.length); }
    else if (pe) continue;
    else if (state) { if (!part.includes(state)) continue; q = part.split(state).join(''); }
    else if (act) continue;
    q = q.replace(/(^|[\s>+~])$/, '$1*').replace(/([\s>+~])(?=[>+~])/g, '$1');
    try { if (!el.matches(q || '*')) continue; } catch { continue; }
    const s = specificity(part); if (!best || cmpSpec(s, best) > 0) best = s;
  }
  return best;
}
function matched(el, b, state = S.state) {
  return b.rows.filter((r) => !hidden(r)).map((r) => ({ r, s: strength(r, el, state) })).filter((x) => x.s).sort((x, y) => cmpSpec(x.s, y.s) || x.r.order - y.r.order).map((x) => x.r);
}
const names = (p) => [p, ...shorthands(p)];
/* a side is also set by its logical name (padding-block, margin-inline-start), which the browser keeps apart */
const otherEnd = (p, x) => { const e = /-(start|end)$/.exec(x)?.[1]; if (!e) return false; const s = p.split('-').at(-1), rtl = S.sel && S.sel.b.frame.contentWindow.getComputedStyle(S.sel.el).direction === 'rtl'; return (s === 'top' ? 'start' : s === 'bottom' ? 'end' : (s === 'left') !== rtl ? 'start' : 'end') !== e; };
const sets = (r, p) => { const st = r.rule.style; return !!st.getPropertyValue(p) || shorthands(p).some((x) => { const v = st.getPropertyValue(x); return v && (/var\(/.test(v) || (/-(block|inline)/.test(x) && !/-(block|inline)/.test(p))) && !otherEnd(p, x); }); };
function winner(list, p, W) { let w = null, wi = false; for (const r of list) if (sets(r, p) && live(r, W)) { const imp = names(p).some((x) => r.rule.style.getPropertyPriority(x) === 'important'); if (imp || !wi) { w = r; wi = imp; } } return w; }
async function written(r) { if (!r?.file) return []; const s = await source(r.file), x = s.rules[r.i]; return x ? decls(s.text.slice(x.open + 1, x.close)) : []; }
const SIDE = { top: 0, right: 1, bottom: 2, left: 3 };
/* a property as the rule spells it: 'var(--s-4)', not 16px */
async function authored(r, p) {
  const l = await written(r), d = l.findLast((x) => x.prop === p);
  if (d) return d.value;
  const m = /^(padding|margin)-(top|right|bottom|left)$/.exec(p), sh = m && l.findLast((x) => x.prop === m[1]);
  if (sh) return sides(sh.value)?.[SIDE[m[2]]] ?? null;
  if (m) {   // the logical pair: padding-block: a b, or its start and end
    const v = m[2] === 'top' || m[2] === 'bottom', rtl = S.sel && S.sel.b.frame.contentWindow.getComputedStyle(S.sel.el).direction === 'rtl';
    const end = v ? m[2] === 'bottom' : (m[2] === 'right') !== rtl, ax = `${m[1]}-${v ? 'block' : 'inline'}`, x = l.findLast((q) => q.prop === ax || q.prop === `${ax}-${end ? 'end' : 'start'}`);
    if (x) { const q = split(x.value, ' '); return x.prop === ax && end ? q[1] ?? q[0] : q[0]; }
  }
  const g = /^(row|column)-gap$/.test(p) && l.findLast((x) => x.prop === 'gap'); if (g) { const v = split(g.value, ' '); return p[0] === 'r' ? v[0] : v[1] ?? v[0]; }
  const bg = p === 'background-color' && l.findLast((x) => x.prop === 'background');
  if (bg && /^(#|var\(|rgb|hsl|[a-z]+$)/.test(bg.value) && split(bg.value, ' ').length === 1) return bg.value;
  return null;
}

/* ---------------- selection ---------------- */
const label = (el) => { const c = [...el.classList].filter((x) => !/^(is-|in$|on$|js-)/.test(x))[0]; return el.localName + (el.id ? '#' + el.id : c ? '.' + c : ''); };
const dcOf = (el) => el.closest('[data-dc]')?.dataset.dc;
const sig = (el, b) => { const like = b.frame.contentDocument.getElementsByTagName(el.localName), k = (x) => x.id + '|' + (x.getAttribute('data-i18n') || '') + '|' + [...x.classList].join(' ') + '|' + x.textContent.slice(0, 60); const key = k(el); return { size: b.size, tag: el.localName, key, cls: [...el.classList].join(' '), n: [...like].filter((x) => k(x) === key).indexOf(el), dc: dcOf(el), k }; };
function refind(b, s) { const l = [...b.frame.contentDocument.getElementsByTagName(s.tag)]; return l.filter((x) => s.k(x) === s.key)[Math.max(0, s.n)] || l.find((x) => x.dataset.dc === s.dc && [...x.classList].join(' ') === s.cls) || null; }
async function select(el, b, quiet) {
  S.sel = { el, b }; if (!quiet) { S.to = 'auto'; S.state = ''; S.own = ''; }
  // the other screens come to the same element
  if (!quiet) for (const x of S.boards) if (x !== b) { const t = twin(x), r = t?.getBoundingClientRect(); if (r && r.height && (r.bottom < 40 || r.top > x.frame.height - 40)) t.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  paint(); await inspect(); if (S.tab === 'layers') layers(); if (!quiet) say('');
}
function deselect() { S.sel = null; paint(); inspect(); }
function twin(b) { const { el, b: from } = S.sel; if (b === from) return el; const dc = el.dataset.dc; return dc ? b.frame.contentDocument.querySelector(`[data-dc="${dc}"]`) : null; }
function paint() {
  for (const b of S.boards) {
    b.marks.textContent = ''; b.hover.hidden = true;
    if (!S.sel) continue;
    const el = twin(b); if (!el || !el.isConnected) continue;
    const r = el.getBoundingClientRect(), main = b === S.sel.b;
    const box = h('div', { class: 'box ' + (main ? 'sel' : 'twin') }); put(box, r); b.marks.append(box);
    if (!main || S.mode !== 'select') continue;
    const cs = b.frame.contentWindow.getComputedStyle(el), n = (p) => parseFloat(cs.getPropertyValue(p)) || 0;
    const B = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((s) => [s, n(`border-${s}-width`)]));
    const P = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((s) => [s, n('padding-' + s)])), M = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((s) => [s, n('margin-' + s)]));
    const add = (cls, l, t, w, q) => { if (w > 0 && q > 0) { const x = h('div', { class: 'box ' + cls }); put(x, { left: l, top: t, width: w, height: q }); b.marks.append(x); } };
    const i = { left: r.left + B.left, top: r.top + B.top, right: r.right - B.right, bottom: r.bottom - B.bottom };
    add('pad', i.left, i.top, i.right - i.left, P.top); add('pad', i.left, i.bottom - P.bottom, i.right - i.left, P.bottom);
    add('pad', i.left, i.top + P.top, P.left, i.bottom - i.top - P.top - P.bottom); add('pad', i.right - P.right, i.top + P.top, P.right, i.bottom - i.top - P.top - P.bottom);
    add('mar', r.left, r.top - M.top, r.width, M.top); add('mar', r.left, r.bottom, r.width, M.bottom); add('mar', r.left - M.left, r.top, M.left, r.height); add('mar', r.right, r.top, M.right, r.height);
    if (cs.display !== 'inline') for (const s of ['top', 'right', 'bottom', 'left']) {
      const v = s === 'top' || s === 'bottom', mx = (r.left + r.right) / 2, my = (r.top + r.bottom) / 2, off = 18 / S.z;
      grip(b, 'padding', s, v ? mx - off : s === 'left' ? i.left + P.left : i.right - P.right, v ? (s === 'top' ? i.top + P.top : i.bottom - P.bottom) : my - off, P[s]);
      grip(b, 'margin', s, v ? mx + off : s === 'left' ? r.left - M.left : r.right + M.right, v ? (s === 'top' ? r.top - M.top : r.bottom + M.bottom) : my + off, M[s]);
    }
    const tag = h('div', { class: 'tag' }, h('span', {}, `${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}`), h('button', { type: 'button', 'aria-label': 'Move earlier', onclick: () => shift(-1) }, '↑'), h('button', { type: 'button', 'aria-label': 'Move later', onclick: () => shift(1) }, '↓'));
    const th = 20 / S.z, fh = b.frame.height; tag.style.left = Math.max(0, r.left) + 'px'; tag.style.top = Math.min(fh - th, Math.max(0, r.top - th - 2)) + 'px'; b.marks.append(tag);
  }
}
/* the handles: drag a padding (cyan) or a margin (amber); it snaps to the spacing scale, Alt for free pixels */
function grip(b, kind, s, x, y, start) {
  const g = h('div', { class: 'h ' + (kind === 'margin' ? 'm' : ''), title: `${kind}-${s}: ${start}px` }); g.dataset.s = s; g.dataset.k = kind; g.style.left = x + 'px'; g.style.top = y + 'px';
  g.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); const x0 = e.clientX, y0 = e.clientY; let val = null;
    const sign = kind === 'padding' ? { top: 1, left: 1, bottom: -1, right: -1 }[s] : { top: -1, left: -1, bottom: 1, right: 1 }[s];
    const mv = (m) => {
      const d = (s === 'top' || s === 'bottom' ? m.clientY - y0 : m.clientX - x0) / S.z * sign; let px = Math.round(start + d); if (kind === 'padding') px = Math.max(0, px);
      const t = !m.altKey && scale().find((k) => Math.abs(k.px - px) <= 2); val = t ? `var(${t.name})` : px + 'px';
      S.sel.el.style.setProperty(`${kind}-${s}`, val, 'important'); say(`${kind}-${s}: ${val}${t ? ` (${t.px}px)` : ''}`, 'busy');
      const [bx] = $$('.sel', b.marks); if (bx) put(bx, S.sel.el.getBoundingClientRect());
    };
    const up = guard(async () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); S.sel.el.style.removeProperty(`${kind}-${s}`); if (!S.sel.el.getAttribute('style')) S.sel.el.removeAttribute('style'); if (val) await writeSide(kind, s, val); else paint(); });
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  b.marks.append(g);
}
const scale = () => S.info.tokens.filter((t) => t.group === 'Space').map((t) => ({ name: t.name, px: parseFloat(t.value) })).filter(() => hasTokens());
const hasTokens = () => !!S.sel?.b.frame.contentWindow.getComputedStyle(S.sel.b.frame.contentDocument.documentElement).getPropertyValue('--s-4').trim();

/* ---------------- writing a style ---------------- */
const key = (r) => r.file + '#' + r.i;
const isKit = (r) => r.file === 'assets/kit.css', broad = (r) => split(r.selector, ',').every((s) => /^(\*|html|body|:root)?$/.test(s.replace(/::?[\w-]+(\([^)]*\))?/g, '').trim()) || !/[.#[]/.test(s));
function home(list, W) { const l = list.filter((r) => r.file && r.file !== 'assets/tokens.css' && live(r, W)); return l.findLast((r) => !r.media.length && !broad(r)) || l.findLast((r) => !broad(r)) || null; }
/* one element's own selector: its id, or the shortest class path only it answers to */
function only(el, d) {
  if (el.id) return '#' + CSS.escape(el.id);
  const one = (e) => { const c = [...e.classList].filter((x) => !/^(is-|in$|on$|js-|reveal)/.test(x)).slice(0, 2); return c.length ? '.' + c.map(CSS.escape).join('.') : e.localName; };
  let s = '', e = el;
  for (let k = 0; e && e !== d.documentElement && k < 6; k++, e = e.parentElement) {
    let me = e.id && e !== el ? '#' + CSS.escape(e.id) : one(e);
    const sib = [...(e.parentElement?.children || [])].filter((x) => x !== e && x.matches(me)); if (sib.length) me += `:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`;
    s = s ? `${me}>${s}` : me;
    try { if (d.querySelectorAll(s).length === 1) return s; } catch { break; }
  }
  return s;
}
/* where an edit of property p goes: { row } a rule that exists, or { add: {file, selector, media} } */
function target(p) {
  const { el, b } = S.sel, W = b.frame.contentWindow, list = matched(el, b);
  let row = S.to === 'auto' ? winner(list, p, W) : S.to === 'new' ? null : list.find((r) => key(r) === S.to);
  if (row && (!row.file || row.file === 'assets/tokens.css')) row = null;
  // an inherited or reset-wide rule is not this element's: its own rule takes the edit
  if (S.to === 'auto' && (!row || broad(row))) row = home(list, W);
  const base = row || home(matched(el, b, ''), W);
  const file = (base && !isKit(base) ? base : matched(el, b, '').findLast((r) => r.file && !/^assets\/(kit|tokens|fonts)/.test(r.file)) || b.rows.findLast((r) => r.file && !hidden(r) && !/^assets\/(kit|tokens|fonts)|fonts\//.test(r.file)))?.file;
  if (!row) { const s = S.to === 'new' || !base ? S.own || only(el, b.frame.contentDocument) : base.selector; return { add: { file, selector: S.state && !s.includes(S.state) ? split(s, ',').map((x) => x + S.state).join(',') : s, media: S.width || null } }; }
  if (!S.width) return { row };
  const cond = normCond('@media ' + S.width), has = (r) => r.media.some((m) => normCond(m) === cond);
  if (has(row)) return { row };
  const there = b.rows.findLast((r) => !hidden(r) && r.file === row.file && normSel(r.selector) === normSel(row.selector) && r.media.length === 1 && has(r));
  return there ? { row: there } : { add: { file: isKit(row) ? file : row.file, selector: row.selector, media: S.width } };
}
/* props: {prop: value} or a function of the target rule's own declarations */
async function write(p, props) {
  const t = target(p); let out;
  if (t.row) {
    const o = typeof props === 'function' ? props(await written(t.row)) : props, s = await source(t.row.file);
    out = await post('css', { file: t.row.file, target: { index: t.row.i, selector: s.rules[t.row.i].selector }, props: o });
  } else {
    const o = typeof props === 'function' ? props([]) : props;
    if (Object.values(o).every((v) => v === null)) return say('Nothing to remove there.');
    out = await post('css', { file: t.add.file, add: { selector: t.add.selector, media: t.add.media, props: Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)) } });
  }
  await refresh(out.files, out.built);
  const where = t.row ? `${t.row.file} · ${t.row.selector}` : `${t.add.file} · new rule ${t.add.selector}${t.add.media ? ' at ' + t.add.media : ''}`;
  // does it show? a stronger rule elsewhere, or a style set by a script, can still win
  if (S.sel && !S.state) {
    const { el, b } = S.sel, W = b.frame.contentWindow, now = winner(matched(el, b), p, W);
    if (el.style.getPropertyValue(p)) return say(`Written in ${where}. A script sets ${p} on this element itself, so the page still shows that.`, 'bad');
    const mine = now && (t.row ? key(now) === key(t.row) : now.file === t.add.file && normSel(now.selector) === normSel(t.add.selector));
    const v = typeof props === 'function' ? true : props[p];
    if (v !== null && now && !mine) return say(S.width && !W.matchMedia(S.width).matches ? `Written in ${where}. It shows on the screens of that width.` : `Written in ${where}, but a stronger rule wins on this screen: ${now.selector} in ${now.file || 'the page itself'}. Choose it under « Write to ».`, S.width ? '' : 'bad');
  }
  say(out.unchanged ? 'Already so in the code.' : `Written in ${where}`);
}
const writeSide = (kind, s, v) => write(`${kind}-${s}`, (own) => {
  const sh = own.findLast((d) => d.prop === kind), rest = own.some((d) => d.prop.startsWith(kind + '-')), four = sh && !rest && sides(sh.value);
  if (four && v !== null) { four[SIDE[s]] = v; return { [kind]: joinSides(four) }; }
  return { [`${kind}-${s}`]: v };
});

/* after a write (here, or anywhere else): the frames take the files again */
async function refresh(files = [], built = [], quiet) {
  files.forEach((f) => S.src.delete(f));
  if (built?.includes('build-tokens.mjs')) for (const f of [...S.src.keys()]) if (f.endsWith('.css')) { S.src.delete(f); files = [...new Set([...files, f])]; }
  if (files.includes('assets/styles.css')) { S.src.delete('assets/home-first.css'); files = [...files, 'assets/home-first.css']; }
  if (files.some((f) => /\.(html|js|json|mjs)$/.test(f))) {
    if (S.sel) S.again = sig(S.sel.el, S.sel.b); delete document.body.dataset.ready;
    await Promise.all(S.boards.map((b) => new Promise((ok) => { b.keep = b.frame.contentWindow.scrollY; b.rows = []; b.frame.addEventListener('load', ok, { once: true }); b.frame.contentWindow.location.reload(); })));
    await until(() => document.body.dataset.ready);
  } else if (files.some((f) => f.endsWith('.css'))) {
    await Promise.all(S.boards.map(async (b) => {
      const d = b.frame.contentDocument; if (!d) return;
      await Promise.all($$('link[rel="stylesheet"]', d).filter((l) => files.includes(new URL(l.href).pathname.slice(1))).map((l) => new Promise((ok) => {
        const n = l.cloneNode(); const u = new URL(l.href); u.searchParams.set('dc', Date.now()); n.href = u; n.onload = n.onerror = () => { l.remove(); ok(); }; l.after(n);
      })));
      await index(b);
    }));
    if (S.sel) { paint(); await inspect(); }
    if (S.tab === 'tokens') tokenPane();
  }
  if (!quiet) await state();
}
const until = async (f, ms = 15000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('the page did not come back; reload the console'); await new Promise((r) => setTimeout(r, 30)); } };
async function state() { S.info = await get('state'); $('#undo').disabled = !S.info.past.length; $('#redo').disabled = !S.info.future; $('#undo').title = S.info.past.length ? 'Undo ' + S.info.past.at(-1).label : 'Nothing to undo'; fillLists(); if (S.tab === 'log') logPane(); }

/* ---------------- the inspector ---------------- */
const HEXISH = /^#[0-9a-f]{3,8}$/i;
const toHex = (c) => { const m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(c); return m ? '#' + m.slice(1, 4).map((x) => (+x).toString(16).padStart(2, '0')).join('') : HEXISH.test(c) ? (c.length === 4 ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c.slice(0, 7)) : '#000000'; };
/* ↑ ↓ in a value: a number moves by 1 (Shift 10), a token to its neighbour on the scale */
function nudge(e) {
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; const i = e.target, up = e.key === 'ArrowUp' ? 1 : -1, v = i.value || i.placeholder;
  const t = /^var\((--[a-z]+-)([\w-]+)\)$/.exec(v);
  if (t) { const l = S.info.tokens.filter((x) => x.name.startsWith(t[1])), n = l[l.findIndex((x) => x.name === t[1] + t[2]) + up]; if (n) { e.preventDefault(); i.value = `var(${n.name})`; } return; }
  const m = /^(-?[\d.]+)([a-z%]*)$/.exec(v); if (!m) return;
  e.preventDefault(); const st = (/^(rem|em)$/.test(m[2]) ? 0.0625 : /^$/.test(m[2]) && Math.abs(+m[1]) < 10 ? 0.05 : 1) * (e.shiftKey ? 10 : 1); i.value = +(+m[1] + up * st).toFixed(4) + m[2];
}
function commitOn(i, fn) { i.addEventListener('keydown', nudge); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } if (e.key === 'Escape') { i.value = i.dataset.was; i.blur(); e.stopPropagation(); } }); i.addEventListener('change', guard(async () => { const v = i.value.trim(); if (v === i.dataset.was) return; await fn(v || null); })); }
const FIELDS = {
  Layout: [['display', ['block', 'flex', 'grid', 'inline', 'inline-block', 'inline-flex', 'inline-grid', 'contents', 'none']], ['flex-direction', ['row', 'row-reverse', 'column', 'column-reverse'], 'flex'], ['flex-wrap', ['nowrap', 'wrap', 'wrap-reverse'], 'flex'], ['grid-template-columns', null, 'grid'], ['grid-template-rows', null, 'grid'],
    ['justify-content', ['normal', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly', 'stretch'], 'box'], ['align-items', ['normal', 'stretch', 'flex-start', 'center', 'flex-end', 'baseline'], 'box'], ['row-gap', 'space', 'box'], ['column-gap', 'space', 'box'], ['order', null, 'in'], ['flex', null, 'in-flex'], ['grid-column', null, 'in-grid'], ['align-self', ['auto', 'stretch', 'flex-start', 'center', 'flex-end'], 'in']],
  Size: [['width', 'space'], ['height', 'space'], ['min-width', 'space'], ['min-height', 'space'], ['max-width', 'space'], ['max-height', 'space'], ['aspect-ratio'], ['overflow', ['visible', 'hidden', 'clip', 'auto', 'scroll']], ['object-fit', ['fill', 'contain', 'cover', 'none', 'scale-down'], 'img'], ['object-position', null, 'img']],
  Position: [['position', ['static', 'relative', 'absolute', 'fixed', 'sticky']], ['top', 'space', 'pos'], ['right', 'space', 'pos'], ['bottom', 'space', 'pos'], ['left', 'space', 'pos'], ['z-index'], ['transform']],
  Type: [['font-family'], ['font-size', 'type'], ['font-weight'], ['line-height'], ['letter-spacing'], ['text-align', ['start', 'center', 'end', 'justify']], ['text-transform', ['none', 'uppercase', 'lowercase', 'capitalize']], ['text-wrap', ['wrap', 'nowrap', 'balance', 'pretty']], ['color', 'colour']],
  Surface: [['background-color', 'colour'], ['background-image'], ['border-width'], ['border-style', ['none', 'solid', 'dashed', 'dotted', 'double']], ['border-color', 'colour'], ['border-radius', 'corners'], ['box-shadow', 'depth'], ['opacity'], ['filter']],
};
let run = 0;
async function inspect() {
  const me = ++run, box = $('#inspector');
  if (!S.sel) { box.replaceChildren(h('div', { class: 'none' }, h('p', {}, h('b', {}, 'Click anything on a page.'), ' Its spacing, type, colours, words and markup open here, and each change is written into the code.'), h('p', {}, 'Drag the cyan handles for padding and the amber ones for margin. Double-click words to type over them. Scroll with the wheel; Ctrl and the wheel zooms, Space and drag moves the canvas.'), h('p', {}, 'Browse lets you use the page itself: menus, hovers, links.'))); return; }
  const { el, b } = S.sel, W = b.frame.contentWindow, d = b.frame.contentDocument, cs = W.getComputedStyle(el, S.state.startsWith('::') ? S.state : null), list = matched(el, b), keep = box.scrollTop;
  const chain = []; for (let e = el; e && e !== d.documentElement; e = e.parentElement) chain.unshift(e);
  const crumbs = h('nav', { class: 'crumbs', 'aria-label': 'Path' }, chain.slice(-6).map((e) => h('button', { type: 'button', onclick: () => select(e, b) }, label(e))));
  const editRows = list.filter((r) => r.file && r.file !== 'assets/tokens.css');
  const count = (r) => { try { return d.querySelectorAll(r.rule.selectorText.replace(/::[\w-]+/g, '')).length; } catch { return 0; } };
  const own = S.own || only(el, d);
  const pick = (labelText, value, opts, on) => h('label', { class: 'fld' }, h('span', {}, labelText), h('div', {}, h('select', { onchange: (e) => { on(e.target.value); inspect(); } }, opts.map(([v, t]) => h('option', { value: v, selected: v === value }, t)))));
  const reach = target('padding-top'), rr = reach.row;
  const scope = h('section', { class: 'sec', 'aria-label': 'Where edits go' },
    pick('Write to', S.to, [['auto', 'Where each value is set now'], ...editRows.slice().reverse().map((r) => [key(r), `${r.selector.slice(0, 60)}${r.media.length ? ' @' : ''} · ${count(r)} here · ${r.file.split('/').pop()}`]), ['new', 'This element only (new rule)']], (v) => { S.to = v; }),
    S.to === 'new' && field('Selector', own, own, (v) => { d.querySelectorAll(v || own); S.own = v || ''; inspect(); }, { note: `${d.querySelectorAll(own).length} on this page` }),
    pick('Screens', S.width, WIDTHS, (v) => { S.width = v; }), pick('State', S.state, STATES.map((s) => [s, s || 'At rest']), (v) => { S.state = v; }),
    h('p', { class: 'hint' }, rr ? `${count(rr)} on this page follow ${rr.selector.length > 48 ? 'this rule' : rr.selector}; ${rr.file} is loaded by ${S.info.sheetPages[rr.file] || (isKit(rr) ? 'most' : 1)} pages.` : `Adds ${reach.add.selector} to ${reach.add.file}.`));
  const model = async (kind) => { const o = {}; for (const s of Object.keys(SIDE)) { const p = `${kind}-${s}`, w = winner(list, p, W), v = w && await authored(w, p); const i = h('input', { value: v ?? '', placeholder: cs.getPropertyValue(p), list: 'dl-space', spellcheck: false, 'aria-label': p, title: w ? `${w.selector} · ${w.file || 'in the page'}` : 'not set' }); i.dataset.was = v ?? ''; i.dataset.p = p; commitOn(i, (x) => writeSide(kind, s, x)); o[s] = i; } return o; };
  const M = await model('margin'), P = await model('padding');
  const spacing = sec('Spacing', h('div', { class: 'model' }, h('span', { class: 'lab' }, 'margin'), M.top, h('div', { class: 'mid' }, M.left, h('div', { class: 'in' }, h('span', { class: 'lab' }, 'padding'), P.top, h('div', { class: 'mid' }, P.left, h('em', {}, `${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`), P.right), P.bottom), M.right), M.bottom));
  const pd = el.parentElement ? W.getComputedStyle(el.parentElement).display : '', disp = cs.display;
  const show = (w) => !w || (w === 'flex' && /flex/.test(disp)) || (w === 'grid' && /grid/.test(disp)) || (w === 'box' && /flex|grid/.test(disp)) || (w === 'in' && /flex|grid/.test(pd)) || (w === 'in-flex' && /flex/.test(pd)) || (w === 'in-grid' && /grid/.test(pd)) || (w === 'pos' && cs.position !== 'static') || (w === 'img' && /^(img|video|picture|canvas)$/.test(el.localName));
  const groups = [];
  for (const [name, fs] of Object.entries(FIELDS)) {
    const out = [];
    for (const [p, kind, when] of fs) {
      if (!show(when)) continue;
      const w = winner(list, p, W), v = w ? await authored(w, p) : null;
      out.push(field(p.replace(/-/g, ' '), v ?? '', cs.getPropertyValue(p), (x) => write(p, { [p]: x }), { p, kind, row: w }));
    }
    groups.push(sec(name, ...out));
  }
  const an = h('input', { list: 'dl-props', placeholder: 'property', 'aria-label': 'Property', spellcheck: false }), av = h('input', { placeholder: 'value', 'aria-label': 'Value', spellcheck: false });
  const anyGo = guard(async () => { const p = an.value.trim(), v = av.value.trim(); if (!p) return; if (v && !p.startsWith('--') && !CSS.supports(p, v)) throw new Error(`the browser does not know ${p}: ${v}`); await write(p, { [p]: v || null }); });
  av.addEventListener('keydown', (e) => { if (e.key === 'Enter') anyGo(); });
  const any = sec('Any property', h('div', { class: 'btns' }, an, av, h('button', { type: 'button', onclick: anyGo }, 'Write')), h('p', { class: 'hint' }, 'An empty value removes the property.'));
  const cards = [];
  for (const r of list.slice().reverse()) {
    const on = live(r, W), src = r.file && (await source(r.file)), x = src && src.rules[r.i], body = x ? src.text.slice(x.open + 1, x.close) : r.rule.style.cssText;
    const ta = h('textarea', { value: r.file === 'assets/tokens.css' ? 'the tokens: see the Tokens panel' : body.trim().replace(/;(?=[^\n])(?![^(]*\))/g, ';\n'), rows: Math.min(12, decls(body).length + 1), disabled: !r.file || r.file === 'assets/tokens.css', 'aria-label': `Declarations of ${r.selector}` }), was = ta.value;
    ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's')) { e.preventDefault(); ta.blur(); } });
    ta.addEventListener('change', guard(async () => { if (ta.value === was) return; const lines = /\n/.test(body.trim()); const o = await post('css', { file: r.file, target: { index: r.i, selector: x.selector }, body: lines ? '\n  ' + ta.value.trim().replace(/\n(?!\s)/g, '\n  ') + '\n' : ta.value.trim().replace(/;?\s*\n\s*/g, ';').replace(/;+/g, ';') }); await refresh(o.files, o.built); say(`Written in ${r.file} · ${r.selector}`); }));
    const ln = x && src.text.slice(0, x.open).split('\n').length;
    cards.push(h('div', { class: 'rule' + (on ? '' : ' idle') }, r.media.length ? h('span', { class: 'media' }, r.media.join(' › ') + (on ? '' : ' (not at this width)')) : null, h('div', {}, h('code', {}, r.selector), r.file ? h('button', { type: 'button', class: 'at', onclick: () => openFile(r.file, ln) }, `${r.file.split('/').pop()}:${ln}`) : h('small', {}, 'in the page')), ta));
  }
  const rulesSec = h('details', { class: 'sec', open: S.open.has('rules'), ontoggle: (e) => { S.open[e.target.open ? 'add' : 'delete']('rules'); } }, h('summary', {}, `Every rule on it (${cards.length}), strongest first`), cards);
  const words = await wordsOf(el, b), markup = markupOf(el, b);
  if (me !== run) return;
  box.replaceChildren(crumbs, scope, words, spacing, ...groups, any, rulesSec, markup); box.scrollTop = keep; box.dataset.for = label(el);
}
const sec = (t, ...k) => h('section', { class: 'sec', 'aria-label': t }, h('h2', {}, t), ...k);
function field(name, value, ph, on, { p, kind, row, note } = {}) {
  const opts = Array.isArray(kind) ? kind : null, i = opts ? h('select', {}, h('option', { value: '' }, `${ph}${value ? '' : ' (not set)'}`), [...new Set([value, ...opts].filter(Boolean))].map((o) => h('option', { value: o, selected: o === value }, o))) : h('input', { value, placeholder: ph, list: kind ? 'dl-' + kind : null, spellcheck: false });
  i.setAttribute('aria-label', p || name); i.dataset.was = value; if (p) i.dataset.p = p; if (value) i.classList.add('set');
  if (opts) i.addEventListener('change', guard(() => on(i.value || null))); else commitOn(i, on);
  const c = kind === 'colour' && h('input', { type: 'color', value: toHex(ph), 'aria-label': `${p} colour` }); if (c) c.addEventListener('change', guard(() => on(c.value)));
  return h('label', { class: 'fld' }, h('span', { title: p || name }, name), h('div', {}, c, i), (note || row) && h('small', {}, note || `${row.selector} · ${row.file ? row.file.split('/').pop() : 'in the page'}${row.media.length ? ' · ' + row.media.at(-1).replace(/^@media\s*/, '') : ''}`));
}

/* ---------------- words and markup ---------------- */
const wordEl = (el) => el.closest('[data-i18n]') || ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.dataset.dc ? el : null);
async function wordsOf(el, b) {
  const t = wordEl(el), out = [];
  const one = async (key, dc, shown, name) => {
    try {
      const w = await get('text', { page: S.page, ...(key ? { key } : {}), dc, shown }), ta = h('textarea', { value: w.value, rows: Math.min(8, Math.ceil(w.value.length / 42) + 1), 'aria-label': name, spellcheck: true, dir: 'auto' });
      ta.dataset.words = key || dc; ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key === 's')) { e.preventDefault(); ta.blur(); } });
      ta.addEventListener('change', guard(async () => { const o = await post('text', { page: S.page, ...(key ? { key } : {}), dc, shown, value: ta.value }); await refresh(o.files, o.built); say(`Written in ${w.file}`); }));
      out.push(h('p', { class: 'hint' }, name === 'Words' ? '' : name + ': ', `${w.file}${w.key ? ' · ' + w.key : w.line ? ':' + w.line : ''}`), ta);
    } catch (e) { out.push(h('p', { class: 'hint' }, e.message)); }
  };
  if (t) await one(t.getAttribute('data-i18n'), dcOf(t), t.innerHTML, 'Words');
  for (const a of el.attributes) { const m = /^data-i18n-([\w-]+)$/.exec(a.name); if (m) { const n = { aria: 'aria-label', ph: 'placeholder' }[m[1]] || m[1]; await one(a.value, dcOf(el), el.getAttribute(n) || '', n); } }
  return out.length ? sec('Words', ...out) : '';
}
/* typing over the words on the page itself, when they are plain words */
function typeOn(b) {
  if (!S.sel) return; const t = wordEl(S.sel.el); if (!t) return say('No words of its own here; its parts can be selected one by one.');
  if (t.children.length) { $('#inspector textarea[data-words]')?.focus(); return say('These words carry markup: edit them in the inspector, under Words.'); }
  const was = t.textContent; b.glass.classList.add('off'); t.contentEditable = 'plaintext-only'; t.focus(); b.frame.contentWindow.getSelection().selectAllChildren(t); say('Enter keeps the words, Escape puts them back.');
  let done = false;
  const end = guard(async (keepIt) => {
    if (done) return; done = true; const v = t.textContent; t.removeAttribute('contenteditable'); b.glass.classList.toggle('off', S.mode === 'browse');
    if (!keepIt || v === was) { t.textContent = was; return say(''); }
    const o = await post('text', { page: S.page, ...(t.dataset.i18n ? { key: t.dataset.i18n } : {}), dc: dcOf(t), shown: was, value: v.replace(/&/g, '&amp;').replace(/</g, '&lt;') }); await refresh(o.files, o.built); say(`Written in ${o.files.join(', ')}`);
  });
  t.addEventListener('blur', () => end(true), { once: true });
  t.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); end(true); } if (e.key === 'Escape') end(false); });
}
async function op(o, el = S.sel.el) {
  const dc = el.dataset.dc; if (!dc) throw new Error('a script draws this element on the page; its styles can be edited here, its markup in Code');
  const r = await post('html', { page: S.page, dc: +dc, ...o }); await refresh(r.files, r.built); say(`Written in ${r.files.join(', ')}`);
}
const shift = guard(async (n) => {
  const el = S.sel?.el; if (!el) return; let s = el; do s = n < 0 ? s.previousElementSibling : s.nextElementSibling; while (s && !s.dataset.dc);
  if (!s) return say(n < 0 ? 'Already first in its parent.' : 'Already last in its parent.');
  await op({ op: 'move', ref: +s.dataset.dc, where: n < 0 ? 'before' : 'after' });
});
function markupOf(el) {
  const box = h('div'), btn = (t, f) => h('button', { type: 'button', onclick: guard(f) }, t);
  let sure = false;
  const del = btn('Delete', async () => { if (!sure) { sure = true; del.textContent = 'Delete, really'; return; } await op({ op: 'delete' }); deselect(); });
  return sec('Arrange and markup', h('div', { class: 'btns' }, btn('Move earlier', () => shift(-1)), btn('Move later', () => shift(1)), btn('Duplicate', () => op({ op: 'duplicate' })), btn('Hide', () => write('display', { display: 'none' })), del,
    btn('Edit HTML', async () => {
      if (!el.dataset.dc) throw new Error('a script draws this element on the page; its markup is in Code'); const w = await get('html', { page: S.page, dc: el.dataset.dc }), ta = h('textarea', { value: w.html, rows: 14, wrap: 'off', 'aria-label': 'HTML' });
      box.replaceChildren(h('p', { class: 'hint' }, `${w.file}:${w.line}`), ta, h('div', { class: 'btns' }, btn('Save HTML', () => op({ op: 'set', html: ta.value }, el)), btn('Open the file here', () => openFile(w.file, w.line)))); ta.focus();
    })), box);
}

/* ---------------- layers ---------------- */
function layers() {
  const b = S.sel?.b || S.boards[0], d = b?.frame.contentDocument; if (!d?.body) return;
  const tree = $('#tree'), q = $('#layerFind').value.trim().toLowerCase(), kids = (e) => [...e.children].filter((x) => x.dataset?.dc && !/^(script|style|template)$/.test(x.localName));
  const words = (e) => (kids(e).length > 3 ? '' : e.textContent.trim().replace(/\s+/g, ' ').slice(0, 28));
  for (let e = S.sel?.el.parentElement; e; e = e.parentElement) if (e.dataset?.dc) S.open.add(e.dataset.dc);
  const row = (e) => {
    const nm = h('button', { type: 'button', class: 'nm', title: label(e), onclick: () => { select(e, b); e.scrollIntoView({ block: 'center', behavior: 'instant' }); paint(); } }, label(e), ' ', h('i', {}, words(e)));
    const has = kids(e).length, open = S.open.has(e.dataset.dc);
    const r = h('div', { class: 'row' + (S.sel?.el === e ? ' on' : ''), draggable: true }, h('button', { type: 'button', class: 'tw', disabled: !has, 'aria-label': open ? 'Close' : 'Open', onclick: () => { S.open[open ? 'delete' : 'add'](e.dataset.dc); layers(); } }, has ? (open ? '▾' : '▸') : ''), nm);
    const zone = (ev) => { const y = (ev.clientY - r.getBoundingClientRect().top) / r.offsetHeight; return y < 0.3 ? 'before' : y > 0.7 ? 'after' : 'inside'; };
    const clear = () => r.classList.remove('over-before', 'over-after', 'over-inside');
    r.addEventListener('dragstart', (ev) => { S.drag = e; ev.dataTransfer.setData('text/plain', label(e)); ev.dataTransfer.effectAllowed = 'move'; });
    r.addEventListener('dragover', (ev) => { if (!S.drag || S.drag.contains(e)) return; ev.preventDefault(); clear(); r.classList.add('over-' + zone(ev)); });
    r.addEventListener('dragleave', clear);
    r.addEventListener('drop', guard(async (ev) => { ev.preventDefault(); const where = zone(ev), el = S.drag; clear(); S.drag = null; if (!el || el.contains(e)) return; S.sel = { el, b }; await op({ op: 'move', ref: +e.dataset.dc, where }, el); }));
    return r;
  };
  if (q) { tree.replaceChildren(...$$('[data-dc]', d.body).filter((e) => (label(e) + ' ' + [...e.classList].join(' ') + ' ' + (e.children.length ? '' : e.textContent)).toLowerCase().includes(q)).slice(0, 150).map((e) => h('li', {}, row(e)))); return; }
  const make = (e) => h('li', {}, row(e), S.open.has(e.dataset.dc) && kids(e).length ? h('ul', {}, kids(e).map(make)) : null);
  tree.replaceChildren(...(d.body.dataset.dc ? kids(d.body) : [...d.body.children]).map(make));
  $('.row.on', tree)?.scrollIntoView({ block: 'nearest' });
}

/* ---------------- tokens and page variables ---------------- */
const setAll = (n, v) => S.boards.forEach((b) => { const s = b.frame.contentDocument?.documentElement.style; if (s) v == null ? s.removeProperty(n) : s.setProperty(n, v); });
function tokenRow(name, value, on) {
  const i = h('input', { value, 'aria-label': name, spellcheck: false }); i.dataset.was = value; i.dataset.token = name;
  i.addEventListener('input', () => setAll(name, i.value)); commitOn(i, async (v) => { setAll(name, null); if (!v) { i.value = value; return; } await on(v); });
  const c = HEXISH.test(value) && h('input', { type: 'color', value: toHex(value), 'aria-label': `${name} colour` });
  if (c) { c.addEventListener('input', () => { i.value = c.value; setAll(name, c.value); }); c.addEventListener('change', guard(async () => { setAll(name, null); await on(c.value); })); }
  const px = /^[\d.]+px$/.test(value) && h('span', { class: 'bar' }); if (px) px.style.width = value;
  return h('label', { class: 'tok' }, c || px || h('span'), h('code', { title: name }, name.replace(/^--(nl-)?/, '')), i);
}
function tokenPane() {
  const by = Map.groupBy(S.info.tokens, (t) => t.group), box = $('#tokens'), was = new Set($$('details[open]', box).map((d) => d.dataset.g));
  box.replaceChildren(...[...by].map(([g, l]) => { const d = h('details', { open: was.size ? was.has(g) : g === 'Space' }, h('summary', {}, `${g} (${l.length})`), l.map((t) => tokenRow(t.name, t.value, async (v) => { const o = await post('token', { name: t.name, value: v }); await refresh(o.files, o.built); say(`${t.name}: ${v}, in ${o.files.length} files`); }))); d.dataset.g = g; return d; }));
  const b = S.boards[0], roles = $('#roles'), files = new Map(), open = new Set($$('details[open]', roles).map((d) => d.dataset.g)); if (!b) return;
  (async () => {
    for (const r of b.rows) if (r.file && !hidden(r) && r.file !== 'assets/tokens.css' && /^(:root|html)(:lang\(\w+\)|\[[^\]]+\])*$/.test(r.selector)) for (const d of await written(r)) if (d.prop.startsWith('--')) { if (!files.has(r.file)) files.set(r.file, []); files.get(r.file).push({ r, d }); }
    roles.replaceChildren(...[...files].map(([f, l]) => { const box2 = h('details', { open: open.has(f) }, h('summary', {}, `${f} (${l.length})`), l.map(({ r, d }) => { const row = tokenRow(d.prop, d.value, async (v) => { const s = await source(r.file); const o = await post('css', { file: r.file, target: { index: r.i, selector: s.rules[r.i].selector }, props: { [d.prop]: v } }); await refresh(o.files, o.built); say(`${d.prop}: ${v}, in ${r.file}`); }); row.title = r.selector + (r.media.length ? ' ' + r.media.join(' ') : ''); return row; })); box2.dataset.g = f; return box2; }));
  })();
}

/* ---------------- scale: the values typed by hand ---------------- */
async function scalePane() {
  const g = S.group; $$('#groups button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.group === g));
  const inv = await get('inventory', { group: g }), total = inv.values.reduce((a, v) => a + v.count, 0), match = inv.values.filter((v) => v.token);
  $('#scaleSum').textContent = `${inv.linked} uses follow a token; ${total} are typed by hand, in ${inv.values.length} different values.`;
  $('#linkAll').hidden = !match.length || g === 'type';
  $('#scale').replaceChildren(...inv.values.slice(0, 120).map((v) => {
    const i = h('input', { value: v.token ? `var(${v.token})` : '', placeholder: 'new value', 'aria-label': `Replace ${v.value} with`, list: 'dl-' + g, spellcheck: false });
    const sw = g === 'colour' && h('i', { class: 'sw' }); if (sw) sw.style.background = v.value;
    return h('div', { class: 'val' }, h('code', { title: Object.entries(v.files).map(([f, n]) => `${f}: ${n}`).join('\n') }, sw, v.value), h('span', { class: 'n' }, `${v.count}× in ${Object.keys(v.files).length} files`),
      h('form', { onsubmit: guard(async (e) => { e.preventDefault(); if (!i.value.trim()) return; const o = await post('swap', { group: g, from: v.value, to: i.value.trim() }); await refresh(o.files, o.built); say(`${v.value} → ${i.value.trim()} in ${o.count} places${o.skipped.length ? `; left alone in ${o.skipped.length} sheets that do not load the tokens` : ''}. Undo takes it back.`); await scalePane(); }) }, i, h('button', {}, 'Replace everywhere')));
  }));
}

/* ---------------- code ---------------- */
async function openFile(f, line) {
  tab('code'); $('#file').value = f; const x = S.info.files.find((i) => i.f === f), ta = $('#code'); if (!x) return say(`No file ${f}`, 'bad');
  const t = await (await fetch('/' + f, { cache: 'no-store' })).text(); S.file = { f, base: mark(t) }; ta.value = t; ta.disabled = false; ta.readOnly = !!x.from; $('#saveFile').disabled = !!x.from;
  $('#fileNote').replaceChildren(x.from ? `Written by a build. Its source: ` : `${t.split('\n').length} lines`, x.from && S.info.files.some((i) => i.f === x.from) ? h('button', { type: 'button', onclick: () => openFile(x.from) }, x.from) : x.from || '');
  if (line) { const at = t.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0), e = t.indexOf('\n', at); ta.focus({ preventScroll: true }); ta.setSelectionRange(at, e < 0 ? t.length : Math.min(e, at + 200)); ta.scrollTop = Math.max(0, (line - 6) * parseFloat(getComputedStyle(ta).lineHeight)); }
}
const saveFile = guard(async () => { if (!S.file || $('#saveFile').disabled) return; const t = $('#code').value, o = await post('file', { file: S.file.f, text: t, base: S.file.base }); S.file.base = mark(t); await refresh(o.files, o.built); say(o.unchanged ? 'No change.' : `Saved ${S.file.f}`); });

/* ---------------- edits, finish ---------------- */
async function logPane() { $('#past').replaceChildren(...S.info.past.slice().reverse().map((p) => h('li', {}, p.label, h('small', {}, p.files.join(', '))))); if (!S.info.past.length) $('#past').replaceChildren(h('li', {}, 'Nothing yet.')); $('#diff').textContent = (await get('changes')).text; }
const travel = (w) => guard(async () => { const o = await post(w); await refresh(o.files, o.files.some((f) => /assets\/(tokens|kit)\.css/.test(f)) ? ['build-tokens.mjs'] : []); say(`${w === 'undo' ? 'Undone' : 'Redone'}: ${o.label}`); if (S.tab === 'scale') scalePane(); });
const undo = travel('undo'), redo = travel('redo');

/* ---------------- the frame around it ---------------- */
function tab(t) { S.tab = t; $$('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === t)); $$('.pane').forEach((p) => { p.hidden = p.dataset.pane !== t; }); ({ layers, tokens: tokenPane, scale: guard(scalePane), log: guard(logPane) })[t]?.(); }
const bare = (p) => p.replace(/^(en|ar)\//, ''), langOf = (p) => /^(en|ar)\//.exec(p)?.[1] || 'fr', inLang = (p, l) => (l === 'fr' ? bare(p) : `${l}/${bare(p)}`);
function open(p) {
  S.page = p; S.sel = null; $('#page').value = p; history.replaceState(null, '', '#' + p);
  $$('#langs button').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.lang === langOf(p)); b.disabled = !S.info.pages.includes(inLang(p, b.dataset.lang)); });
  // the page's own switches must not send the frame to another language, or play the intro film over it
  try { localStorage.setItem('numidea-lang', langOf(p)); for (const k of ['intro-home', 'intro-lanterne', 'sting']) { sessionStorage.setItem('numidea-' + k, '1'); if (k !== 'sting') localStorage.setItem('numidea-' + k, '1'); } } catch { /* private window */ }
  inspect(); boards();
}
function mode(m) { S.mode = m; $$('#modes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m)); S.boards.forEach((b) => b.glass.classList.toggle('off', m === 'browse')); paint(); }
function screens() { $$('#screens button').forEach((b) => b.setAttribute('aria-pressed', S.screens.has(b.dataset.screen))); }
function fillLists() {
  const l = (id, re) => $(id).replaceChildren(...S.info.tokens.filter((t) => re.test(t.name)).map((t) => h('option', { value: `var(${t.name})` }, t.value)));
  l('#dl-space', /^--s-/); l('#dl-type', /^--fs-/); l('#dl-colour', /^--nl-/); l('#dl-corners', /^--rad-/); l('#dl-depth', /^--lift/);
}
$('#page').addEventListener('change', (e) => { const p = e.target.value.trim().replace(/^\//, '').replace(/(^|\/)$/, '$1index.html'); S.info.pages.includes(p) ? open(p) : say(`No page ${p}`, 'bad'); });
$('#page').addEventListener('focus', (e) => e.target.select());
$('#langs').addEventListener('click', (e) => { const l = e.target.dataset.lang; if (l) open(inLang(S.page, l)); });
$('#screens').addEventListener('click', (e) => { const s = e.target.dataset.screen; if (!s) return; S.screens.has(s) && S.screens.size > 1 ? S.screens.delete(s) : S.screens.add(s); screens(); S.sel = null; inspect(); boards(); fit(); });
$('#modes').addEventListener('click', (e) => e.target.dataset.mode && mode(e.target.dataset.mode));
$('#tabs').addEventListener('click', (e) => e.target.dataset.tab && tab(e.target.dataset.tab));
$('#groups').addEventListener('click', guard(async (e) => { if (e.target.dataset.group) { S.group = e.target.dataset.group; await scalePane(); } }));
$('#linkAll').addEventListener('click', guard(async () => { const o = await post('link', { group: S.group }); await refresh(o.files, o.built); await scalePane(); say(`${o.count} values now follow their token. The pages look the same; Undo takes it back.`); }));
$('#layerFind').addEventListener('input', layers);
$('#file').addEventListener('change', guard((e) => openFile(e.target.value.trim()))); $('#saveFile').addEventListener('click', saveFile);
$('#code').addEventListener('keydown', (e) => { if (e.key === 'Tab' && !e.shiftKey && !e.target.readOnly) { e.preventDefault(); e.target.setRangeText('  ', e.target.selectionStart, e.target.selectionEnd, 'end'); } });
$('#undo').addEventListener('click', undo); $('#redo').addEventListener('click', redo); $('#refreshDiff').addEventListener('click', guard(logPane));
$('#finish').addEventListener('click', guard(async () => { tab('log'); $('#finishLog').textContent = ''; $('#finish').disabled = true; say('Rebuilding every page and running the checks. A few minutes.', 'busy'); try { const o = await post('finish', {}, true); await state(); await logPane(); say(o.browser ? 'Rebuilt and checked: ready to commit.' : 'Rebuilt and checked, except the home’s first-screen sheet (see the log).'); } finally { $('#finish').disabled = false; } }));
$('#zoomIn').addEventListener('click', () => { const r = stage.getBoundingClientRect(); zoomAt(S.z * 1.25, r.width / 2, r.height / 2); paint(); }); $('#zoomOut').addEventListener('click', () => { const r = stage.getBoundingClientRect(); zoomAt(S.z / 1.25, r.width / 2, r.height / 2); paint(); }); $('#zoomFit').addEventListener('click', () => { fit(); paint(); });
stage.addEventListener('wheel', (e) => {
  e.preventDefault(); const r = stage.getBoundingClientRect(), b = S.boards.find((x) => x.glass.contains(e.target));
  if (e.ctrlKey || e.metaKey) { zoomAt(S.z * Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top); paint(); }
  else if (b && !S.space) b.frame.contentWindow.scrollBy({ top: e.deltaY / S.z, left: e.deltaX / S.z, behavior: 'instant' });
  else { S.x -= e.deltaX; S.y -= e.deltaY; view(); }
}, { passive: false });
stage.addEventListener('pointerdown', (e) => {
  if (!(S.space || e.button === 1 || e.target === stage || e.target === world)) return; e.preventDefault(); stage.classList.add('pan'); let x = e.clientX, y = e.clientY;
  const mv = (m) => { S.x += m.clientX - x; S.y += m.clientY - y; x = m.clientX; y = m.clientY; view(); }, up = () => { stage.classList.remove('pan'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up);
});
addEventListener('keyup', (e) => { if (e.key === ' ') S.space = false; });
addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if (mod && e.key === 's') { e.preventDefault(); if (S.tab === 'code') saveFile(); else e.target.blur?.(); return; }
  if (typing) return;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod) return;
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { S.space = true; e.preventDefault(); }
  else if (e.key === 'v') mode('select'); else if (e.key === 'b') mode('browse');
  else if (S.sel && e.key === 'Escape') { const p = S.sel.el.parentElement; p && p !== S.sel.b.frame.contentDocument.body ? select(p, S.sel.b) : deselect(); }
  else if (S.sel && e.altKey && /^Arrow(Up|Left)$/.test(e.key)) { e.preventDefault(); shift(-1); } else if (S.sel && e.altKey && /^Arrow(Down|Right)$/.test(e.key)) { e.preventDefault(); shift(1); }
});
addEventListener('resize', () => paint());

const events = new EventSource('/__console/events');
events.addEventListener('files', guard(async (e) => {
  const { files } = JSON.parse(e.data); if (jobs) return;   // this console's own builds
  const used = files.filter((f) => S.src.has(f) || f === S.page || /\.(js|json)$/.test(f)); files.forEach((f) => S.src.delete(f)); await state();
  if (used.length) { await refresh(used, used.some((f) => /assets\/(tokens|kit)\.css/.test(f)) ? ['build-tokens.mjs'] : [], true); say(`${files.length === 1 ? files[0] : files.length + ' files'} changed in the code; the canvas took it.`); }
  if (S.file && files.includes(S.file.f)) $('#fileNote').textContent = 'Changed on disk since you opened it: open it again before editing.';
}));
events.addEventListener('log', (e) => { const l = $('#finishLog'); l.append(JSON.parse(e.data).line + '\n'); l.scrollIntoView({ block: 'end' }); });
events.onerror = () => say('The console’s server stopped. Start it again: npm run console', 'bad');
events.onopen = () => { if ($('#status').textContent.startsWith('The console’s server')) say(''); };

guard(async () => {
  await state();
  $('#pages').replaceChildren(...S.info.pages.map((p) => h('option', { value: p }))); $('#files').replaceChildren(...S.info.files.map((x) => h('option', { value: x.f }, x.from ? 'built' : '')));
  $('#dl-props').replaceChildren(...[...new Set([...getComputedStyle(document.body)])].concat(['padding', 'margin', 'gap', 'inset', 'border', 'background', 'font', 'flex', 'grid-area', 'transition', 'animation']).sort().map((p) => h('option', { value: p })));
  tab('layers'); mode('select'); screens(); fit(); view();
  const p = decodeURIComponent(location.hash.slice(1)); open(S.info.pages.includes(p) ? p : 'index.html');
})();

/* for scripts/design-console-test.mjs: which rules found no source line, and a selection by selector */
window.__console = {
  paired: () => ({ paired: S.boards[0].rows.filter((r) => r.file).length, lost: S.boards[0].rows.filter((r) => !r.file && r.sheet).map((r) => `${r.sheet} ${r.selector}`).slice(0, 5) }),
  select: async (q) => { const b = S.boards[0], el = b.frame.contentDocument.querySelector(q); el.scrollIntoView({ block: 'start', behavior: 'instant' }); await select(el, b); },
};
