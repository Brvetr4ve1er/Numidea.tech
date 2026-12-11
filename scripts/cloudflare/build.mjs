/**
 * The Cloudflare entry for a staged site, as text (2026-12-11). scripts/build-cloudflare.mjs writes it into _site/;
 * scripts/cloudflare/test.mjs builds it into a temporary folder and runs it.
 *
 * Three files, all derived from the repository, none written by hand:
 *   _worker.js   one file: worker.mjs + adapter.mjs + the handlers of api/ (bundle.mjs) + vercel.json as data (rules.mjs)
 *   _routes.json the worker takes every request except the folders whose answer a _headers rule can give as well
 *   _headers     for exactly those folders: the cache group and the security headers vercel.json gives them
 *
 * Why the split. A request the worker does not see costs no invocation, and the folders that carry most of the
 * requests (assets/, hub/img/, hub/bible/art/, workspacehq/embed/) only need headers. _headers lines are limited to
 * 2,000 characters and the main Content-Security-Policy is 3,155, so a folder is left to _headers only when every header
 * it gets fits, or when the one that does not is that policy and the folder holds no page (a policy does nothing for an
 * image, a stylesheet or a script; it is read from a document). The build says which and why. The embed's own policy
 * (563) fits, so that folder is exact. --no-bypass sends every request through the worker.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compileRules, headersFor } from './rules.mjs';
import { bundle } from './bundle.mjs';

const HERE = resolve(new URL('.', import.meta.url).pathname);
export const LINE_MAX = 2000;                    // Pages: characters in one _headers line, "Name: value" included
const PAGE = /\.(?:html?|xhtml|xml|pdf)$/i;      // what a browser reads as a document, where a policy matters
const HEADERS_NOTE = '# Written by scripts/build-cloudflare.mjs from vercel.json. Do not edit: the next build replaces it.';

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p)); else out.push(p);
  }
  return out;
}

/* middleware.js is Vercel's, and is not in vercel.json: /scene/ with ?lang=en|ar is served from scene/<lang>.html. The worker
   does the same, reading its addresses from the file; if the file stops saying what this expects, the build stops. */
function sceneRule(root) {
  const src = readFileSync(join(root, 'middleware.js'), 'utf8');
  const m = /matcher:\s*\[([^\]]*)\]/.exec(src);
  const paths = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : [];
  const ok = paths.length && src.includes("lang !== 'en' && lang !== 'ar'") && src.includes('`/scene/${lang}.html${url.search}`');
  if (!ok) throw new Error('middleware.js no longer reads as the /scene/ ?lang= rule scripts/cloudflare/build.mjs ports: update both');
  return { paths: paths.sort(), langs: ['en', 'ar'], file: '/scene/{lang}.html' };
}

/* the folders to leave to _headers: a vercel.json group written /folder/(.*) */
function bypassFolders(rules, siteDir, notes) {
  const folders = [...new Set(rules.headers.map((g) => /^\/([A-Za-z0-9_\-/]+)\/\(\.\*\)$/.exec(g.source)).filter(Boolean).map((m) => m[1]))].sort();
  const keep = [];
  for (const dir of folders) {
    const sample = `/${dir}/x`;
    const all = [...headersFor(rules, sample)];
    const over = all.filter(([k, v]) => `${k}: ${v}`.length > LINE_MAX);
    const tree = existsSync(join(siteDir, dir)) && statSync(join(siteDir, dir)).isDirectory() ? walk(join(siteDir, dir)) : null;
    if (!tree) { notes.push(`${dir}/: not in the site, left to the worker`); continue; }
    if (over.some(([k]) => k !== 'Content-Security-Policy')) { notes.push(`${dir}/: a header over ${LINE_MAX} characters other than the policy, left to the worker`); continue; }
    const pages = tree.filter((f) => PAGE.test(f));
    if (over.length && pages.length) { notes.push(`${dir}/: holds ${pages.length} document(s) and its policy does not fit a _headers line, left to the worker`); continue; }
    if (over.length) {
      const svg = tree.filter((f) => /\.svg$/i.test(f)).length;
      notes.push(`${dir}/: served by _headers without the main policy (${over[0][1].length} characters, over ${LINE_MAX}); no page in it${svg ? `, ${svg} svg file(s) opened as a document alone would carry none` : ''}`);
    }
    keep.push({ dir, headers: all.filter(([k, v]) => `${k}: ${v}`.length <= LINE_MAX) });
  }
  return keep;
}

/* redirects whose address would match a folder left to _headers: said, not hidden */
function shadowed(rules, folders, notes) {
  for (const f of folders) for (const [n, r] of rules.redirects.entries()) {
    if (!new RegExp(r.re).test(`/${f.dir}/x`)) continue;
    const q = r.has.filter((h) => h.type === 'query');
    if (q.length) notes.push(`${f.dir}/: redirects[${n}] (${q.map((h) => `?${h.key}`).join(' ')}) matches here on Vercel; a file in this folder asked with that query is served as it is`);
  }
}

export function buildCloudflare({ root, site, bypass = true }) {
  const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const rules = compileRules(vercel);
  const notes = [];
  const names = readdirSync(join(root, 'api')).filter((f) => /^[^_].*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort();
  if (!names.length) throw new Error('api/ holds no handler');
  const config = { ...rules, scene: sceneRule(root) };

  const virtual = {
    [join(HERE, 'rules.generated.mjs')]: `export const CONFIG = ${JSON.stringify(config)};\n`,
    [join(HERE, 'api.generated.mjs')]: names.map((n, k) => `import h${k} from '../../api/${n}.js';`).join('\n')
      + `\nexport const API = { ${names.map((n, k) => `${JSON.stringify(n)}: h${k}`).join(', ')} };\n`,
  };
  const banner = [
    '/* Cloudflare Pages worker (advanced mode). Generated by scripts/build-cloudflare.mjs; do not edit.',
    ' * Sources: vercel.json (routes, headers), api/*.js (handlers), scripts/cloudflare/{worker,adapter,bundle,rules}.mjs.',
    ` * Handlers served: ${names.map((n) => '/api/' + n).join(', ')}. Needs the nodejs_compat flag (node:crypto, process.env). */`,
    '',
  ].join('\n');
  const worker = bundle({ entry: join(HERE, 'worker.mjs'), virtual, root, banner });

  const folders = bypass ? bypassFolders(rules, site, notes) : [];
  shadowed(rules, folders, notes);
  const routes = { version: 1, include: ['/*'], exclude: folders.map((f) => `/${f.dir}/*`) };
  const headers = folders.length
    ? `${HEADERS_NOTE}\n` + folders.map((f) => `/${f.dir}/*\n${f.headers.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`).join('\n')
    : null;

  const files = { '_worker.js': worker, '_routes.json': JSON.stringify(routes, null, 2) + '\n' };
  if (headers) files['_headers'] = headers;
  return { files, notes, api: names, folders: folders.map((f) => f.dir) };
}
