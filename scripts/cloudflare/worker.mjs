/**
 * The Cloudflare Pages worker (advanced mode, _site/_worker.js), 2026-12-11.
 *
 * scripts/build-cloudflare.mjs bundles this file with the rules compiled from vercel.json (./rules.generated.mjs) and the
 * handlers of api/ (./api.generated.mjs) into one file. It does what vercel.json and the Vercel runtime do, in the
 * same order, because Pages' _redirects and _headers cannot: they have no host or query conditions, no regular
 * expressions, a line limit (2,000 characters) under the length of the main Content-Security-Policy (3,155), and they
 * do not apply to what a worker answers.
 *
 *   1. redirects, in vercel.json's order (host, ?lang= …), the query of the request kept
 *   2. /api/<name> (name = a file of api/ without a leading underscore): the Vercel handler, through adapter.mjs;
 *      /api/ev, the five Monday events, is the worker's own (events.mjs): it needs the EVENTS binding, which a Vercel
 *      handler never sees
 *   3. a path with no slash that names a folder: 308 to the folder (trailingSlash: true)
 *   4. /scene/ with ?lang=en|ar: the file scene/<lang>.html (middleware.js on Vercel)
 *   5. the file; when there is none, vercel.json's rewrite (/en/x → /x, /ar/x → /x) if that one exists; else 404.html
 *   6. headers: every vercel.json group whose source matches the path asked, whatever answered (file, redirect, api)
 *
 * Pages' own static serving differs from Vercel's and is undone here: it answers /x.html with a redirect to /x and
 * /x/index.html with one to /x/. The worker follows such a redirect inside, so every address that answers on
 * Vercel answers here with the same status and body.
 */
import { CONFIG } from './rules.generated.mjs';
import { API } from './api.generated.mjs';
import { runNode } from './adapter.mjs';
import { handleEvent } from './events.mjs';

const REDIRECTS = CONFIG.redirects.map((r) => ({ ...r, re: new RegExp(r.re), has: r.has.map((h) => ({ ...h, re: h.re && new RegExp(h.re) })) }));
const REWRITES = CONFIG.rewrites.map((r) => ({ ...r, re: new RegExp(r.re) }));
const HEADERS = CONFIG.headers.map((g) => ({ ...g, re: new RegExp(g.re) }));
const API_PATH = new RegExp(`^/api/(${Object.keys(API).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})/?$`);

/* $1 and :name (with a * or + after it) in a destination */
const expand = (tpl, groups) => tpl.replace(/\$(\d+)|(?<![A-Za-z]):([A-Za-z_]\w*)[*+]?/g, (m, n, name) => {
  const k = n ? `g${n}` : name;
  return k in groups ? (groups[k] ?? '') : (n ? '' : m);
});

const hasMatch = (h, url) => {
  if (h.type === 'host') return h.re.test(url.hostname);
  const v = url.searchParams.get(h.key);
  return v !== null && (h.re === null || h.re.test(v));
};

/* where a destination points: the destination's own query first, then the request's, a key the destination set not repeated */
function locate(dest, url) {
  const to = new URL(dest, url);
  const own = new Set(to.searchParams.keys());
  const extra = url.search.slice(1).split('&').filter((p) => p && !own.has(decodeURIComponent(p.split('=')[0].replace(/\+/g, ' '))));
  if (extra.length) to.search = (to.search ? to.search.slice(1) + '&' : '') + extra.join('&');
  return to.origin === url.origin ? to.pathname + to.search + to.hash : to.href;
}

const redirect = (status, location) => new Response(null, { status, headers: { location } });

function redirectFor(url) {
  for (const r of REDIRECTS) {
    if (!r.has.every((h) => hasMatch(h, url))) continue;
    const m = r.re.exec(url.pathname);
    if (m) return redirect(r.status, locate(expand(r.dest, m.groups || {}), url));
  }
  return null;
}

/* the file at a path, or null. Pages redirects /x.html to /x and /x/index.html to /x/: followed here, inside. */
async function file(env, request, url, path) {
  let target = new URL(path + url.search, url);
  for (let hop = 0; hop < 3; hop++) {
    const res = await env.ASSETS.fetch(new Request(target, request));
    if (res.status === 200 || res.status === 206 || res.status === 304) return { res };
    const to = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && to) {
      const next = new URL(to, target);
      if (next.origin !== target.origin) return { miss: res };
      target = next; continue;
    }
    return { miss: res };
  }
  return { miss: null };
}

/* the file at a path, else the one vercel.json's rewrite names for it (/en/x → /x); { res } or { miss } */
async function lookup(env, request, url, path) {
  const own = await file(env, request, url, path);
  if (own.res) return own;
  for (const rw of REWRITES) {
    const m = rw.re.exec(path);
    if (!m) continue;
    let to = expand(rw.dest, m.groups || {});
    if (!to.startsWith('/')) to = '/' + to;
    const hit = await file(env, request, url, to);
    if (hit.res) return hit;
  }
  return own;
}

const FOLDER = /\/[^/.]*$/;   // the last segment has no dot: a folder (or a file with no extension)

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;

  const rd = redirectFor(url);
  if (rd) return rd;

  if (path === '/api/ev' || path === '/api/ev/') return handleEvent(request, env);

  const api = API_PATH.exec(path);
  if (api) return runNode(API[api[1]], request, env, ctx);

  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });

  if (CONFIG.trailingSlash && !path.endsWith('/') && FOLDER.test(path)) {
    // through the rewrite too: /en/hub/bible has only /hub/bible/ behind it, and Vercel still sends it to /en/hub/bible/
    // (2026-12-11 review: without it the page was served at the slashless address and its relative links broke)
    const dir = await lookup(env, request, url, path + '/');
    if (dir.res) return redirect(308, path + '/' + url.search);
  }

  const scene = CONFIG.scene;
  if (scene && scene.paths.includes(path)) {
    const lang = (url.searchParams.get('lang') || '').toLowerCase();
    if (scene.langs.includes(lang)) {
      const hit = await file(env, request, url, scene.file.replace('{lang}', lang));
      if (hit.res) return hit.res;
    }
  }

  const own = await lookup(env, request, url, path);
  if (own.res) return own.res;
  return own.miss && own.miss.status === 404 ? own.miss : new Response('Not found', { status: 404 });
}

function withHeaders(res, path) {
  const out = new Response(res.body, res);
  for (const g of HEADERS) if (g.re.test(path)) for (const [k, v] of g.headers) out.headers.set(k, v);
  return out;
}

export default {
  async fetch(request, env, ctx) {
    return withHeaders(await route(request, env, ctx), new URL(request.url).pathname);
  },
};
