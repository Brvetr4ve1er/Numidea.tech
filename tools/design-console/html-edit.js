/* Numedia Labs — the design console's HTML reader and writer (2026-12-22). Node only.
   tags(html)       every element: {name, ord, start, open (end of the opening tag), close, end, raw, parent}
   annotate(html)   the page as the console's frames load it: data-dc="<ord>" on each element of the body
   locate(...)      the same element in the template a generated page is built from
   move / replace   an element's own text moved or replaced; nothing else in the file changes */
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title']);
/* an opening tag that ends an unclosed one: <li> ends <li>, and so on */
const ENDS = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], option: ['option'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], p: ['p'], div: ['p'], ul: ['p'], ol: ['p'], section: ['p'], h2: ['p'], h3: ['p'] };

export function tags(html) {
  const out = [], stack = [];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  let m;
  const pop = (to) => { const t = stack.pop(); t.close = to; t.end = to; };
  while ((m = re.exec(html))) {
    if (!m[2]) continue;
    const name = m[2].toLowerCase();
    if (m[1]) {
      const k = stack.map((t) => t.name).lastIndexOf(name);
      if (k < 0) continue;
      while (stack.length > k + 1) pop(m.index);
      const t = stack.pop(); t.close = m.index; t.end = m.index + m[0].length; t.closed = true;
      continue;
    }
    if (ENDS[name] && stack.length && ENDS[name].includes(stack.at(-1).name)) pop(m.index);
    const t = { name, ord: out.length, start: m.index, open: m.index + m[0].length, raw: m[0], parent: stack.at(-1) || null };
    out.push(t);
    if (VOID.has(name) || /\/>$/.test(m[0])) { t.close = t.end = t.open; t.closed = true; continue; }
    if (RAW.has(name)) {
      const e = new RegExp(`</${name}\\s*>`, 'gi'); e.lastIndex = t.open;
      const x = e.exec(html); t.close = x ? x.index : html.length; t.end = x ? x.index + x[0].length : html.length; t.closed = !!x;
      re.lastIndex = t.end; continue;
    }
    stack.push(t);
  }
  while (stack.length) pop(html.length);
  return out;
}
const HEADISH = new Set(['html', 'head', 'meta', 'link', 'title', 'script', 'style', 'base', 'noscript']);
export function annotate(html) {
  let out = '', at = 0;
  for (const t of tags(html)) {
    if (HEADISH.has(t.name)) continue;
    const i = t.start + 1 + t.name.length;
    out += html.slice(at, i) + ` data-dc="${t.ord}"`; at = i;
  }
  return out + html.slice(at);
}
export const attr = (raw, n) => { const m = new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(raw); return m ? m[1] ?? m[2] ?? m[3] : null; };
const own = (t) => t.name + ['id', 'class', 'data-i18n', 'data-i18n-aria', 'data-i18n-alt', 'data-ic', 'name'].map((a) => '|' + (attr(t.raw, a) ?? '')).join('');
const print = (t, k) => { let s = own(t); for (let p = t.parent; p && k-- > 0; p = p.parent) s += ' < ' + own(p); return s; };
/* the element `ord` of `html` in the sources it is built from: [{file, text}]. The same opening tag (id, class, words),
   told apart by its ancestors and its place among its likes; null when that does not settle it */
export function locate(html, ord, sources) {
  const all = tags(html), t = all[ord];
  if (!t) return null;
  const src = sources.map((s) => ({ ...s, tags: tags(s.text) }));
  for (let k = 0; k < 7; k++) {
    const me = print(t, k), like = all.filter((x) => x.name === t.name && print(x, k) === me);
    const hits = src.map((s) => ({ s, l: s.tags.filter((x) => x.name === t.name && print(x, k) === me) })).filter((h) => h.l.length);
    if (hits.length === 1 && hits[0].l.length === like.length) return { file: hits[0].s.file, text: hits[0].s.text, tags: hits[0].s.tags, tag: hits[0].l[like.indexOf(t)] };
    if (!hits.length) return null;
  }
  return null;
}
const inside = (a, b) => { for (let p = a; p; p = p.parent) if (p === b) return true; return false; };
export function move(text, tag, ref, where) {
  if (!tag.closed || !ref.closed) throw new Error('this element has no closing tag in the source; move it in Code');
  if (inside(ref, tag)) throw new Error('an element cannot move inside itself');
  if (where === 'inside' && ref.open === ref.end) throw new Error(`<${ref.name}> holds nothing`);
  // the element goes with its indentation when it stands on lines of its own
  let a = tag.start, b = tag.end;
  const lead = /(^|\n)([ \t]*)$/.exec(text.slice(0, a)), tail = /^[ \t]*\n/.exec(text.slice(b));
  if (lead && tail) { a -= lead[2].length; b += tail[0].length; }
  const piece = text.slice(a, b);
  let to = where === 'before' ? ref.start : where === 'after' ? ref.end : ref.close, put = piece;
  if (lead && tail) {
    if (where === 'after') { const nl = /^[ \t]*\n/.exec(text.slice(to)); if (nl) to += nl[0].length; else put = '\n' + piece.replace(/\n$/, ''); }
    else { const l = /(^|\n)([ \t]*)$/.exec(text.slice(0, to)); if (l) to -= l[2].length; else put = piece.trim(); }
  }
  return to >= b ? text.slice(0, a) + text.slice(b, to) + put + text.slice(to) : to <= a ? text.slice(0, to) + put + text.slice(to, a) + text.slice(b) : text;
}
export const replace = (text, a, b, by) => text.slice(0, a) + by + text.slice(b);
export function balanced(html) {
  const l = tags(html);
  const bad = l.find((t) => !t.closed && !ENDS[t.name]);
  const opens = l.filter((t) => t.end !== t.open || !/\/>$/.test(t.raw)).filter((t) => !VOID.has(t.name)).length;
  const closes = (html.replace(/<!--[\s\S]*?-->/g, '').match(/<\/[a-zA-Z]/g) || []).length;
  if (bad) return `<${bad.name}> is never closed`;
  if (closes > opens) return 'a closing tag has no opening one';
  return null;
}
