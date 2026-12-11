/**
 * One file out of several modules, with no dependency (2026-12-11).
 *
 * Cloudflare Pages takes the worker as one file, _site/_worker.js, and the docs say nothing sure about relative imports
 * in a direct upload; the repository installs no bundler (check.mjs 15c keeps runtime dependencies at none). The
 * handlers in api/*.js are plain ES modules whose only imports are node: built-ins and each other, so this inlines
 * them: every module becomes a function scope returning its exports, in dependency order, and node: imports are
 * hoisted once. Names stay private to each module (api/pay.js and api/yasser.js both define `limited`).
 *
 * It reads only the forms those files use and stops on anything else: import { a, b as c } / default / * as from a
 * relative path or node:, export const|let|var|function|async function|class, export default function. Not here:
 * export { … } lists, export … from, dynamic import(), import.meta, top-level await.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative, sep } from 'node:path';

const KEYWORDS_BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await']);
const isIdStart = (c) => /[A-Za-z_$]/.test(c);
const isId = (c) => /[\w$]/.test(c);

/* The exports of a module and where to cut the `export` words out. Reads the source once, skipping strings,
   template literals, comments and regular expressions, and looks at the keyword `export` at bracket depth 0 only. */
export function scanModule(src, file = 'module') {
  const cuts = [], names = [];
  let def = null, i = 0, depth = 0, prev = '', decl = false, expectName = false;
  const n = src.length;
  const skipSpace = () => { for (;;) {
    while (i < n && /\s/.test(src[i])) i++;
    if (src[i] === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (src[i] === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    return;
  } };
  const word = () => { const s = i; while (i < n && isId(src[i])) i++; return src.slice(s, i); };
  const skipTemplate = () => {
    i++;
    while (i < n && src[i] !== '`') {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        i += 2; let d = 1;
        while (i < n && d) {
          if (src[i] === '`') { skipTemplate(); continue; }
          if (src[i] === '"' || src[i] === "'") { skipString(); continue; }
          if (src[i] === '{') d++; else if (src[i] === '}') d--;
          i++;
        }
        continue;
      }
      i++;
    }
    i++;
  };
  const skipString = () => { const q = src[i++]; while (i < n && src[i] !== q) i += src[i] === '\\' ? 2 : 1; i++; };
  const skipRegex = () => {
    i++; let cls = false;
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') cls = true; else if (c === ']') cls = false;
      else if (c === '/' && !cls) { i++; break; }
      i++;
    }
    while (i < n && isId(src[i])) i++;
  };
  while (i < n) {
    skipSpace();
    if (i >= n) break;
    const c = src[i];
    if (c === '"' || c === "'") { skipString(); prev = 'x'; continue; }
    if (c === '`') { skipTemplate(); prev = 'x'; continue; }
    if (c === '/') {
      if (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev) || prev === 'kw') { skipRegex(); prev = 'x'; } else { i++; prev = '/'; }
      continue;
    }
    if (isIdStart(c)) {
      const start = i, w = word();
      if (w === 'export' && depth === 0) {
        skipSpace();
        let w2 = word();
        if (w2 === 'default') {
          skipSpace();
          const at = i;
          let w3 = word();
          if (w3 === 'async') { skipSpace(); w3 = word(); }
          if (w3 === 'function' || w3 === 'class') {
            cuts.push([start, at]);
            skipSpace(); if (src[i] === '*') { i++; skipSpace(); }
            def = word();
            if (!def) throw new Error(`${file}: export default needs a name`);
          } else {   // export default <expression>;  becomes  const __default = <expression>;
            cuts.push([start, at, 'const __default = ']); def = '__default'; i = at; prev = '=';
          }
        } else if (w2 === 'async' || w2 === 'function' || w2 === 'class') {
          cuts.push([start, start + 'export'.length + (/\s*/.exec(src.slice(start + 6))[0].length)]);
          if (w2 === 'async') { skipSpace(); word(); }
          skipSpace(); if (src[i] === '*') { i++; skipSpace(); }
          names.push(word());
        } else if (w2 === 'const' || w2 === 'let' || w2 === 'var') {
          cuts.push([start, start + 6 + (/\s*/.exec(src.slice(start + 6))[0].length)]);
          skipSpace();
          if (src[i] === '{' || src[i] === '[') throw new Error(`${file}: destructuring in an export is not read`);
          names.push(word()); decl = true; expectName = false; prev = 'x';
        } else throw new Error(`${file}: this export form is not read (${w2 || src[i]})`);
        continue;
      }
      if (decl && expectName && depth === 0) { names.push(w); expectName = false; }
      prev = KEYWORDS_BEFORE_REGEX.has(w) ? 'kw' : 'x';
      continue;
    }
    if (/\d/.test(c)) { while (i < n && /[\w.]/.test(src[i])) i++; prev = 'x'; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === ',' && decl && depth === 0) expectName = true;
    else if (c === ';' && depth === 0) { decl = false; expectName = false; }
    prev = c === ')' || c === ']' ? 'x' : c;
    i++;
  }
  return { cuts, names, def };
}

const IMPORT = /^import\s+([\s\S]*?)\s*from\s*(['"])([^'"\n]+)\2\s*;?[ \t]*$/gm;

function clauseCode(clause, ns) {
  const parts = [];
  let rest = clause.trim();
  const star = /^\*\s+as\s+([\w$]+)$/.exec(rest);
  if (star) return `const ${star[1]} = ${ns};`;
  const def = /^([\w$]+)\s*(?:,\s*)?/.exec(rest);
  if (def && !rest.startsWith('{')) { parts.push(`const ${def[1]} = ${ns}.default;`); rest = rest.slice(def[0].length); }
  const named = /^\{([\s\S]*)\}$/.exec(rest.trim());
  if (named) {
    const list = named[1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.replace(/\s+as\s+/, ': '));
    if (list.length) parts.push(`const { ${list.join(', ')} } = ${ns};`);
  } else if (rest.trim()) throw new Error(`import clause not read: ${clause}`);
  return parts.join(' ');
}

/* The bundle for one entry module. virtual maps an absolute path to source text for modules that are generated
   (the rules, the handler list); anything else is read from disk. Deterministic: the same inputs give the same text. */
export function bundle({ entry, virtual = {}, root, banner = '' }) {
  const mods = new Map(), order = [], natives = [];
  const read = (f) => (f in virtual ? virtual[f] : readFileSync(f, 'utf8'));
  const load = (file) => {
    if (mods.has(file)) return mods.get(file);
    if (!(file in virtual) && !existsSync(file)) throw new Error(`module not found: ${file}`);
    const src = read(file);
    const info = scanModule(src, relative(root, file));
    const m = { file, id: `__m${mods.size}`, info, edits: info.cuts.map(([s, e, text = '']) => ({ s, e, text })) };
    mods.set(file, m);
    for (const im of src.matchAll(IMPORT)) {
      const spec = im[3];
      let ns;
      if (spec.startsWith('node:')) {
        let k = natives.indexOf(spec); if (k < 0) { natives.push(spec); k = natives.length - 1; }
        ns = `__n${k}`;
      } else if (spec.startsWith('.')) {
        const dep = load(resolve(dirname(file), spec));
        ns = dep.id;
      } else throw new Error(`${relative(root, file)}: "${spec}" is not a relative or node: import`);
      m.edits.push({ s: im.index, e: im.index + im[0].length, text: clauseCode(im[1], ns) });
    }
    order.push(m);
    return m;
  };
  const top = load(entry);
  const parts = [];
  for (const m of order) {
    let src = read(m.file);
    for (const ed of m.edits.sort((a, b) => b.s - a.s)) src = src.slice(0, ed.s) + ed.text + src.slice(ed.e);
    const ex = [...m.info.names];
    if (m.info.def) ex.push(`default: ${m.info.def}`);
    parts.push(`// ${relative(root, m.file).split(sep).join('/')}\nconst ${m.id} = (() => {\n${src.replace(/\s+$/, '')}\nreturn { ${ex.join(', ')} };\n})();`);
  }
  const head = natives.map((s, k) => `import * as __n${k} from '${s}';`);
  return `${banner}${head.join('\n')}${head.length ? '\n\n' : ''}${parts.join('\n\n')}\n\nexport default ${top.id}.default;\n`;
}
