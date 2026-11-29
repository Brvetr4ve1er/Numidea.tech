#!/usr/bin/env node
/**
 * Le comptoir's static catalogue: comptoir/catalog.json, the same list GET /api/pay serves (api/_shop.js
 * publicCatalog), written at build time (part of `npm run build`; `--check` exits 1 when the file is stale).
 *
 * Why (owner's audit, 2026-11-28): while PayPal is off, a counter whose API does not answer read as a closed
 * shop (« Le comptoir ne répond pas pour le moment »). comptoir.js now falls back to this file and draws the
 * whole catalogue with one prefilled WhatsApp order button per item, so the shop sells by hand until the
 * online payment is ready. The server still prices every paid bag from api/_shop.js; this file is display only.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicCatalog } from '../api/_shop.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'comptoir/catalog.json');
const want = JSON.stringify({ catalog: publicCatalog() }) + '\n';
const have = existsSync(OUT) ? readFileSync(OUT, 'utf8') : null;
if (process.argv.includes('--check')) {
  if (have !== want) { console.log('✗ comptoir/catalog.json is stale: npm run build'); process.exit(1); }
  console.log('✓ comptoir/catalog.json matches api/_shop.js');
} else if (have !== want) {
  writeFileSync(OUT, want);
  console.log('✓ comptoir/catalog.json written');
} else console.log('✓ comptoir/catalog.json unchanged');
