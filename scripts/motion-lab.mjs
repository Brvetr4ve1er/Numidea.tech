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
 * Two small routes for the editor, on this server only:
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
import { join, normalize, extname } from 'node:path';
import { ROOT } from './site.mjs';
import { validate, serialize } from '../tools/motion-lab/validate.js';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', 4178));
const PRESETS = join(ROOT, 'assets/motion/presets');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };

const send = (r, code, body, type = 'application/json; charset=utf-8') => { r.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); r.end(body); };

createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/__motion/presets') {
    return send(r, 200, JSON.stringify(readdirSync(PRESETS).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()));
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
}).listen(PORT, '127.0.0.1', () => {
  console.log(`motion lab: http://localhost:${PORT}/tools/motion-lab/   (Ctrl+C to stop)`);
});
