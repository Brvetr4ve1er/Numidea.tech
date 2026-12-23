#!/usr/bin/env node
/**
 * The design console — `npm run console` (2026-12-22, owner: « i want full control »).
 *
 *   npm run console                 http://localhost:4180/tools/design-console/
 *   npm run console -- --port 5000
 *
 * The real pages on a canvas, beside an inspector. Every edit is live on the page and written into the source
 * file it belongs to: the rule in its stylesheet, the token in assets/tokens.css, the words in their
 * dictionary, the order of the sections in their template. Nothing is stored anywhere else: the code is the
 * console's only state, so an edit made in an editor (or by a git pull) shows up in the console too.
 *
 * On this server only, all JSON:
 *   GET  /__console/state            pages, files, tokens, breakpoints, the session's edits
 *   GET  /__console/events           server-sent: "files" (something changed on disk), "log" (Finish's output)
 *   GET  /__console/inventory?group  the values typed by hand (scripts/lib/design-values.mjs)
 *   GET  /__console/text, /html      an element's words, or its markup, as the source holds them
 *   POST /__console/css              { file, target: {index, selector}, props | body } or { file, add: {selector, media, props} }
 *   POST /__console/token            { name, value }: assets/tokens.css and every sheet that restates it
 *   POST /__console/swap, /link      one typed value everywhere; every value that equals a token
 *   POST /__console/text             { page, key | dc, value }
 *   POST /__console/html             { page, dc, op: move | duplicate | delete | set, ref, where, html }
 *   POST /__console/file             { file, text, base }: a whole file, refused when it changed since it was read
 *   POST /__console/undo, /redo      one step; refused when the file has changed since
 *   POST /__console/finish           tokens, first, bump, build, first, check: what a commit needs
 *
 * It listens on 127.0.0.1, answers only to localhost, and a POST must carry the x-console header, so no other
 * site open in the browser can write through it. Nothing here is published (tools/ and scripts/ are outside
 * the deploy list); the frames' data-dc marks and blocked analytics exist only in what this server sends.
 */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, statSync, watch } from 'node:fs';
import { join, normalize, extname } from 'node:path';
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { ROOT, PAGES, DEPLOY } from './site.mjs';
import { handle as motionLab, TYPES } from './motion-lab.mjs';
import { rules, decls, patchRule, setBody, addRule, mark, checkValue, normSel, normCond } from '../tools/design-console/css-edit.js';
import { tags, annotate, attr, locate, move, replace, balanced } from '../tools/design-console/html-edit.js';
import { jsonStrings, jsStrings, jsLiteral, jsonLiteral, plain } from '../tools/design-console/text-edit.js';
import { GENERATED_CSS, GROUPS, walkFiles, sheets, tokens, inventory, swap, linkAll, pagesOf } from './lib/design-values.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', 4180));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const send = (r, code, b, type = 'application/json; charset=utf-8') => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(b); };

/* ---------------- what is written by a build, and where it really comes from ---------------- */
const source = (f) => GENERATED_CSS[f]
  || (/^(en|ar)\/index\.html$/.test(f) ? 'index.html' : /^((en|ar)\/)?tarifs\/index\.html$/.test(f) ? 'scripts/build-tarifs.mjs' : null)
  || (/^hub\/fonts\/(studio|hud|lazy-[\w-]+)\.css$/.test(f) ? 'hub/fonts/fonts.css' : null)
  || (/^(en|ar)\/hub\//.test(f) || /^hub\/(index|monde|fabrique|histoire|banque|manuel)\.html$/.test(f) || /^hub\/lanterne\/[\w-]+\.html$/.test(f) ? 'hub/src/' + (/index\.html$/.test(f) && !/lanterne/.test(f) ? 'page.html' : existsSync(join(ROOT, 'hub/src', f.split('/').pop())) ? f.split('/').pop() : 'lanterne') : null)
  || (/^hub\/i18n(\.\w+)?\.js$/.test(f) ? 'hub/src/i18n' : null)
  || (f === 'scene/index.html' ? 'scripts/scene-data.mjs' : f === 'comptoir/catalog.json' ? 'api/_shop.js' : /^assets\/nav\/.*\.json$/.test(f) || f === 'sitemap.xml' ? 'npm run build' : null);
const files = () => walkFiles([...DEPLOY, 'hub/src', 'shop', 'scripts', 'api'], /\.(css|html|js|mjs|json|svg|txt)$/, (r) => r === 'workspacehq/embed' || /\/_ds(\/|$)/.test(r));
const fileSet = () => new Set(files());
function editable(f) {
  f = String(f || '');
  if (!fileSet().has(f)) throw new Error(`not a file of the site: ${f}`);
  const s = source(f); if (s) throw new Error(`${f} is written by a build; edit ${s}`);
  return f;
}
const build = (f) => (f === 'assets/tokens.css' || f === 'assets/kit.css' ? ['build-tokens.mjs'] : f === 'index.html' || f.startsWith('assets/i18n/') ? ['build-lang.mjs', 'build-tarifs.mjs'] : f.startsWith('hub/src/') || f === 'hub/fonts/fonts.css' ? ['build-hub.mjs']
  : f === 'scripts/scene-data.mjs' ? ['build-scene.mjs'] : f === 'scripts/build-tarifs.mjs' ? ['build-tarifs.mjs'] : f === 'api/_shop.js' ? ['build-comptoir.mjs'] : []);
const run = (script) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [join(ROOT, 'scripts', script)], { cwd: ROOT }); let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (c) => (c ? no(new Error(`${script}: ${out.trim().split('\n').filter((l) => /✗|rror/.test(l)).slice(0, 4).join(' · ') || out.trim().slice(-300)}`)) : ok(script)));
});

let line = Promise.resolve();   // one write at a time
/* ---------------- one door for every write: journaled, rebuilt, put back when the build refuses ---------------- */
const past = [], future = [];
const seen = new Map();   // file → mark of what this server last wrote, so its own writes are not announced as outside edits
const put = (f, t) => { seen.set(f, mark(t)); writeFileSync(join(ROOT, f), t); };
async function rebuild(list) {
  const todo = [...new Set(list.flatMap(build))], was = read('assets/styles.css');
  for (const s of todo) await run(s);
  // the kit's new copy in assets/styles.css reaches the home's first-screen cut too
  for (const [f, t] of Object.entries(mirror('assets/styles.css', was, read('assets/styles.css')))) put(f, t);
  if (todo.length) for (const f of ['index.html', 'assets/styles.css', 'hub/style.css', 'comptoir/comptoir.css']) seen.set(f, mark(read(f)));   // sources a build also writes
  return todo;
}
/* a rule saved in assets/styles.css is also in its first-screen cut: the same rule there takes the same body */
function mirror(f, before, after) {
  if (f !== 'assets/styles.css') return {};
  const cut = 'assets/home-first.css', old = rules(before), now = rules(after); let t = read(cut);
  if (old.length > now.length) return {};
  const key = (r, s) => normSel(r.selector) + '|' + r.media.map(normCond).join('|') + '|' + s.slice(r.open + 1, r.close).trim();
  const jobs = new Map(); old.forEach((r, i) => { const a = before.slice(r.open + 1, r.close), b = now[i] && after.slice(now[i].open + 1, now[i].close); if (b !== undefined && a !== b) jobs.set(key(r, before), b); });
  for (const r of rules(t).reverse()) { const b = jobs.get(key(r, t)); if (b !== undefined) t = t.slice(0, r.open + 1) + b + t.slice(r.close); }
  return t === read(cut) ? {} : { [cut]: t };
}
async function commit(label, next) {
  let all = { ...next };
  for (const [f, t] of Object.entries(next)) all = { ...mirror(f, read(f), t), ...all };
  const list = Object.entries(all).map(([f, after]) => ({ f, before: read(f), after })).filter((c) => c.before !== c.after);
  if (!list.length) return { files: [], unchanged: true };
  list.forEach((c) => put(c.f, c.after));
  try { const built = await rebuild(list.map((c) => c.f)); list.forEach((c) => { c.after = read(c.f); });   // a build may write into a source too (the token block)
    past.push({ label, list, at: Date.now() }); future.length = 0; return { files: list.map((c) => c.f), built }; }
  catch (e) { list.forEach((c) => put(c.f, c.before)); await rebuild(list.map((c) => c.f)).catch(() => {}); throw new Error('the build refused it, nothing kept. ' + e.message); }
}
async function step(from, to, a, b) {
  const e = from.at(-1); if (!e) throw new Error('nothing to ' + (from === past ? 'undo' : 'redo'));
  const other = e.list.find((c) => read(c.f) !== c[a]);
  if (other) throw new Error(`${other.f} has changed since (outside the console, or by Finish); use git for this one`);
  e.list.forEach((c) => put(c.f, c[b]));
  await rebuild(e.list.map((c) => c.f));
  from.pop(); to.push(e);
  return { label: e.label, files: e.list.map((c) => c.f) };
}

/* ---------------- styles and tokens ---------------- */
const sheet = (f) => { f = GENERATED_CSS[f] || f; if (!f.endsWith('.css')) throw new Error(`not a stylesheet: ${f}`); return editable(f); };
function css({ file, target, props, body, add }) {
  const f = sheet(file), t = read(f);
  if (add) return commit(`${add.selector}${add.media ? ' at ' + add.media : ''}`, { [f]: addRule(t, add) });
  if (f !== 'assets/tokens.css' && target.index < rules(t.slice(0, Math.max(0, t.indexOf('/* @tokens end */')))).length) throw new Error('this rule is the copied token block; change the token or assets/kit.css instead');
  return commit(`${target.selector}: ${body === undefined ? Object.keys(props).join(', ') : 'rule rewritten'}`, { [f]: body === undefined ? patchRule(t, target, props) : setBody(t, target, body) });
}
const loose = (v) => v.replace(/\s+/g, '').replace(/(^|[^\d.])0+(\.\d)/g, '$1$2').toLowerCase();
function token({ name, value }) {
  const t = tokens().find((x) => x.name === name);
  if (!t) throw new Error(`${name} is not in assets/tokens.css`);
  checkValue(name, value);
  const out = {}, all = [...sheets(), ...Object.keys(GENERATED_CSS)];
  for (const f of all) {
    const text = read(f); let next = '', at = 0;
    // the source, its copies in the first-screen cut, and the sheets that restate the token at :root with the same value
    const from = f === 'assets/home-first.css' ? -1 : text.indexOf('/* @tokens end */');
    for (const r of rules(text)) {
      if (r.selector !== ':root' || r.open < from) continue;
      for (const d of decls(text.slice(r.open + 1, r.close))) if (d.prop === name && loose(d.value) === loose(t.value)) {
        const a = r.open + 1 + d.start, b = r.open + 1 + d.end;
        next += text.slice(at, a) + `${name}:${value.trim()}`; at = b;
      }
    }
    if (at) out[f] = next + text.slice(at);
  }
  return commit(`${name}: ${t.value} → ${value.trim()}`, out);
}

/* ---------------- words ---------------- */
const langOf = (page) => /^(en|ar)\//.exec(page)?.[1] || 'fr';
const onHub = (page) => /^((en|ar)\/)?hub\//.test(page) && !/^hub\/(bible|brand)\//.test(page);
const jsonFiles = () => walkFiles(['hub/src'], /\.json$/);
const parsed = new Map();   // file → its strings, kept until the file changes
function strings(f) {
  const text = read(f), k = mark(text), c = parsed.get(f);
  if (c && c.k === k) return c;
  const v = { k, text, list: f.endsWith('.json') ? jsonStrings(text) : jsStrings(text) }; parsed.set(f, v); return v;
}
/* the literal behind a data-i18n key on a page: the language's dictionary, then a case's or the Carte's own file,
   then (the Librairie writes its keys itself) the one string of hub/src holding exactly these words */
function word(page, key, shown) {
  const lang = langOf(page), home = `assets/i18n/${lang}.js`;
  const inFile = (f, path) => { const s = strings(f), l = s.list.filter((x) => x.path === path); return l.length === 1 ? { file: f, ...l[0] } : null; };
  let hit = null;
  if (!onHub(page)) hit = inFile(home, key);
  else {
    hit = inFile(`hub/src/i18n/${lang}.json`, key);
    const c = /^cases\.([\w-]+)\.(.+)$/.exec(key);
    if (!hit && c && existsSync(join(ROOT, `hub/src/cases/${c[1]}.i18n.json`))) hit = inFile(`hub/src/cases/${c[1]}.i18n.json`, `${lang}.${c[2]}`) || inFile(`hub/src/cases/${c[1]}.i18n.json`, `${lang}.${key}`);
    if (!hit) hit = inFile('hub/src/carte.i18n.json', `${lang}.${key}`);
    const m = hit && /^@home:(.+)$/.exec(hit.value);
    if (m) hit = inFile(home, m[1]);
    if (!hit && shown) {
      const want = plain(shown), l = jsonFiles().flatMap((f) => strings(f).list.filter((x) => plain(x.value) === want).map((x) => ({ file: f, ...x })));
      if (l.length === 1) hit = l[0];
      else if (l.length > 1) { const own = l.filter((x) => x.path.split('.').includes(lang)); if (own.length === 1) hit = own[0]; }
    }
  }
  return hit;
}
function place(page, dc) {
  if (!PAGES.includes(page)) throw new Error('not a page of the site: ' + page);
  const html = read(page), src = source(page);
  if (!src) { const l = tags(html), tag = l[dc]; if (!tag) throw new Error('the page changed; select the element again'); return { file: page, text: html, tags: l, tag }; }
  const from = /^((en|ar)\/)?(index|tarifs\/index)\.html$/.test(page) ? ['index.html'] : onHub(page) ? walkFiles(['hub/src'], /\.html$/) : [];
  const hit = locate(html, Number(dc), from.map((file) => ({ file, text: read(file) })));
  if (!hit) throw new Error(`a script writes this part of the page (${src === 'hub/src/lanterne' ? 'scripts/lib/lanterne.mjs from hub/src/lanterne/' : src}); its styles and words can be edited here, its markup in Code`);
  return hit;
}
const at = (p) => p.text.slice(0, p.tag.start).split('\n').length;
function getText({ page, key, dc, shown }) {
  if (key) { const h = word(page, key, shown); if (h) return { file: h.file, key: h.path, value: h.value }; }
  const p = place(page, dc);
  if (key) throw new Error(`${key}: its words are assembled by a build script; find them in Code`);
  return { file: p.file, line: at(p), value: p.text.slice(p.tag.open, p.tag.close) };
}
function setText({ page, key, dc, value, shown }) {
  value = String(value);
  const bad = balanced(value); if (bad) throw new Error(bad);
  if (key) {
    const h = word(page, key, shown); if (!h) throw new Error(`${key}: its words are assembled by a build script; find them in Code`);
    const text = read(h.file), lit = h.file.endsWith('.json') ? jsonLiteral(value, text.slice(h.start, h.end)) : jsLiteral(value);
    return commit(`words: ${h.path} (${langOf(page)})`, { [h.file]: replace(text, h.start, h.end, lit) });
  }
  const p = place(page, dc);
  return commit(`words in ${p.file}:${at(p)}`, { [p.file]: replace(p.text, p.tag.open, p.tag.close, value) });
}

/* ---------------- markup: order, copies, the element itself ---------------- */
function html({ page, dc, op, ref, where, html: by }) {
  const p = place(page, dc), t = p.tag;
  const what = `<${t.name}${attr(t.raw, 'class') ? ' class="' + attr(t.raw, 'class').split(' ')[0] + '"' : ''}>`;
  if (!t.closed) throw new Error(`${what} has no closing tag in ${p.file}; edit it in Code`);
  if (op === 'set') { const bad = balanced(by); if (bad) throw new Error(bad); if (!by.trim()) throw new Error('empty; use Delete'); return commit(`${what} rewritten`, { [p.file]: replace(p.text, t.start, t.end, by) }); }
  if (op === 'delete') return commit(`${what} deleted`, { [p.file]: replace(p.text, t.start, t.end, '') });
  if (op === 'duplicate') {
    if (/\sid=/.test(p.text.slice(t.start, t.end))) throw new Error(`${what} holds an id, which must stay unique on the page; copy it in HTML and change the id`);
    const pad = /\n[ \t]*$/.exec(p.text.slice(0, t.start)); return commit(`${what} duplicated`, { [p.file]: replace(p.text, t.end, t.end, (pad ? pad[0] : '') + p.text.slice(t.start, t.end)) });
  }
  if (op !== 'move' || !['before', 'after', 'inside'].includes(where)) throw new Error('unknown operation');
  const r = place(page, ref);
  if (r.file !== p.file) throw new Error(`these two live in different files (${p.file}, ${r.file})`);
  return commit(`${what} moved`, { [p.file]: move(p.text, p.tags[t.ord], p.tags[r.tag.ord], where) });
}

/* ---------------- Finish ---------------- */
const listeners = new Set();
const tell = (event, data) => listeners.forEach((r) => r.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
const hasBrowser = () => { try { createRequire(import.meta.url).resolve('playwright'); return true; } catch { return false; } };
const npm = (script) => new Promise((ok) => {
  const p = spawn('npm', ['run', '-s', script], { cwd: ROOT, shell: process.platform === 'win32' });
  const line = (d) => String(d).split('\n').filter(Boolean).forEach((l) => tell('log', { line: l })); p.stdout.on('data', line); p.stderr.on('data', line);
  p.on('close', (c) => ok(c)); p.on('error', () => ok(1));
});
async function finish() {
  const browser = hasBrowser(), out = [];
  if (!browser) tell('log', { line: 'npm install has not run here, so the home’s first-screen sheet cannot be cut again (npm ci && npx playwright install chromium).' });
  for (const s of ['tokens', ...(browser ? ['first'] : []), 'bump', 'build', ...(browser ? ['first'] : []), 'check']) {
    tell('log', { line: `— npm run ${s}`, step: s });
    const code = await npm(s); out.push({ step: s, ok: !code });
    if (code) throw new Error(`npm run ${s} failed; the log says why`);
  }
  return { steps: out, browser };
}
function changes() {
  try { return execFileSync('git', ['diff', '--stat=120', 'HEAD'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).trim() || 'No change since the last commit.'; } catch { return 'git is not available here.'; }
}

/* ---------------- the outside world: another editor, a git pull ---------------- */
let waiting = new Set(), timer = null;
function changed(f) {
  if (!/\.(css|html|js|json)$/.test(f) || source(f) || !existsSync(join(ROOT, f))) return;   // a built file follows its source
  waiting.add(f); clearTimeout(timer);
  timer = setTimeout(() => { line = line.then(async () => {
    const l = [...waiting].filter((x) => { try { return seen.get(x) !== mark(read(x)); } catch { return false; } }); waiting = new Set();
    if (!l.length) return;
    l.forEach((x) => seen.set(x, mark(read(x))));
    try { await rebuild(l); } catch (e) { tell('log', { line: e.message }); }
    tell('files', { files: l });
  }); }, 250);
}
function watchAll() {
  for (const d of new Set([...DEPLOY, 'hub'].filter((x) => existsSync(join(ROOT, x))))) {
    const dir = statSync(join(ROOT, d)).isDirectory();
    try { watch(join(ROOT, d), { recursive: dir }, (e, n) => changed(dir ? `${d}/${String(n).replace(/\\/g, '/')}` : d)); } catch { /* no watcher here: reload by hand */ }
  }
}

/* ---------------- the server ---------------- */
const GET = {
  state: () => ({
    pages: PAGES.filter((p) => p !== 'hub/manuel.html' && existsSync(join(ROOT, p))), // (a forwarding stub, nothing to see)
    files: files().map((f) => ({ f, from: source(f) })), sheetPages: pagesOf(), tokens: tokens(), groups: Object.keys(GROUPS),
    past: past.map(({ label, list, at: when }) => ({ label, files: list.map((c) => c.f), at: when })), future: future.length,
  }),
  inventory: (q) => { if (!GROUPS[q.group]) throw new Error('no such group'); return inventory(q.group); },
  text: getText, html: (q) => { const p = place(q.page, q.dc); return { file: p.file, line: at(p), html: p.text.slice(p.tag.start, p.tag.end) }; },
  changes: () => ({ text: changes() }),
};
const POST = {
  css, token, text: setText, html, finish,
  swap: async ({ group, from, to, dry }) => {
    if (!GROUPS[group]) throw new Error('no such group'); checkValue('padding', to);
    const s = swap(group, from, to); if (dry) return { count: s.count, files: Object.keys(s.files), skipped: s.skipped };
    if (!s.count) throw new Error(s.skipped.length ? `only in sheets that do not load the tokens (${s.skipped.join(', ')}); type a plain value` : 'this value is not used any more');
    return { ...(await commit(`${from} → ${to} (${s.count} places)`, s.files)), count: s.count, skipped: s.skipped };
  },
  link: async ({ group }) => { const l = linkAll([group]); const n = l.counts[group] || 0; if (!n) throw new Error('every value that equals a token already uses it, where the tokens are loaded'); return { ...(await commit(`${n} ${group} values linked to tokens`, l.files)), count: n }; },
  file: ({ file, text, base }) => { const f = editable(file); if (mark(read(f)) !== base) throw new Error('the file changed since you opened it; reopen it'); if (f.endsWith('.json')) JSON.parse(text); return commit(`${f} edited`, { [f]: text }); },
  undo: () => step(past, future, 'after', 'before'), redo: () => step(future, past, 'before', 'after'),
};
const local = (q) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host || '');

createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (!local(q)) return send(r, 403, 'localhost only', 'text/plain');
  if (u.pathname === '/' ) { r.writeHead(302, { location: '/tools/design-console/' }); return r.end(); }
  if (u.pathname === '/__console/events') {
    r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }); r.write('retry: 1000\n\n');
    listeners.add(r); q.on('close', () => listeners.delete(r)); return;
  }
  const api = /^\/__console\/(\w+)$/.exec(u.pathname)?.[1];
  const fail = (e) => send(r, 422, JSON.stringify({ ok: false, error: e.message }));
  if (api && q.method === 'GET' && Object.hasOwn(GET, api)) {
    line = line.then(() => { try { send(r, 200, JSON.stringify({ ok: true, ...GET[api](Object.fromEntries(u.searchParams)) })); } catch (e) { fail(e); } }); return;
  }
  if (api && q.method === 'POST' && Object.hasOwn(POST, api)) {
    if (q.headers['x-console'] !== '1') return send(r, 403, '{"ok":false,"error":"not from the console"}');
    const b = []; q.on('data', (d) => b.push(d));
    q.on('end', () => { line = line.then(async () => { try { const o = await POST[api](JSON.parse(Buffer.concat(b).toString('utf8') || '{}')); send(r, 200, JSON.stringify({ ok: true, ...o })); } catch (e) { fail(e); } }); });
    return;
  }
  if (u.pathname.startsWith('/__motion/')) {
    // the motion lab's own editor, on the same port; its writes ask for a page of this server too
    if (q.method === 'POST' && q.headers.origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.origin)) return send(r, 403, '{}');
    return motionLab(q, r);
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return send(r, 405, '{}');
  const p = normalize(decodeURIComponent(u.pathname)).replace(/\\/g, '/').replace(/^\/+/, '');
  if (p.startsWith('..') || /(^|\/)\.(?!well-known)/.test(p)) return send(r, 403, '');
  let f = join(ROOT, p);
  if (existsSync(f) && statSync(f).isDirectory()) { if (p && !p.endsWith('/')) { r.writeHead(302, { location: '/' + p + '/' + u.search }); return r.end(); } f = join(f, 'index.html'); }
  if (!existsSync(f)) return send(r, 404, 'not found', 'text/plain');
  let out = readFileSync(f);
  // a page in one of the console's frames: its elements numbered, its analytics refused by its own policy
  if (extname(f) === '.html' && u.searchParams.has('console')) out = annotate(String(out)).replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, (m) => m.replace(/ https:\/\/\S*google\S*?(?=[ ;"])/g, '')).replace(/(<(?:html|body)\b[^>]*?) data-intro="[^"]*"/, '$1');   // no opening film over the page being edited
  send(r, 200, out, TYPES[extname(f).toLowerCase()] || 'application/octet-stream');
}).listen(PORT, '127.0.0.1', () => { watchAll(); console.log(`design console: http://localhost:${PORT}/tools/design-console/   (Ctrl+C to stop)`); })
  .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `✗ port ${PORT} is taken: the console may already be open (http://localhost:${PORT}/tools/design-console/), or use -- --port 4181` : '✗ ' + e.message); process.exit(1); });
