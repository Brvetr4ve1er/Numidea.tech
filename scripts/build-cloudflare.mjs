#!/usr/bin/env node
/**
 * Writes the Cloudflare entry into _site/ — `npm run cloudflare`, after `npm run stage`.
 * _worker.js (routes, headers and api/ in one file), _routes.json and _headers, all derived from vercel.json and
 * api/*.js; scripts/cloudflare/build.mjs says how and why. Run by the deploy workflow (.github/workflows/cloudflare.yml)
 * between the stage and wrangler. --no-bypass: the worker answers every request.
 */
import { existsSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './site.mjs';
import { buildCloudflare } from './cloudflare/build.mjs';

const site = join(ROOT, '_site');
if (!existsSync(join(site, 'index.html'))) { console.error('✗ _site/ is not staged: run `npm run stage` first (node scripts/stage-site.mjs)'); process.exit(1); }
let out;
try { out = buildCloudflare({ root: ROOT, site, bypass: !process.argv.includes('--no-bypass') }); } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
for (const f of ['_worker.js', '_routes.json', '_headers']) rmSync(join(site, f), { force: true });
for (const [name, text] of Object.entries(out.files)) writeFileSync(join(site, name), text);
console.log(`✓ _site/ has the Cloudflare entry: ${Object.keys(out.files).join(', ')} (${(out.files['_worker.js'].length / 1000).toFixed(0)} kB worker; /api/${out.api.join(', /api/')}; ${out.folders.length ? 'straight from the files: /' + out.folders.join('/, /') + '/' : 'every request through the worker'})`);
for (const n of out.notes) console.log('  · ' + n);
