/**
 * vercel.json read as data for the Cloudflare worker (2026-12-11).
 *
 * vercel.json is the one place the routing and the headers are written (netlify.toml mirrors it, check.mjs 16 holds
 * them together); nothing here is a second copy. compileRules() turns its redirects, rewrites and header groups into
 * plain data (regex sources, status codes, strings) that build.mjs writes into the worker, and the worker (worker.mjs)
 * only evaluates. A construct this file does not know stops the build instead of being skipped: a rule that silently
 * disappeared from a host is the failure to avoid.
 *
 * The path syntax is the subset Vercel's path-to-regexp takes that vercel.json uses: literals, (regex) groups, :name,
 * :name(regex), and the * + modifiers on a :name that follows a slash.
 */

const ESC = /[.+*?^$|[\]{}\\()]/g;

/* A Vercel source path as a regular expression source. slash: also match the path with or without its closing slash
   (redirects and rewrites; the headers match the path as it is). Unnamed (regex) groups are named g1, g2…, which is
   what $1, $2… in a destination mean. Returns { re, names }. */
export function compileSource(source, { slash = false } = {}) {
  if (typeof source !== 'string' || !source.startsWith('/')) throw new Error(`source must start with "/": ${source}`);
  const s = slash && source.length > 1 && source.endsWith('/') ? source.slice(0, -1) : source;
  let out = '', i = 0, unnamed = 0;
  const names = [];
  const balanced = (from) => {
    let depth = 0;
    for (let j = from; j < s.length; j++) {
      if (s[j] === '\\') { j++; continue; }
      if (s[j] === '(') depth++;
      else if (s[j] === ')' && --depth === 0) return j;
    }
    throw new Error(`unbalanced ( in ${source}`);
  };
  while (i < s.length) {
    const c = s[i];
    if (c === '(') {
      const end = balanced(i);
      out += `(?<g${++unnamed}>${s.slice(i + 1, end)})`; names.push(`g${unnamed}`);
      i = end + 1;
    } else if (c === ':') {
      const m = /^:([A-Za-z_]\w*)/.exec(s.slice(i));
      if (!m) throw new Error(`bad parameter in ${source}`);
      const name = m[1]; i += m[0].length;
      let custom = null;
      if (s[i] === '(') { const end = balanced(i); custom = s.slice(i + 1, end); i = end + 1; }
      const mod = '*+?'.includes(s[i]) && s[i] !== undefined ? s[i++] : '';
      names.push(name);
      if (!mod) { out += `(?<${name}>${custom ?? '[^/]+'})`; continue; }
      if (!out.endsWith('/')) throw new Error(`:${name}${mod} must follow a slash in ${source}`);
      out = out.slice(0, -1);
      const body = custom ?? (mod === '?' ? '[^/]+' : '.');
      out += mod === '*' ? `(?:/(?<${name}>${custom ?? '.*'}))?` : mod === '+' ? `/(?<${name}>${custom ?? '.+'})` : `(?:/(?<${name}>${body}))?`;
    } else {
      out += c.replace(ESC, '\\$&'); i++;
    }
  }
  return { re: `^${out}${slash && source.length > 1 ? '/?' : ''}$`, names };
}

/* a "has" condition: host (the host name) or query (a key, optionally with a value); both anchored */
function compileHas(h) {
  if (h.type === 'host') return { type: 'host', re: `^(?:${h.value})$` };
  if (h.type === 'query') return { type: 'query', key: h.key, re: h.value === undefined ? null : `^(?:${h.value})$` };
  throw new Error(`unsupported "has" condition: ${JSON.stringify(h)} (add it to scripts/cloudflare/rules.mjs and the worker)`);
}

/* a destination may only name what its source captured */
function checkDest(dest, names, where) {
  for (const m of dest.matchAll(/\$(\d+)|(?<![A-Za-z]):([A-Za-z_]\w*)/g)) {
    const key = m[1] ? `g${m[1]}` : m[2];
    if (!names.includes(key)) throw new Error(`${where}: destination ${dest} names ${m[0]}, which the source does not capture`);
  }
}

export function compileRules(vercel) {
  const known = new Set(['installCommand', 'buildCommand', 'outputDirectory', 'trailingSlash', 'git', 'redirects', 'rewrites', 'headers']);
  for (const k of Object.keys(vercel)) if (!known.has(k)) throw new Error(`vercel.json key "${k}" is not read by scripts/cloudflare/rules.mjs: port it or list it`);
  if (vercel.trailingSlash !== true) throw new Error('the worker ports trailingSlash: true only');

  const redirects = (vercel.redirects || []).map((r, n) => {
    const { re, names } = compileSource(r.source, { slash: true });
    checkDest(r.destination, names, `redirects[${n}]`);
    // Vercel: permanent true is 308, false 307 (the method is kept either way)
    return { re, has: (r.has || []).map(compileHas), dest: r.destination, status: r.permanent ? 308 : 307 };
  });
  const rewrites = (vercel.rewrites || []).map((r, n) => {
    if (r.has || r.missing) throw new Error(`rewrites[${n}]: has/missing is not ported`);
    const { re, names } = compileSource(r.source, { slash: true });
    checkDest(r.destination, names, `rewrites[${n}]`);
    return { re, dest: r.destination };
  });
  const headers = (vercel.headers || []).map((g, n) => {
    if (g.has || g.missing) throw new Error(`headers[${n}]: has/missing is not ported`);
    return { source: g.source, re: compileSource(g.source).re, headers: g.headers.map((h) => [h.key, h.value]) };
  });
  return { trailingSlash: true, redirects, rewrites, headers };
}

/* The headers a path gets, in vercel.json order, a later group replacing an earlier one of the same name.
   Used by the build (to write _headers) and by nothing at run time: the worker has its own copy of this loop. */
export function headersFor(rules, pathname) {
  const out = new Map();
  for (const g of rules.headers) if (new RegExp(g.re).test(pathname)) for (const [k, v] of g.headers) out.set(k, v);
  return out;
}
