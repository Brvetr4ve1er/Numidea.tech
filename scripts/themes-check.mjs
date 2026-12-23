#!/usr/bin/env node
/**
 * Theme contract — runs with `npm run check`.
 *
 * assets/themes.css holds one block per theme and nothing else. A theme is
 * valid only if it:
 *   1. is a single `:root[data-theme="<name>"]{...}` block of custom properties
 *   2. sets exactly the tokens in CONTRACT (no missing, no extras)
 *   3. keeps every text/surface pair in PAIRS at WCAG AA (4.5:1) or better
 * and styles.css must not contain any `[data-theme` selector or theme
 * colour literal: components read tokens, so no theme can be special-cased
 * (that is how the old themes broke whenever the layout changed).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let fail = 0;
const bad = (m) => { console.error('✗ ' + m); fail = 1; };
const ok = (m) => console.log('✓ ' + m);

import { THEMES } from './site.mjs';
export { THEMES };
export const CONTRACT = [
  // colour
  'void', 'navy', 'plum', 'ice', 'body-strong', 'muted', 'faint',
  'crimson', 'crimson-hi', 'on-crimson', 'crimson-text', 'teal', 'teal-text', 'on-teal',
  'hairline', 'hairline-2',
  // depth and effects
  'band', 'shade', 'shade-k', 'grad-noir',
  'glow-teal', 'glow-crimson', 'btn-glow',
  // atmosphere
  'atmos', 'grid-color', 'grid-opacity', 'grid-size',
  // 2026-11-27: the engraving's three layers (vista-far/-mid/-near) left with
  // the engraving; the contract grew for the hard-edge language (the Studio's
  // sibling): a panel's edge, its hard drop, the line-work, the dark console
  'edge', 'edge-lit', 'edge-shade', 'drop', 'trace', 'console',
  // surfaces
  'nav-glass', 'glass', 'field-bg', 'field-border',
  // type (the wordmark is drawn, scripts/lib/wordmark.mjs: no logo face)
  'font-head', 'font-head-em', 'head-weight', 'head-tracking',
  'h1-fs', 'h1-fs-wide', 'h1-lh',
  // shape
  'r-sm', 'r-md', 'kicker-node',
];
// [foreground, background, minimum ratio]
const PAIRS = [
  ['ice', 'void', 7], ['ice', 'navy', 7], ['body-strong', 'void', 4.5], ['body-strong', 'navy', 4.5],
  ['muted', 'void', 4.5], ['muted', 'navy', 4.5], ['muted', 'plum', 4.5], ['faint', 'void', 4.5], ['faint', 'navy', 4.5],
  ['crimson-text', 'void', 4.5], ['crimson-text', 'navy', 4.5], ['teal-text', 'void', 4.5], ['teal-text', 'navy', 4.5],
  ['on-crimson', 'crimson', 4.5], ['on-teal', 'teal', 4.5],
];

const css = read('assets/themes.css').replace(/\/\*[\s\S]*?\*\//g, '');
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const seen = new Set();
const hex = (v) => { const m = /^#([0-9a-f]{6})$/i.exec(v); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const { sel, body } of blocks) {
  /* the strong-contrast switch (2026-12-04, navbar round two): one block that only points contract tokens at other
     tokens (var(--x), no colour of its own), so every theme keeps its own pairs, each pushed to its strongest */
  if (sel === ':root[data-contrast]') {
    for (const d of body.split(';')) { const i = d.indexOf(':'); if (i < 0 || !d.trim()) continue;
      const k = d.slice(0, i).trim(), v = d.slice(i + 1).trim();
      if (!k.startsWith('--') || !/^var\(--[a-z0-9-]+\)$/.test(v)) bad(`themes.css :root[data-contrast]: "${k}: ${v}" must point a token at another token (var(--x))`); }
    continue;
  }
  const m = /^:root\[data-theme="([a-z]+)"\]$/.exec(sel);
  if (!m) { bad(`themes.css: "${sel}" is not a theme block — only :root[data-theme="name"] is allowed`); continue; }
  const name = m[1];
  if (!THEMES.includes(name)) { bad(`themes.css: unknown theme "${name}" (add it to THEMES)`); continue; }
  seen.add(name);
  const decl = {};
  for (const d of body.split(/;(?![^(]*\))/)) {
    const i = d.indexOf(':'); if (i < 0) continue;
    const k = d.slice(0, i).trim(), v = d.slice(i + 1).trim().replace(/\s+/g, ' ');
    if (!k) continue;
    if (!k.startsWith('--')) { bad(`${name}: "${k}" is a property, not a token — themes set tokens only`); continue; }
    decl[k.slice(2)] = v;
  }
  const missing = CONTRACT.filter((t) => !(t in decl));
  const extra = Object.keys(decl).filter((t) => !CONTRACT.includes(t));
  missing.length && bad(`${name}: missing tokens ${missing.map((t) => '--' + t).join(', ')}`);
  extra.length && bad(`${name}: tokens outside the contract ${extra.map((t) => '--' + t).join(', ')}`);
  const low = [];
  for (const [fg, bg, min] of PAIRS) {
    const a = hex(decl[fg]), b = hex(decl[bg]);
    if (!a || !b) { low.push(`--${fg}/--${bg} must be #rrggbb`); continue; }
    const r = ratio(a, b);
    if (r < min) low.push(`--${fg} on --${bg} ${r.toFixed(2)}:1 (need ${min})`);
  }
  low.length ? bad(`${name}: ${low.join('; ')}`) : (!missing.length && !extra.length && ok(`${name}: ${CONTRACT.length} tokens, ${PAIRS.length} contrast pairs`));
}
const absent = THEMES.filter((t) => !seen.has(t));
absent.length && bad('themes with no block in themes.css: ' + absent.join(', '));

/* every contract token is read somewhere (styles.css, the price guide's and
   the scene's own sheets, 404's and legal's inline rules): a token nothing
   uses is dead weight every theme has to keep setting (and keep
   contrast-safe) for nothing */
{
  const consumers = read('assets/styles.css') + ['tarifs/style.css', 'scene/style.css', '404.html', 'legal/index.html'].filter((f) => existsSync(join(ROOT, f))).map(read).join('');
  const unread = CONTRACT.filter((t) => !new RegExp('var\\(--' + t + '[,)]').test(consumers));
  unread.length ? bad('contract tokens nothing reads (drop them from the contract): ' + unread.map((t) => '--' + t).join(', ')) : ok(`every contract token is read (${CONTRACT.length})`);
}

/* styles.css may not re-declare a contract token: that is how variant B
   silently overrode every theme's radii. The one exception is the print
   palette, which must use !important to beat the (0,2,0) theme blocks. */
{
  const raw = read('assets/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const prints = [];
  let rest = '', i = 0;
  for (const m of raw.matchAll(/@media\s+print\s*\{/g)) {
    if (m.index < i) continue;
    let depth = 0, j = m.index + m[0].length - 1;
    for (; j < raw.length; j++) { if (raw[j] === '{') depth++; else if (raw[j] === '}' && --depth === 0) break; }
    rest += raw.slice(i, m.index); prints.push(raw.slice(m.index, j + 1)); i = j + 1;
  }
  rest += raw.slice(i);
  const tokenRe = new RegExp('(?:^|[;{\\s])--(' + CONTRACT.join('|') + ')\\s*:([^;}]*)', 'g');
  const outside = [...rest.matchAll(tokenRe)].map((m) => '--' + m[1]);
  const weakPrint = prints.flatMap((b) => [...b.matchAll(tokenRe)].filter((m) => !/!important/.test(m[2])).map((m) => '--' + m[1]));
  const variants = (raw.match(/\[data-variant/g) || []).length;
  outside.length ? bad('styles.css re-declares contract tokens (set them in themes.css): ' + [...new Set(outside)].join(', ')) : ok('styles.css declares no contract token');
  weakPrint.length ? bad('print palette tokens without !important lose to the theme blocks: ' + [...new Set(weakPrint)].join(', ')) : ok('print palette overrides the themes');
  variants ? bad(`styles.css has ${variants} [data-variant] selector(s): there is one site, not variants`) : ok('no variant selectors');
}

/* Every list of theme names agrees with site.mjs THEMES, and the heading
   face each theme paints first is the one preloaded for it: index.html HEAD
   and 404.html HEAD (the numeral's face there; the wordmark is drawn, so no
   page preloads a logo face any more). A face that is not preloaded swaps in
   after first paint and shifts the page; a name missing from a resolver is
   treated as unknown and silently falls back to Arcanum. There are two
   themes (owner decision, 2026-11-08), so the picker is one toggle button,
   in the header and again in the phone menu (plan C.8): each .theme-switch
   holds exactly that button, no menu. */
const idx = read('index.html');
const mapOf = (src, name) => Object.fromEntries([...(new RegExp('var ' + name + ' = \\{([^}]*)\\}').exec(src) || [, ''])[1].matchAll(/(\w+):\s*'([\w./-]+)'/g)].map((m) => [m[1], m[2].split('/').pop()]));
const headMaps = { 'index.html': mapOf(idx, 'HEAD'), '404.html': mapOf(read('404.html'), 'HEAD') };
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const lists = {
  'index.html HEAD': Object.keys(headMaps['index.html']),
  '404.html HEAD': Object.keys(headMaps['404.html']),
  'index.html VOID': Object.keys(mapOfHex(idx, 'VOID')),
  '404.html VOID': Object.keys(mapOfHex(read('404.html'), 'VOID')),
  'app.js THEMES': ((/var THEMES = \[([^\]]*)\]/.exec(read('assets/app.js')) || [, ''])[1].match(/'([a-z]+)'/g) || []).map((s) => s.slice(1, -1)),
};
function mapOfHex(src, name) { return Object.fromEntries([...(new RegExp('var ' + name + ' = \\{([^}]*)\\}').exec(src) || [, ''])[1].matchAll(/(\w+):\s*'(#[0-9A-Fa-f]{6})'/g)].map((m) => [m[1], m[2]])); }
const listDrift = Object.entries(lists).filter(([, l]) => !sameSet(l, THEMES)).map(([k, l]) => `${k} [${l.join(', ')}]`);
listDrift.length ? bad('theme lists out of step with site.mjs THEMES: ' + listDrift.join('; ')) : ok(`every theme list matches site.mjs THEMES (${THEMES.join(', ')})`);
// each page's VOID is the --void its theme block sets (the browser's bar)
{
  const voids = Object.fromEntries(blocks.map(({ sel, body }) => [(/data-theme="([a-z]+)"/.exec(sel) || [])[1], ((/--void:\s*(#[0-9A-Fa-f]{6})/.exec(body) || [])[1] || '').toLowerCase()]));
  const drift = [];
  for (const [page, src] of [['index.html', idx], ['404.html', read('404.html')]])
    for (const [t, c] of Object.entries(mapOfHex(src, 'VOID'))) if (voids[t] !== c.toLowerCase()) drift.push(`${page} VOID ${t} ${c} (themes.css ${voids[t]})`);
  drift.length ? bad('page colour out of step with themes.css: ' + drift.join('; ')) : ok('index.html and 404.html VOID match themes.css --void');
}
{
  const sw = [...idx.matchAll(/<div class="theme-switch[^"]*"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1]);
  const wrong = [];
  if (sw.length !== 2) wrong.push(`${sw.length} toggles (want 2: the header's and the phone menu's)`);
  sw.forEach((h, i) => {
    const btns = h.match(/<button\b[^>]*>/g) || [];
    if (btns.length !== 1 || !/class="theme-btn"/.test(btns[0]) || !/type="button"/.test(btns[0])) wrong.push(`toggle ${i + 1}: not exactly one <button type="button" class="theme-btn">`);
    if (/theme-menu|data-theme-val|aria-haspopup|menuitemradio/.test(h)) wrong.push(`toggle ${i + 1}: still carries a menu`);
    if (!/aria-label="[^"]+"/.test(btns[0] || '') || !/data-i18n-aria="theme\.to(Daylight|Arcanum)"/.test(btns[0] || '')) wrong.push(`toggle ${i + 1}: no aria-label naming the target theme (theme.toDaylight / theme.toArcanum)`);
    if ((h.match(/<svg\b[^>]*aria-hidden="true"/g) || []).length !== 2) wrong.push(`toggle ${i + 1}: want two aria-hidden inline SVGs (sun, moon)`);
  });
  wrong.length ? bad(wrong.join('; ')) : ok('the theme picker is one toggle button, twice (header, phone menu)');
}
/* the first-visit rule is in every head script that resolves the theme:
   stored choice, else the OS preference (not stored), a retired name to
   Arcanum (rewritten) */
{
  const need = [['index.html', idx], ['404.html', read('404.html')], ['tarifs/index.html', existsSync(join(ROOT, 'tarifs/index.html')) ? read('tarifs/index.html') : ''], ['scene/index.html', existsSync(join(ROOT, 'scene/index.html')) ? read('scene/index.html') : ''], ['scripts/build-legal.mjs', read('scripts/build-legal.mjs')]];
  const miss = need.filter(([, src]) => !/prefers-color-scheme: light/.test(src) || !/noir\|mono\|altneon\|engineering/.test(src)).map(([f]) => f);
  miss.length ? bad('head script without the first-visit rule (prefers-color-scheme light, retired names): ' + miss.join(', ')) : ok('every head script resolves the theme the same way (stored, else OS, retired to Arcanum)');
}
const faceDrift = [];
for (const { sel, body } of blocks) {
  const name = (/data-theme="([a-z]+)"/.exec(sel) || [])[1]; if (!name) continue;
  const v = (k) => ((new RegExp('--' + k + ':\\s*([^;]+)').exec(body) || [])[1] || '').trim();
  // Geist and Geist Mono are variable: every weight is the one file per subset
  const face = (fam, w) => fam.includes('f-cond') ? 'archivo-cond-' + w + '-latin' : fam.includes('font-deco') ? 'cinzel-' + w + '-latin' : fam.includes('font-mono') ? 'geist-mono-latin' : 'geist-latin';
  const head = face(v('font-head'), v('head-weight'));
  for (const [page, map] of Object.entries(headMaps)) if (map[name] !== head) faceDrift.push(`${name}: heading face ${head}, ${page} preloads ${map[name] || 'none'}`);
}
// a HEAD value is a path from assets/fonts/ (the faces outside it climb out): the file must be there
for (const [page, src] of [['index.html', idx], ['404.html', read('404.html')]])
  for (const [t, f] of [...((new RegExp('var HEAD = \\{([^}]*)\\}').exec(src) || [, ''])[1].matchAll(/(\w+):\s*'([\w./-]+)'/g))].map((m) => [m[1], m[2]]))
    if (!existsSync(join(ROOT, 'assets/fonts', f + '.woff2'))) faceDrift.push(`${page} HEAD ${t} preloads ${f}.woff2, which is not there`);
faceDrift.length ? bad(faceDrift.join('; ')) : ok('every theme preloads its own heading face (index.html and 404.html)');

/* styles.css: no theme special cases, no theme colour literals */
const styles = read('assets/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const scoped = (styles.match(/\[data-theme[^\]]*\]/g) || []).length;
scoped ? bad(`styles.css has ${scoped} [data-theme] selector(s) — express the difference as a token`) : ok('styles.css has no theme-specific selectors');
// colours that belong to a palette; neutral black/white and the WorkspaceHQ
// cartridge (a fixed product palette) are allowed
const PALETTE = /rgba?\(\s*(230,\s*180,\s*80|52,\s*208,\s*232|9,\s*216,\s*199|189,\s*9,\s*39|13,\s*26,\s*47|234,\s*242,\s*244|65,\s*30,\s*58|15,\s*40,\s*64|10,\s*20,\s*32|8,\s*16,\s*28|23,\s*54,\s*79)\b/g;
const lits = [];
for (const m of styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  for (const c of m[2].matchAll(PALETTE)) lits.push(`${m[1].trim().slice(0, 40)} → ${c[0]}`);
}
lits.length ? bad(`styles.css hard-codes theme colours (${lits.length}): ${lits.slice(0, 6).join(' | ')}${lits.length > 6 ? ' …' : ''}`) : ok('styles.css reads theme colours from tokens only');

process.exit(fail);
