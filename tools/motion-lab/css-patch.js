/* Numidea Labs — the motion lab's CSS writer (2026-12-18). Node only (scripts/motion-lab.mjs and its test).
   The lab edits a page's motion live through the browser's CSSOM; "Save" sends the rule it edited
   ({selector, media, props}) and this file writes those properties into the stylesheet's text, in that
   rule's own block: an existing longhand is replaced, a missing one is appended after everything else in
   the block, so it outranks the shorthand there (animation: …, transition: …). Nothing else in the file
   moves. A rule that is not found exactly once (same selector, same @media/@supports chain) is refused.

   rules(text)                           every style rule: {selector, media: [...], open, close} (body = text.slice(open + 1, close))
   patch(text, {selector, media, props}) the new text; throws Error('…') with the reason when it cannot */

// how the browser and the file may spell the same selector or condition: spaces around combinators and
// after colons, quote style, case of the at-rule keywords
export const normSel = (s) => String(s).replace(/\s+/g, ' ').replace(/\s*([>+~,(])\s*/g, '$1').replace(/\s*\)/g, ')').replace(/'/g, '"').trim();
export const normCond = (s) => String(s).toLowerCase().replace(/\s+/g, '').replace(/'/g, '"');

export function rules(text) {
  const out = [], stack = [];
  let i = 0, start = 0;
  const n = text.length;
  const skipBlock = (from) => {            // from: index of '{'; returns index of its '}'
    let d = 0;
    for (let k = from; k < n; k++) {
      const c = text[k];
      if (c === '/' && text[k + 1] === '*') { const e = text.indexOf('*/', k + 2); k = e < 0 ? n : e + 1; continue; }
      if (c === '"' || c === "'") { k = endString(k); continue; }
      if (c === '{') d++;
      else if (c === '}') { d--; if (!d) return k; }
    }
    return n;
  };
  const endString = (k) => { const q = text[k]; for (k++; k < n; k++) { if (text[k] === '\\') { k++; continue; } if (text[k] === q) return k; } return n; };
  while (i < n) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; if (text.slice(start, i).trim().startsWith('/*')) start = i; continue; }
    if (c === '"' || c === "'") { i = endString(i) + 1; continue; }
    if (c === ';') { i++; start = i; continue; }          // an at-rule statement (@import, @charset)
    if (c === '}') { stack.pop(); i++; start = i; continue; }
    if (c === '{') {
      const pre = text.slice(start, i).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (/^@(media|supports|container|layer|document)\b/i.test(pre)) { stack.push(pre); i++; start = i; continue; }
      if (pre.startsWith('@')) { i = skipBlock(i) + 1; start = i; continue; }   // @keyframes, @font-face, @property…
      const close = skipBlock(i);
      out.push({ selector: pre, media: stack.slice(), open: i, close });
      i = close + 1; start = i; continue;
    }
    i++;
  }
  return out;
}

const PROP = /^(animation|transition)-(duration|delay|timing-function|iteration-count|direction|fill-mode|play-state|name|property)$/;
export function patch(text, { selector, media = [], props }) {
  if (!props || typeof props !== 'object' || !Object.keys(props).length) throw new Error('nothing to change');
  for (const [k, v] of Object.entries(props)) {
    if (!PROP.test(k)) throw new Error(`"${k}" is not an animation or transition property`);
    if (typeof v !== 'string' || !v.trim() || /[;{}<>]/.test(v) || v.length > 400) throw new Error(`"${k}": not a plain CSS value`);
  }
  const want = normSel(selector), chain = media.map(normCond).join('|');
  const hits = rules(text).filter((r) => normSel(r.selector) === want && r.media.map(normCond).join('|') === chain);
  if (!hits.length) throw new Error(`no rule "${selector}"${media.length ? ' inside ' + media.join(' › ') : ''} in this file`);
  if (hits.length > 1) throw new Error(`"${selector}" appears ${hits.length} times in the same context; edit it by hand`);
  const r = hits[0];
  let body = text.slice(r.open + 1, r.close);
  for (const [k, v] of Object.entries(props)) {
    const re = new RegExp(`(^|[;{\\s])${k}\\s*:[^;}]*`, 'g');
    if (re.test(body)) body = body.replace(re, (m, pre) => `${pre}${k}:${v.trim()}`);
    else {
      const t = body.replace(/\s+$/, ''), tail = body.slice(t.length);
      body = t + (t && !t.endsWith(';') ? ';' : '') + `${k}:${v.trim()}` + tail;
    }
  }
  return text.slice(0, r.open + 1) + body + text.slice(r.close);
}
