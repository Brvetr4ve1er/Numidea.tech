#!/usr/bin/env node
/**
 * The motion tuning editor — `npm run motion:lab` (2026-12-18).
 *
 *   npm run motion:lab                 http://localhost:4178/tools/motion-lab/
 *   npm run motion:lab -- --port 5000
 *
 * Serves the repository as it is (no build) on localhost only, with the
 * editor at /tools/motion-lab/. The editor loads a real page in a frame
 * with ?motionlab, which tells assets/motion/motion.js to wait for the
 * editor's clock instead of playing on its own. Live timing and easing,
 * scrubbing, JSON import and export.
 *
 * The routes for the editor, on this server only:
 *   GET  /__motion/pages          every page of the site (scripts/site.mjs PAGES), for the page picker
 *   POST /__motion/css            { file, selector, media, props } → the animation/transition longhands
 *                                 written into that rule of that stylesheet (tools/motion-lab/css-patch.js).
 *                                 Generated sheets are refused or sent to their source: assets/home-first.css
 *                                 is cut from assets/styles.css (build-first.mjs runs after a save there).
 *   POST /__motion/tokens         { tokens: {"--m-reveal": "600ms"} } → assets/tokens.css and every
 *                                 published sheet that restates the token with the same value (saveTokens),
 *                                 then build-tokens.mjs and build-first.mjs
 *   GET  /__motion/presets        the preset ids in assets/motion/presets/
 *   POST /__motion/save           { preset } → validated (tools/motion-lab/
 *                                 validate.js), then written to
 *                                 assets/motion/presets/<id>.json in the
 *                                 export's byte order. Then npm run bump
 *                                 and commit, as for any asset.
 * Nothing here is published: tools/ and scripts/ are outside the deploy
 * list (scripts/site.mjs), and npm run check proves no published file
 * mentions the editor (scripts/motion-check.mjs).
 */
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, normalize, extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ROOT, PAGES, DEPLOY } from './site.mjs';
import { validate, serialize } from '../tools/motion-lab/validate.js';
import { patch } from '../tools/motion-lab/css-patch.js';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', 4178));
const PRESETS = join(ROOT, 'assets/motion/presets');
export const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

const send = (r, code, body, type = 'application/json; charset=utf-8') => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };

// a JSON body, then fn(body) → {ok, …} or throws Error(reason)
function body(q, r, fn) {
  let b = '';
  q.on('data', (c) => { b += c; if (b.length > 1e6) q.destroy(); });
  q.on('end', () => {
    try { const out = fn(JSON.parse(b)); send(r, 200, JSON.stringify({ ok: true, ...out })); }
    catch (e) { send(r, 422, JSON.stringify({ ok: false, error: e.message })); }
  });
}
const run = (script) => { execFileSync(process.execPath, [join(ROOT, 'scripts', script)], { cwd: ROOT, stdio: 'pipe' }); return script; };
// the sheets a build writes, and where their rules really live
const GENERATED = { 'assets/home-first.css': 'assets/styles.css' };
const REBUILD = { 'assets/styles.css': ['build-first.mjs'] };
function saveCss({ file, selector, media, props }) {
  let rel = String(file || '').replace(/\\/g, '/').replace(/^\/+/, '').split('?')[0];
  if (GENERATED[rel]) rel = GENERATED[rel];
  const abs = resolve(ROOT, rel);
  if (!abs.startsWith(ROOT + sep) || !rel.endsWith('.css') || !existsSync(abs)) throw new Error(`not a stylesheet of the site: ${file}`);
  if (!DEPLOY.some((d) => rel === d || rel.startsWith(d + '/'))) throw new Error(`${rel} is not published; nothing to tune there`);
  if (/^hub\/fonts\//.test(rel)) throw new Error(`${rel} is written by build-hub.mjs`);
  const text = readFileSync(abs, 'utf8');
  const next = patch(text, { selector, media: Array.isArray(media) ? media : [], props });
  writeFileSync(abs, next);
  const rebuilt = (REBUILD[rel] || []).map(run);
  console.log(`✓ ${rel}: ${selector} ← ${JSON.stringify(props)}`);
  return { file: rel, rebuilt };
}
/* The tempo is written where it is really read. assets/tokens.css is the source build-tokens.mjs copies into
   three sheets, but styles.css, hub/style.css, scene/style.css and others also restate the --m-* tempo in a later
   :root of their own, which wins (found by motion-lab-test.mjs, 2026-12-18). So a token is rewritten in every
   published stylesheet that declares it with the same old value (a sheet that chose another value keeps it),
   except classique/, the frozen legacy theme. */
function cssFiles() {
  const out = [];
  const walk = (rel) => {
    const abs = join(ROOT, rel), st = statSync(abs);
    if (st.isDirectory()) { if (rel === 'classique' || rel.startsWith('classique/') || rel === 'hub/src') return; for (const e of readdirSync(abs)) walk(rel + '/' + e); }
    else if (rel.endsWith('.css')) out.push(rel);
  };
  DEPLOY.filter((d) => existsSync(join(ROOT, d))).forEach(walk);
  return out;
}
function saveTokens({ tokens }) {
  const src = join(ROOT, 'assets/tokens.css');
  const base = readFileSync(src, 'utf8');
  const entries = Object.entries(tokens || {});
  if (!entries.length) throw new Error('no token');
  const plan = entries.map(([k, v]) => {
    if (!/^--m-[a-z0-9-]+$/.test(k)) throw new Error(`only the motion tokens (--m-*) are tuned here: ${k}`);
    if (typeof v !== 'string' || !v.trim() || /[;{}<>]/.test(v)) throw new Error(`${k}: not a plain CSS value`);
    const m = new RegExp(`${k}\\s*:\\s*([^;]+);`).exec(base);
    if (!m) throw new Error(`${k} is not in assets/tokens.css`);
    return { k, v: v.trim(), old: m[1].trim() };
  });
  const files = [];
  for (const f of ['assets/tokens.css', ...cssFiles()]) {
    const abs = join(ROOT, f), t0 = readFileSync(abs, 'utf8');
    let t = t0;
    for (const { k, v, old } of plan) {
      const esc = old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      t = t.replace(new RegExp(`(${k}\\s*:\\s*)${esc}(\\s*[;}])`, 'g'), `$1${v}$2`);
    }
    if (t !== t0) { writeFileSync(abs, t); files.push(f); }
  }
  const rebuilt = ['build-tokens.mjs', 'build-first.mjs'].map(run);
  console.log('✓ tokens: ' + plan.map(({ k, v }) => `${k} ${v}`).join(', ') + ' in ' + files.join(', '));
  return { file: 'assets/tokens.css', files, rebuilt };
}

/* the whole lab as one handler: the design console (scripts/design-console.mjs) serves it on its own port too */
export function handle(q, r) {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/__motion/presets') {
    return send(r, 200, JSON.stringify(readdirSync(PRESETS).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()));
  }
  if (u.pathname === '/__motion/pages') return send(r, 200, JSON.stringify(PAGES));
  if ((u.pathname === '/__motion/css' || u.pathname === '/__motion/tokens') && q.method === 'POST') {
    return body(q, r, (b) => (u.pathname === '/__motion/css' ? saveCss(b) : saveTokens(b)));
  }
  if (u.pathname === '/__motion/save' && q.method === 'POST') {
    let body = '';
    q.on('data', (c) => { body += c; if (body.length > 1e6) q.destroy(); });
    q.on('end', () => {
      let p;
      try { p = JSON.parse(body).preset; } catch { return send(r, 400, JSON.stringify({ ok: false, errors: ['body: not JSON'] })); }
      const v = validate(p);
      if (!v.ok) return send(r, 422, JSON.stringify(v));
      const file = join(PRESETS, p.id + '.json');
      writeFileSync(file, serialize(p));
      console.log('✓ saved ' + file.slice(ROOT.length + 1));
      send(r, 200, JSON.stringify({ ok: true, file: file.slice(ROOT.length + 1) }));
    });
    return;
  }
  if (q.method !== 'GET' && q.method !== 'HEAD') return send(r, 405, '{}');
  let p = normalize(decodeURIComponent(u.pathname)).replace(/^([/\\])+/, '');
  if (p.startsWith('..')) return send(r, 403, '');
  let f = join(ROOT, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) return send(r, 404, 'not found', 'text/plain');
  send(r, 200, readFileSync(f), TYPES[extname(f).toLowerCase()] || 'application/octet-stream');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) createServer(handle).listen(PORT, '127.0.0.1', () => {
  console.log(`motion lab, page motion: http://localhost:${PORT}/tools/motion-lab/?mode=css`);
  console.log(`motion lab: http://localhost:${PORT}/tools/motion-lab/   (Ctrl+C to stop)`);
});
