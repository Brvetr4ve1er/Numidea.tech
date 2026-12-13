#!/usr/bin/env node
/**
 * node scripts/cloudflare/stage-store.mjs [out] — stage tr4velerz.studio (shop/) for Cloudflare Pages.
 *
 * On Vercel the store is its own project with root directory shop/ (shop/vercel.json), while the
 * Numidea build (stage-site.mjs) leaves shop/ out on purpose (NOT_DEPLOYED in site.mjs). So the
 * store project must not get _site/: that would serve the Numidea site at tr4velerz.studio.
 * This copies shop/ (minus vercel.json) into `out` (default _store/) and writes the two files
 * Pages reads, from shop/vercel.json:
 *   _headers    every header group; the store's policies are short (well under 2,000 characters a line)
 *   _redirects  its redirects (301/308 when permanent, else 302/307 as Vercel does)
 * No worker: the store is static.
 */
import { readFileSync, writeFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const SRC = join(ROOT, 'shop');
const OUT = resolve(ROOT, process.argv[2] || '_store');

/* Vercel source → Pages path: "/(.*)" → "/*", "/assets/(.*)" → "/assets/*", ":path*" → "*". */
export function toPagesPath(source) {
  const p = source.replace(/\(\.\*\)$/, '*').replace(/:[a-z]+\*$/i, '*');
  if (/[()[\]\\?+|]/.test(p)) throw new Error(`stage-store: no _headers/_redirects form for "${source}"`);
  return p;
}

export function storeFiles(vercel) {
  const headers = (vercel.headers || []).map((g) => {
    if (g.has || g.missing) throw new Error(`stage-store: a conditional header group ("${g.source}") needs a worker`);
    return [toPagesPath(g.source), ...g.headers.map((h) => `  ${h.key}: ${h.value}`)].join('\n');
  }).join('\n\n') + '\n';
  const redirects = (vercel.redirects || []).map((r) => {
    if (r.has || r.missing) throw new Error(`stage-store: a conditional redirect ("${r.source}") needs a worker`);
    const code = r.statusCode || (r.permanent === false ? 307 : 308);
    return `${toPagesPath(r.source)} ${r.destination} ${code}`;
  }).join('\n') + '\n';
  for (const line of headers.split('\n')) if (line.length > 2000) throw new Error('stage-store: a _headers line passes 2,000 characters');
  return { headers, redirects };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!existsSync(join(SRC, 'index.html'))) throw new Error('stage-store: shop/index.html is missing');
  const vercel = JSON.parse(readFileSync(join(SRC, 'vercel.json'), 'utf8'));
  rmSync(OUT, { recursive: true, force: true });
  cpSync(SRC, OUT, { recursive: true, filter: (f) => !f.endsWith('/vercel.json') });
  const { headers, redirects } = storeFiles(vercel);
  writeFileSync(join(OUT, '_headers'), headers);
  writeFileSync(join(OUT, '_redirects'), redirects);
  console.log(`stage-store: shop/ → ${OUT} with _headers and _redirects from shop/vercel.json`);
}
