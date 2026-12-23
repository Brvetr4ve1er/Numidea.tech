/**
 * The site's hand-typed design values, counted, replaced and linked to the tokens (2026-12-22). Used by the
 * design console (scripts/design-console.mjs, its Scale panel) and by `npm run tokens:link`. No dependencies.
 *
 *   sheets()                      the stylesheets a person edits (not the generated ones, not the embeds)
 *   tokens()                      assets/tokens.css: [{name, value, group}]
 *   inventory(group)              every value typed in that group's properties: [{value, count, files, token}]
 *   swap(group, from, to, only)   {file: new text} with that value replaced where it stands alone in a declaration
 *   linkAll(groups)               {file: new text} with each value that equals a token written as var(--token)
 * A link is only written in a sheet whose every page also loads the tokens, so nothing is left undefined.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { ROOT, DEPLOY, PAGES, EXTRA_PAGES } from '../site.mjs';
import { rules, decls, split } from '../../tools/design-console/css-edit.js';

const read = (f) => readFileSync(join(ROOT, f), 'utf8');
export const GENERATED_CSS = { 'assets/home-first.css': 'assets/styles.css' };
const isGenerated = (f) => f in GENERATED_CSS || /^hub\/fonts\/(studio|hud|lazy-[\w-]+)\.css$/.test(f);
export function walkFiles(roots, ext, skip = () => false) {
  const out = [];
  const go = (rel) => {
    const abs = join(ROOT, rel);
    if (!existsSync(abs) || skip(rel)) return;
    if (statSync(abs).isDirectory()) { for (const e of readdirSync(abs).sort()) go(rel + '/' + e); }
    else if (ext.test(rel)) out.push(rel);
  };
  roots.forEach(go);
  return [...new Set(out)];
}
export const sheets = () => walkFiles(DEPLOY, /\.css$/, (r) => r === 'hub/src' || r === 'workspacehq/embed').filter((f) => !isGenerated(f));

const BLOCK = '/* @tokens end */';
const GROUP = [[/^--nl-/, 'Colour'], [/^--(fs|lh|tr)-/, 'Type'], [/^--s-/, 'Space'], [/^--rad-/, 'Corners'], [/^--(drop|lift)/, 'Depth'], [/^--z-/, 'Layers'], [/^--m-/, 'Motion']];
export function tokens() {
  const t = read('assets/tokens.css'), out = [];
  for (const r of rules(t)) for (const d of decls(t.slice(r.open + 1, r.close))) if (d.prop.startsWith('--')) out.push({ name: d.prop, value: d.value, group: (GROUP.find(([re]) => re.test(d.prop)) || [, 'Other'])[1] });
  return out;
}

export const GROUPS = {
  space: { props: /^(padding|margin)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$|^(row-|column-|grid-)?gap$/, tokens: /^--s-/ },
  type: { props: /^font-size$/, tokens: /^--fs-/ },
  corners: { props: /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/, tokens: /^--rad-/ },
  colour: { props: /^(color|fill|stroke|background|box-shadow|text-shadow|border.*|outline.*|column-rule.*|.*-color|--(?!nl-).*)$/, tokens: /^--nl-/ },
};
const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi;
const hex = (h) => { h = h.toLowerCase(); return /^#[0-9a-f]{3}$/.test(h) ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h; };
/* 0.5rem and .5rem are one value */
const same = (v) => v.replace(/(^|[^\d.])0+(\.\d)/g, '$1$2').toLowerCase();
/* the values of a declaration, each replaced by fn(value) → text or null */
function each(group, value, fn) {
  if (group === 'colour') {
    if (/url\(/i.test(value)) return value;
    return value.replace(HEX, (h) => fn(hex(h)) ?? h);
  }
  if (/[()/]/.test(value) && split(value, '/').length > 1) return value;
  const parts = split(value, ' ');
  if (parts.join(' ') !== value.replace(/\s+/g, ' ')) return value;
  return parts.map((p) => (/^-?[\d.]+(px|rem|em|%|vw|vh|cqw)$/.test(p) || /^(clamp|min|max|calc)\(/.test(p) ? fn(same(p)) ?? p : p)).join(' ');
}
/* a sheet with every declaration of the group rewritten; the copied token block and :root scales are left alone */
function rewrite(text, group, fn) {
  const g = GROUPS[group], from = text.indexOf(BLOCK);
  let out = '', at = 0;
  for (const r of rules(text)) {
    if (r.open < from) continue;
    const body = text.slice(r.open + 1, r.close);
    for (const d of decls(body)) {
      if (!g.props.test(d.prop)) continue;
      const next = each(group, d.value, (v) => fn(v, d.prop));
      if (next === d.value) continue;
      const raw = body.slice(d.start, d.end), i = raw.indexOf(d.value, d.prop.length);
      if (i < 0) continue;   // a comment inside the value: by hand
      const a = r.open + 1 + d.start + i;
      out += text.slice(at, a) + next; at = a + d.value.length;
    }
  }
  return out + text.slice(at);
}

export function inventory(group) {
  const seen = new Map();
  let linked = 0;
  for (const f of sheets()) rewrite(read(f), group, (v) => { const e = seen.get(v) || { value: v, count: 0, files: {} }; e.count++; e.files[f] = (e.files[f] || 0) + 1; seen.set(v, e); return null; });
  for (const f of sheets()) { const t = read(f); for (const r of rules(t)) { if (r.open < t.indexOf(BLOCK)) continue; for (const d of decls(t.slice(r.open + 1, r.close))) if (GROUPS[group].props.test(d.prop)) linked += (d.value.match(new RegExp(`var\\((${GROUPS[group].tokens.source.slice(1)})`, 'g')) || []).length; } }
  const by = tokenByValue(group);
  return { linked, values: [...seen.values()].map((e) => ({ ...e, token: by.get(e.value) || null })).sort((a, b) => b.count - a.count) };
}
function tokenByValue(group) {
  const m = new Map();
  for (const t of tokens()) if (GROUPS[group].tokens.test(t.name)) { const v = group === 'colour' ? hex(t.value) : same(t.value); if (!m.has(v)) m.set(v, t.name); }
  return m;
}
export function swap(group, from, to, only) {
  const out = {}; let count = 0;
  const want = group === 'colour' ? hex(from) : same(from), names = [...String(to).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  const safe = reach(), skipped = [];
  for (const f of only ? sheets().filter((s) => only.includes(s)) : sheets()) {
    const t = read(f); let n = 0;
    const next = rewrite(t, group, (v) => (v === want ? (n++, to) : null));
    if (!n) continue;
    if (names.length && !safe.has(f)) { skipped.push(f); continue; }
    out[f] = next; count += n;
  }
  return { files: out, count, skipped };
}

/* the sheets every one of whose pages carries the token block (or loads a sheet that does) */
export function reach() {
  const carry = new Set(sheets().filter((f) => read(f).includes(BLOCK)));
  carry.add('assets/home-first.css');
  const on = new Map();
  for (const p of [...PAGES, ...EXTRA_PAGES]) {
    if (!existsSync(join(ROOT, p))) continue;
    const l = [...read(p).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map((m) => /href="([^"?]+)/.exec(m[0])?.[1]).filter((h) => h && !/^https?:/.test(h))
      .map((h) => (h.startsWith('/') ? h.slice(1) : posix.normalize(posix.join(posix.dirname(p), h))));
    const ok = l.some((f) => carry.has(f));
    for (const f of l) on.set(f, (on.get(f) ?? true) && ok);
  }
  return new Set([...on].filter(([, ok]) => ok).map(([f]) => f));
}
/* the pages that load each sheet, for « how far does this edit reach » */
export function pagesOf() {
  const out = {};
  for (const p of PAGES) { if (!existsSync(join(ROOT, p))) continue; for (const m of read(p).matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)) { const h = /href="([^"?]+)/.exec(m[0])?.[1]; if (!h || /^https?:/.test(h)) continue; const f = h.startsWith('/') ? h.slice(1) : posix.normalize(posix.join(posix.dirname(p), h)); out[f] = (out[f] || 0) + 1; } }
  return out;
}
/* Space, corners and colours only: the type sizes are not linked in bulk, because Arabic and some sections give
   those tokens another value there, so a 12px that never moved would start to. */
export function linkAll(groups = ['space', 'corners', 'colour']) {
  const safe = reach(), files = {}, counts = {};
  for (const f of sheets()) {
    if (!safe.has(f)) continue;
    const t0 = read(f); let t = t0;
    // a sheet that gives a token another value of its own keeps its typed values for that token
    const val = new Map(tokens().map((k) => [k.name, same(k.value)])), mine = new Set(); for (const r of rules(t0)) { if (r.open < t0.indexOf(BLOCK)) continue; for (const d of decls(t0.slice(r.open + 1, r.close))) if (val.has(d.prop) && val.get(d.prop) !== same(d.value)) mine.add(d.prop); }
    for (const g of groups) { const by = tokenByValue(g); t = rewrite(t, g, (v, prop) => { const n = by.get(v); if (!n || mine.has(n) || n === prop) return null; counts[g] = (counts[g] || 0) + 1; return `var(${n})`; }); }
    if (t !== t0) files[f] = t;
  }
  return { files, counts };
}
