/* Numidea Labs — the design console's CSS reader and writer (2026-12-22). Runs in the browser and in Node,
   so what the console shows and what the server writes come from the same parse.
   rules() is the motion lab's: every style rule of a sheet, in order, with its @media chain and its span.

   decls(body)                     the declarations of a rule: {prop, value, important, start, end}
   patchDecls(body, {prop: value}) the body with those properties set (null removes one); the rest is untouched
   patchRule(text, target, props)  the sheet with one rule changed; target = {index, selector}: the rule's place in
                                   rules(text) and its selector as written, refused when they no longer agree
   specificity(selector)           [ids, classes, types] of one selector (no comma)
   sides(value)                    'a b c d' of a padding or margin shorthand as four values, or null */
import { rules, normSel, normCond } from '../motion-lab/css-patch.js';
export { rules, normSel, normCond };

/* walk `s`, calling at(i, depth) on every character outside strings and comments; at() returning true stops */
function walk(s, at) {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); if (e < 0) return; i = e + 1; continue; }
    if (c === '"' || c === "'") { for (i++; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++; continue; }
    if (c === ')' || c === ']' || c === '}') d--;
    if (at(i, d, c) === true) return;
    if (c === '(' || c === '[' || c === '{') d++;
  }
}
export function split(s, sep) {
  const out = []; let from = 0;
  walk(s, (i, d, c) => { if (!d && (sep === ' ' ? /\s/.test(c) : c === sep)) { out.push(s.slice(from, i)); from = i + 1; } });
  out.push(s.slice(from));
  return out.map((x) => x.trim()).filter(Boolean);
}

export function decls(body) {
  const out = []; let from = 0;
  const push = (to) => {
    let a = from; from = to + 1;
    // skip what precedes the property: spaces and comments
    for (;;) { while (a < to && /\s/.test(body[a])) a++; if (body.startsWith('/*', a)) { const e = body.indexOf('*/', a + 2); a = e < 0 ? to : e + 2; } else break; }
    let colon = -1;
    const t = body.slice(a, to);
    walk(t, (i, d, c) => { if (c === ':' && !d) { colon = i; return true; } });
    if (colon < 1) return;
    let prop = t.slice(0, colon).trim();
    if (!prop.startsWith('--')) prop = prop.toLowerCase();
    if (!/^-{0,2}[a-z_][\w-]*$/i.test(prop)) return;
    let value = t.slice(colon + 1).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    const imp = /\s*!\s*important$/i.exec(value);
    if (imp) value = value.slice(0, imp.index);
    out.push({ prop, value, important: !!imp, start: a, end: to });
  };
  walk(body, (i, d, c) => { if (c === ';' && !d) push(i); });
  if (from < body.length) { const tail = body.replace(/\s+$/, '').length; if (tail > from) push(tail); }
  return out;
}

/* shorthands that also set a longhand: one written after it in the same rule would undo the edit */
const EXTRA = {
  'row-gap': ['gap', 'grid-gap'], 'column-gap': ['gap', 'grid-gap'], top: ['inset', 'inset-block'], bottom: ['inset', 'inset-block'], left: ['inset', 'inset-inline'], right: ['inset', 'inset-inline'],
  'line-height': ['font'], 'align-items': ['place-items'], 'justify-items': ['place-items'], 'align-content': ['place-content'], 'justify-content': ['place-content'], 'align-self': ['place-self'], 'justify-self': ['place-self'],
  'flex-direction': ['flex-flow'], 'flex-wrap': ['flex-flow'], 'grid-template-columns': ['grid', 'grid-template'], 'grid-template-rows': ['grid', 'grid-template'],
};
for (const b of ['padding', 'margin']) { for (const s of ['left', 'right']) EXTRA[`${b}-${s}`] = [`${b}-inline`, `${b}-inline-start`, `${b}-inline-end`]; for (const s of ['top', 'bottom']) EXTRA[`${b}-${s}`] = [`${b}-block`, `${b}-block-start`, `${b}-block-end`]; }
export function shorthands(prop) {
  const out = [...(EXTRA[prop] || [])], p = prop.split('-');
  if (!prop.startsWith('--') && p[0]) for (let i = p.length - 1; i > 0; i--) out.push(p.slice(0, i).join('-'));
  return out;
}

export function checkValue(prop, value) {
  if (!/^(--[\w-]+|-?[a-z][a-z-]*)$/i.test(prop)) throw new Error(`"${prop}" is not a CSS property`);
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${prop}: empty value`);
  let depth = 0, bad = false;
  walk(value, (i, d, c) => { depth = d; if (c === '{' || c === '}' || (c === ';' && !d) || d < 0) bad = true; });
  const open = (value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '').match(/[("']/g) || []).length, close = (value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '').match(/\)/g) || []).length;
  if (bad || open !== close || /\/\*|\*\/|<\//.test(value)) throw new Error(`${prop}: "${value}" is not a plain CSS value`);
}

export function patchDecls(body, props) {
  for (const [prop, raw] of Object.entries(props)) {
    const cut = (d) => {
      let e = d.end; if (body[e] === ';') e++;
      const pre = body.slice(0, d.start), rest = body.slice(e), line = /(^|\n)[ \t]*$/.test(pre);
      body = line && /^[ \t]*\n/.test(rest) ? pre.replace(/[ \t]+$/, '') + rest.replace(/^[ \t]*\n/, '') : pre + (line ? rest.replace(/^[ \t]+/, '') : rest);
    };
    if (raw === null) { for (let l; (l = decls(body).filter((d) => d.prop === prop)).length;) cut(l.at(-1)); continue; }
    checkValue(prop, raw);
    let value = raw.trim();
    const all = decls(body), mine = all.filter((d) => d.prop === prop), last = mine.at(-1);
    if (last && last.important && !/!\s*important$/i.test(value)) value += '!important';
    const over = shorthands(prop);
    const undone = last && all.some((d) => d.start > last.start && over.includes(d.prop));
    if (last && !undone) {
      const gap = /^[^:]*:(\s*)/.exec(body.slice(last.start, last.end))[1];
      body = body.slice(0, last.start) + `${prop}:${gap}${value}` + body.slice(last.end);
      for (let l; (l = decls(body).filter((d) => d.prop === prop)).length > 1;) cut(l[0]);   // a fallback pair becomes the one value
      continue;
    }
    if (last) for (let l; (l = decls(body).filter((d) => d.prop === prop)).length;) cut(l.at(-1));
    const now = decls(body), end = now.length ? now.at(-1).end : 0;
    const lead = now.length ? (/(\n[ \t]*)$/.exec(body.slice(0, now.at(-1).start)) || [, ''])[1] : '';
    const semi = body[end] === ';' ? 1 : 0;
    if (now.length) body = body.slice(0, end) + ';' + lead + `${prop}:${lead ? ' ' : ''}${value}` + (semi || /\S/.test(body.slice(end)) ? ';' : '') + body.slice(end + semi);
    else body = body.replace(/\s*$/, (t) => `${prop}:${value}${t}`);
  }
  return body;
}

export function findRule(text, { index, selector }) {
  const r = rules(text)[index];
  if (!r || r.selector !== selector) throw new Error('the stylesheet changed since the console read it; select the element again');
  return r;
}
export function patchRule(text, target, props) {
  const r = findRule(text, target);
  return text.slice(0, r.open + 1) + patchDecls(text.slice(r.open + 1, r.close), props) + text.slice(r.close);
}
export function setBody(text, target, body) {
  const r = findRule(text, target);
  let bad = false, last = 0;
  walk(body, (i, d, c) => { if (d < 0) bad = true; last = c === '}' ? d : c === '{' ? d + 1 : last; });
  if (bad || last > 0 || (body.match(/\/\*/g) || []).length !== (body.match(/\*\//g) || []).length) throw new Error('unbalanced { } or /* */ in the rule');
  return text.slice(0, r.open + 1) + body + text.slice(r.close);
}
const HEAD = '/* rules added from the design console */';
export function addRule(text, { selector, media, props }) {
  if (!selector || /[{};@]|\/\*/.test(selector)) throw new Error('not a selector: ' + selector);
  if (media && !/^\([^{};]*\)$/.test(media)) throw new Error('not a width condition: ' + media);
  const rule = `${selector}{${patchDecls('', props)}}`;
  return text.replace(/\s*$/, '\n') + (text.includes(HEAD) ? '' : `\n${HEAD}\n`) + (media ? `@media ${media}{${rule}}` : rule) + '\n';
}

export function sides(v) {
  const p = split(v, ' ');
  if (!p.length || p.length > 4) return null;
  return [p[0], p[1] ?? p[0], p[2] ?? p[0], p[3] ?? p[1] ?? p[0]];
}
export const joinSides = ([t, r, b, l]) => (l !== r ? [t, r, b, l] : b !== t ? [t, r, b] : r !== t ? [t, r] : [t]).join(' ');

export function specificity(sel) {
  let a = 0, b = 0, c = 0;
  const s = sel.replace(/\\./g, 'x');
  const max = (list) => split(list, ',').map(specificity).sort(cmpSpec).at(-1) || [0, 0, 0];
  for (let i = 0; i < s.length;) {
    const m = /^(?:#[\w-]+|\.[\w-]+|\[[^\]]*\]|::[\w-]+|:[\w-]+|\*|[a-zA-Z][\w-]*|[\s\S])/.exec(s.slice(i))[0];
    i += m.length;
    let arg = null;
    if (m[0] === ':' && s[i] === '(') { let d = 0, k = i; for (; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')' && !--d) break; } arg = s.slice(i + 1, k); i = k + 1; }
    if (m[0] === '#') a++;
    else if (m[0] === '.' || m[0] === '[') b++;
    else if (m.startsWith('::') || /^:(before|after|first-line|first-letter)$/.test(m)) c++;
    else if (/^:(is|not|has)$/.test(m) && arg != null) { const x = max(arg); a += x[0]; b += x[1]; c += x[2]; }
    else if (m === ':where') { /* nothing */ }
    else if (m[0] === ':' && m.length > 1) b++;
    else if (/^[a-zA-Z]/.test(m)) c++;
  }
  return [a, b, c];
}
export const cmpSpec = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
/* a short fingerprint of a file's text, so a save against an older copy is refused */
export function mark(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + '-' + t.length; }
