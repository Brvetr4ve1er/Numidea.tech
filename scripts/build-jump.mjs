#!/usr/bin/env node
/**
 * The jump list's index (2026-12-05, thread "navbar for all ages", round two, step 3) — `node scripts/build-jump.mjs`
 * (`--check` exits 1 if a committed file differs; check.mjs runs the same comparison).
 *
 * Writes, from the built pages (so it runs after every page builder, before the sitemap and the CSP):
 *   assets/nav/jump.fr.json, jump.en.json, jump.ar.json: each page a visitor can land on, in that language where the
 *     page has one (else in the one it has: the bible is English, La Carte switches in place), as
 *     [kind, path from the site's root, title, line, [[#id, section title], …]]: its <title> without the site's name,
 *     its meta description cut at a word, its h2[id] (the sections a link can land on);
 *   assets/nav/game.json: the game layer's data as the Librairie's shelf carries it (#game-data), so the game chip
 *     (assets/nav/jump.js) can add up a player's Encre on a page that is not the Librairie's.
 * Nothing here is on a page's first load: assets/carry.js fetches them on the first search, or, for a player only
 * (a game key on this device), the game file once the page is idle.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, PAGES, LANGS } from './site.mjs';

const CHECK = process.argv.includes('--check');
const OUT = join(ROOT, 'assets/nav');
/* the pages left out: not pages a visitor looks for (the 404, the old manual's forwarding stub) */
const SKIP = new Set(['404.html', 'hub/manuel.html']);
/* the kind of a page, by its path (jump.js names it in the page's language) */
const kind = (p) => {
  const q = p.replace(/^(en|ar)\//, '');
  if (q === 'index.html' || q.startsWith('tarifs/')) return 'site';
  if (q === 'hub/index.html') return 'studio';
  if (q.startsWith('hub/lanterne/')) return 'lib';
  if (/^hub\/(monde|fabrique|histoire)\.html$/.test(q) || q.startsWith('hub/bible/') || q.startsWith('carte/')) return 'world';
  if (q.startsWith('hub/brand/')) return 'book';
  if (q.startsWith('comptoir/')) return 'shop';
  return 'play';
};
const ent = (s) => s.replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n));
const text = (h) => ent(h.replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n).replace(/[\s,;:·—-]+$/, '') + '…');

const rows = [];
for (const p of PAGES) {
  if (SKIP.has(p) || !existsSync(join(ROOT, p))) continue;
  const h = readFileSync(join(ROOT, p), 'utf8');
  if (/<meta name="robots" content="[^"]*noindex/.test(h) && !p.startsWith('carte/')) continue;   // La Carte: noindex for the engines (no store open yet), a page for the visitor
  const lang = (h.match(/<html[^>]* lang="([a-z]{2})"/) || [])[1] || 'fr';
  const title = text((h.match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || '').replace(/\s*[|·—]\s*(Numidea Labs|نوميديا لابس?)\s*$/, '').trim();
  const line = cut(ent((h.match(/<meta name="description" content="([^"]*)"/) || [])[1] || ''), 96);
  const secs = [];
  for (const m of h.matchAll(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)) {
    const t = cut(text(m[2]), 72);
    if (t && !secs.some((x) => x[1] === t)) secs.push(['#' + m[1], t]);
  }
  rows.push({ p, lang, key: p.replace(/^(en|ar)\//, ''), row: [kind(p), p.replace(/index\.html$/, ''), title, line, secs.slice(0, 24)] });
}
const files = {};
for (const L of LANGS) {
  const mine = new Set(rows.filter((r) => r.lang === L).map((r) => r.key));
  const list = rows.filter((r) => r.lang === L || (!mine.has(r.key) && !rows.some((o) => o.key === r.key && o.lang === L) && (r.p === r.key))).map((r) => r.row);
  files[`jump.${L}.json`] = JSON.stringify(list) + '\n';
}
const shelf = readFileSync(join(ROOT, 'hub/lanterne/index.html'), 'utf8').match(/<script type="application\/json" id="game-data">([\s\S]*?)<\/script>/);
if (!shelf) { console.error('build-jump: no #game-data on hub/lanterne/index.html'); process.exit(1); }
/* the ranks' names as the Librairie's chip says them (lant.ui.game.r.N, in each language), so the chip reads the same */
const G = JSON.parse(shelf[1]);
G.names = Object.fromEntries(LANGS.map((L) => { const D = JSON.parse(readFileSync(join(ROOT, `hub/src/i18n/${L}.json`), 'utf8')).lant.ui.game; return [L, G.ranks.map((r, i) => D.r[String(i + 1)] || '')]; }));
files['game.json'] = JSON.stringify(G) + '\n';

let bad = 0;
if (!CHECK) mkdirSync(OUT, { recursive: true });
for (const [f, s] of Object.entries(files)) {
  const at = join(OUT, f), was = existsSync(at) ? readFileSync(at, 'utf8') : null;
  if (CHECK) { if (was !== s) { console.error(`assets/nav/${f} is out of date: npm run build`); bad++; } }
  else if (was !== s) writeFileSync(at, s);
}
if (CHECK) process.exit(bad ? 1 : 0);
console.log(`jump list: ${Object.entries(files).map(([f, s]) => `${f} ${(s.length / 1024).toFixed(1)} kB`).join(', ')}`);
