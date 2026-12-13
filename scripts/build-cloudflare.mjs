#!/usr/bin/env node
/**
 * Writes the Cloudflare entry into _site/ — `npm run cloudflare`, after `npm run stage`.
 * _worker.js (routes, headers and api/ in one file), _routes.json and _headers, all derived from vercel.json and
 * api/*.js; scripts/cloudflare/build.mjs says how and why. Run by the deploy workflow (.github/workflows/cloudflare.yml)
 * between the stage and wrangler. --no-bypass: the worker answers every request.
 */
import { existsSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './site.mjs';
import { buildCloudflare } from './cloudflare/build.mjs';

const site = join(ROOT, '_site');
if (!existsSync(join(site, 'index.html'))) { console.error('✗ _site/ is not staged: run `npm run stage` first (node scripts/stage-site.mjs)'); process.exit(1); }
let out;
try { out = buildCloudflare({ root: ROOT, site, bypass: !process.argv.includes('--no-bypass') }); } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
for (const f of ['_worker.js', '_routes.json', '_headers', '.assetsignore']) rmSync(join(site, f), { force: true });
for (const [name, text] of Object.entries(out.files)) writeFileSync(join(site, name), text);
/* Workers static assets (wrangler.jsonc): the worker and the Pages routing file are not assets, and the folders the
   worker skips must be the ones _routes.json excludes. */
writeFileSync(join(site, '.assetsignore'), '_worker.js\n_routes.json\n');
const wcfg = join(ROOT, 'wrangler.jsonc');
if (existsSync(wcfg)) {
  const cfg = JSON.parse(readFileSync(wcfg, 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const skip = (cfg.assets?.run_worker_first || []).filter((p) => p.startsWith('!')).map((p) => p.slice(1)).sort();
  const want = [...JSON.parse(out.files['_routes.json']).exclude].sort();
  if (JSON.stringify(skip) !== JSON.stringify(want)) { console.error(`✗ wrangler.jsonc run_worker_first skips ${skip.join(' ') || 'nothing'}, _routes.json excludes ${want.join(' ') || 'nothing'}: make them the same`); process.exit(1); }
}
console.log(`✓ _site/ has the Cloudflare entry: ${Object.keys(out.files).join(', ')} (${(out.files['_worker.js'].length / 1000).toFixed(0)} kB worker; /api/${out.api.join(', /api/')}; ${out.folders.length ? 'straight from the files: /' + out.folders.join('/, /') + '/' : 'every request through the worker'})`);
for (const n of out.notes) console.log('  · ' + n);
