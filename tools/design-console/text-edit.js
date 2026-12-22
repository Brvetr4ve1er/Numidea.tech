/* Numedia Labs — the design console's word writer (2026-12-22). Node only. The site's words live in string
   literals: JSON files (the Studio, the Librairie) and one object literal per language (the home). These find a
   literal and rewrite it alone, so a file's layout and its other strings stay byte for byte.
   jsonStrings(text)   every string value of a JSON file: {path: 'a.0.b', start, end, value}
   jsStrings(text)     every  'key': 'value'  of assets/i18n/<lang>.js, the same shape */
export function jsonStrings(text) {
  const out = []; let i = 0;
  const ws = () => { while (/\s/.test(text[i])) i++; };
  const str = () => { const s = i; for (i++; text[i] !== '"'; i++) if (text[i] === '\\') i++; i++; return [s, i, JSON.parse(text.slice(s, i))]; };
  const val = (path) => {
    ws();
    if (text[i] === '{') { i++; ws(); while (text[i] !== '}') { ws(); const k = str()[2]; ws(); i++; val(path ? `${path}.${k}` : k); ws(); if (text[i] === ',') { i++; ws(); } } i++; }
    else if (text[i] === '[') { let n = 0; i++; ws(); while (text[i] !== ']') { val(path ? `${path}.${n++}` : String(n++)); ws(); if (text[i] === ',') { i++; ws(); } } i++; }
    else if (text[i] === '"') { const [start, end, value] = str(); out.push({ path, start, end, value }); }
    else while (i < text.length && !/[,\]}\s]/.test(text[i])) i++;
  };
  val('');
  return out;
}
export function jsStrings(text) {
  const out = [];
  const re = /(?:^|[{,\s])(?:'([\w.-]+)'|"([\w.-]+)"|([A-Za-z_$][\w$]*))\s*:\s*('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")/g;
  let m;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length, start = end - m[4].length;
    out.push({ path: m[1] ?? m[2] ?? m[3], start, end, value: new Function('return ' + m[4])() });
    re.lastIndex = end;
  }
  return out;
}
/* the non-breaking spaces stay spelled out, as the dictionaries write them */
const spaces = (s) => s.replace(/[\u00a0\u202f\u2060\u200b-\u200f\u2009]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
export const jsLiteral = (s) => "'" + spaces(s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')) + "'";
export const jsonLiteral = (s, like = '') => (/\\u(00a0|202f)/i.test(like) ? spaces(JSON.stringify(s)) : JSON.stringify(s));
export const plain = (s) => s.replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
