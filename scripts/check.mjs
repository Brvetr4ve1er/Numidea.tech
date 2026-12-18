#!/usr/bin/env node
/**
 * Repo invariant check — run before every commit (`npm run check`).
 *
 * Enforces the conventions the site depends on but that break silently. The
 * labels below are the ones on the blocks in the body (cite a check by its
 * label, never by line: blocks merged from other work move the lines):
 *   1. i18n balance   — the three dictionaries (assets/i18n/{fr,en,ar}.js) hold
 *                        the same keys
 *   2. i18n coverage  — every data-i18n* attribute on the language pages resolves
 *                        to a key in each dictionary
 *   3. assets         — every local src/href and every srcset candidate on every
 *                        page exists on disk, each NNNw descriptor the file's width
 *  3b. parallax depths — every data-parallax / data-depth value parses
 *   4. stamp sync     — all ?v= cache-bust stamps are identical across pages
 *   5. client links   — data-client links agree (work card, browser bar, shots, showcase); none on hub/
 *  5b. client logos   — the proof band's logo strip: the four delivered clients only, each
 *                        logo its own file, alt, intrinsic size and mask, linked to its card
 *  5c. client benefits — each project sheet: the client's context and 3-5 benefits
 *                        (fr/en/ar, each with its live page); each client work card: one
 *                        benefit line linked to its sheet; no figures or results anywhere
 *   6. deploy coverage — the published set (scripts/site.mjs DEPLOY) exists, every
 *                        page folder is classified, deployed pages link only to
 *                        deployed files (nothing points into knowledge-base/, scripts/…),
 *                        the sitemap is current, 404.html stages with its JavaScript-off
 *                        links from the site root, and every page names one canonical,
 *                        from its markup or its head script but never both
 *   7. generated pages — scene/index.html and the price guide's three pages equal
 *                        their generators' output (line endings ignored, as in every
 *                        generator comparison), and every page with an inline
 *                        dictionary resolves its keys in fr/en/ar
 *   8. anchors        — every #fragment link lands on an id in its target page, and every
 *                        aria-labelledby/describedby/controls and label for= names one
 *  8b. Supabase switch — the lead store stays off until the legal page, its region and
 *                        an honest form note exist (read by running the switch script)
 *  8c. prices         — tier, maintenance and FAQ figures equal PRICE_MODEL/RETAINER on the
 *                        home and on the price guide; no typed € or $ amount on either;
 *                        the estimator's arithmetic holds
 *  8d. legal gating   — legal/ is published only complete and current; until then nothing
 *                        points at it
 *  8e. baked languages and voices — the text baked into index.html, en/ and ar/
 *                        (text, attributes, title, description, the studio's and the
 *                        FAQ's structured data, the head's language) and the voices
 *                        region equal their generators' output
 *  8f. digits and French typography — Western digits in Arabic; no breakable space
 *                        before ? ! ; : » or after «, nor before % and h
 *  8f-3. web3 vol. 2 names law — every name the nine modules print sits in a stop
 *                        scripts/lib/w3m-names.mjs allows; none of its NEVER list anywhere
 *  8f-4. night cases names law — every lant.enq.* string against scripts/lib/enquetes-names.mjs: chart names on
 *                        the chart's rows only, no never-name, no unlisted Latin word in Arabic
 *  8g. contact and JSON-LD — one contact address everywhere; structured data parses and
 *                        states the page's phone and email
 *  8h. retired claims — copy the owner retired as unsupported does not come back
 *  8i. legacy theme  — classique/ (LEGACY_PAGES): noindex, canonical to the main page, the band both ways, its
 *                        frozen dictionaries agree, and every file it shares with the site is as frozen
 *  15. knowledge base — knowledge-base/ holds nothing from the private vault and no
 *                        machine path
 *  15b. line endings  — .gitattributes pins LF, every binary type is listed there,
 *                        and no tracked text file holds a CR
 *  15c. no runtime dependency — package.json lists tools only (devDependencies)
 *  16. content security policy — every page equals withCsp(page) (scripts/lib/csp.mjs);
 *                        no unhashed inline script, inline handler or javascript: URL;
 *                        both policies stand on scripts/lib/csp-floor.mjs; the hosts'
 *                        header policy (scripts/lib/csp-header.mjs) is current, allows
 *                        every meta of its kind, reports to /api/csp-report; HSTS two
 *                        years + includeSubDomains + preload; .well-known/security.txt
 *  16b. Google tag    — every page (PAGES, not the WorkspaceHQ embeds) carries exactly one
 *                        copy of scripts/lib/gtag.mjs's snippet, container GTM-NM5R2P76, right
 *                        after <head>; run in a sandbox it pushes the consent default with
 *                        everything denied (security_storage aside) and nothing else but
 *                        'js'; no page ever updates consent
 *  17. asset budgets  — every published file under its folder's (or its own) byte
 *                        ceiling, every share card (og.jpg, og-en.jpg, og-ar.jpg…) ≤ 300 kB,
 *                        the whole published set under its total, and no two published
 *                        files alike (licence texts aside)
 *                        ceilings in whole kB (TOTAL tenths of an MB), each note one line
 *  17c. first-load weight — per page: the page, its sheets, scripts and preloads (gzip)
 *                        under its kind's budget (home, price guide, 404, Studio and
 *                        Librairie, other pages)
 *  17b. hub art and motion — every srcset, data-full, data-anim and hub/style.css url()
 *                        file exists; each <img> has alt and width/height = its widest
 *                        file, NNNw = the file's width, one ratio per image; data-w/h =
 *                        the data-full file; nothing in hub/art unused; no
 *                        infinite, no <video loop>; an animated WebP plays a finite number
 *                        of times, ≤ 5 s in all, and only as a data-anim with a
 *                        reduced-motion still
 *  17c. the Studio's sheets — each page that links hub/style.css links exactly its
 *                        pieces (scripts/lib/studio-sheets.mjs), in order, right after
 *                        it; no page shows a class only an unloaded piece styles
 *  18. SEO and structured data — title, 50-160 character descriptions per language,
 *                        og/twitter tags, og:image size, one h1, 404 and embeds noindex,
 *                        robots.txt against the sitemap, hreflang = sitemap, the
 *                        ProfessionalService and WebSite JSON-LD, every JSON-LD site URL
 *                        under BASE
 *
 * Exits non-zero on any failure. No dependencies (git is used when present).
 */
import { readFileSync, existsSync, readdirSync, statSync, lstatSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { join, dirname, normalize, basename, extname, posix } from 'node:path';
import { ROOT, PAGES, EXTRA_PAGES, LEGACY_PAGES, DEPLOY, isDeploySkipped, isDeployPathSkipped, NOT_DEPLOYED, BASE, PAGES_BASE, LANGS, LEGAL_PUBLISHED, LANTERNE_PAGES } from './site.mjs';
import { SCENE_HTML } from './build-scene.mjs';
import { renderSitemap, STATIC_LANG, TARIFS_LANG, HUB_LANG, NOINDEX_PAGES } from './build-sitemap.mjs';
import { renderTarifs } from './build-tarifs.mjs';
import { applyVoices } from './build-voices.mjs';
import { renderLegal, markerRegions } from './build-legal.mjs';
import { LEGAL, missing as legalMissing } from './legal-data.mjs';
import { PIECES, PAGES as SHEET_PAGES, piecesFor } from './lib/studio-sheets.mjs';
import { validate as validateVoices, VOICE_CLIENTS } from './voices-data.mjs';
import { bakeFr, bakeLang } from './build-lang.mjs';
import { GTAG_ID, GTAG_SRC, GTAG_INLINE, GTAG_INLINE_TAG, GTAG_LOADER_TAG } from './lib/gtag.mjs';
import { loadDicts, norm, I18N_FILES } from './lib/i18n.mjs';
import { UI as SCENE_UI, PROJECTS as SCENE_PROJECTS } from './scene-data.mjs';

const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let fail = 0;
const bad = (msg) => { console.error('✗ ' + msg); fail = 1; };
const ok = (msg) => console.log('✓ ' + msg);
// Line endings never count when a committed file is compared with what its
// generator writes: both sides are read the way HTML and XML parsers read
// them, CRLF and a lone CR as LF, and the generator gets the LF text git
// stores. A Windows clone with core.autocrlf=true used to fail the sitemap,
// scene and baked-French comparisons on identical content. Keeping CR out of
// the repository is block 15b's job.
const lf = (s) => s.replace(/\r\n?/g, '\n');
// An image file's pixel size from its header: WebP (VP8X, VP8L and VP8
// bitstreams) and SVG (its root's width/height); [NaN, NaN] for any other
// kind. Read wherever a page states a size the file must have (3, 5b, 17b,
// 18), so every block reads the same bytes the same way.
const fileSize = (f) => {
  const b = readFileSync(join(ROOT, f));
  if (f.endsWith('.svg')) {
    const tag = /<svg\b[^>]*>/.exec(b.toString('utf8'))?.[0] || '';
    return [Number(/\swidth="([\d.]+)"/.exec(tag)?.[1]), Number(/\sheight="([\d.]+)"/.exec(tag)?.[1])];
  }
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return [NaN, NaN];
};
// the candidates of a srcset attribute, each its URL and its descriptor (3, 17b)
const srcset = (s) => (s || '').split(',').map((c) => c.trim()).filter(Boolean).map((c) => { const [u, d] = c.split(/\s+/); return { u, d }; });

/* 1 + 2 — i18n */
// One dictionary per language, assets/i18n/{fr,en,ar}.js (lib/i18n.mjs reads
// them as the page does). app.js keeps the estimator's figures (8c), no text.
const app = read('assets/app.js');
const DICT = loadDicts();
// a key missing from one language would leave that page's node in the
// template's French (bakeLang throws on it, 8e) or, at runtime, untouched
const keyed = Object.fromEntries(LANGS.map((l) => [l, new Set(Object.keys(DICT[l]))]));
const everyKey = [...new Set(LANGS.flatMap((l) => [...keyed[l]]))];
const unbalanced = everyKey.filter((k) => !LANGS.every((l) => keyed[l].has(k)))
  .map((k) => `${k} (${LANGS.filter((l) => keyed[l].has(k)).join('/')} only)`);
unbalanced.length
  ? bad('i18n unbalanced (every key in fr, en and ar): ' + unbalanced.join(', '))
  : ok(`i18n dictionaries balanced (${keyed.fr.size} keys, the same in ${LANGS.join('/')})`);
// every data-i18n* reference on the language pages names a key: the home's
// three (en/ and ar/ are written from index.html, so they carry the same
// ones) and the price guide's three, whose own keys (tarifs.title, desc,
// crumbAria, kicker, h1, lead) are on no other page
const html = read('index.html');
const refs = new Set([...Object.keys(STATIC_LANG), ...Object.keys(TARIFS_LANG)].flatMap((f) => [...read(f).matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)].map((m) => m[1])));
const orphans = [...refs].filter((k) => !LANGS.every((l) => keyed[l].has(k)));
orphans.length ? bad('orphan data-i18n refs: ' + orphans.join(', ')) : ok(`no orphan data-i18n references (${refs.size} keys referenced)`);

/* 3 — assets exist */
// every entry page plus the embedded WorkspaceHQ pages, each resolved from its own folder
// and the legacy theme's frozen pages (classique/, LEGACY_PAGES), which share today's files by path
const pages = Object.fromEntries([...PAGES, ...EXTRA_PAGES, ...LEGACY_PAGES].map((f) => [f, dirname(f)]));
const missing = [], wrongWidth = [];
let nCandidates = 0;
for (const [f, base] of Object.entries(pages)) {
  // strip HTML comments first: commented-out markup (e.g. slots waiting on
  // artwork) references files that legitimately don't exist yet
  const src = read(f).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of src.matchAll(/(?:src|href)="([^"#][^"]*)"/g)) {
    const u = m[1].split('#')[0].split('?')[0];
    if (/^(https?:|mailto:|data:|\/\/)/.test(u) || u === '') continue;
    // template bindings ({{ x }}) and app-internal schemes (model:rocket) in the
    // WorkspaceHQ console are resolved by its runtime, not by the server
    if (u.includes('{{') || /^[a-z][a-z0-9+.-]*:/i.test(u)) continue;
    // An inline script assembling a tag by concatenation ("href=\"' + x + '\"")
    // is code, not a path. Its real targets are checked below from the literals.
    if (u.includes("'")) continue;
    if (!existsSync(join(ROOT, base, u)) && !existsSync(join(ROOT, base, u.replace(/\/$/, '')))) {
      missing.push(`${f} → ${m[1]}`);
    }
  }
  // A srcset names files no src= does: the work cards' 720w
  // previews, the scene's 720w and 416w captures (a phone takes those alone),
  // the hub's cuts. Each candidate is held to the same test, and its NNNw
  // descriptor to the file's own width: a wrong one has the browser pick
  // the wrong file for every screen. 17b reads the hub's again, for its
  // boxes and ratios.
  for (const m of src.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const { u: raw, d } of srcset(m[1])) {
      const u = raw.split('#')[0].split('?')[0];
      if (/^(https?:|data:|\/\/)/.test(u) || u === '' || u.includes('{{') || u.includes("'")) continue;
      nCandidates++;
      if (!existsSync(join(ROOT, base, u))) { missing.push(`${f} → ${raw} (srcset)`); continue; }
      const w = /^(\d+)w$/.exec(d || ''), px = w && fileSize(join(base, u))[0];
      if (w && Number.isFinite(px) && px !== Number(w[1])) wrongWidth.push(`${f}: ${raw} ${d}, but the file is ${px} px wide`);
    }
  }
  // Paths that only exist inside inline scripts: quoted 'assets/...' literals
  // (e.g. NUMIDEA_ENG_CSS) and the preloaded font names, which are listed as
  // bare names and joined onto 'assets/fonts/' + f + '.woff2' at runtime. The
  // literal carries the page's own prefix (en/ and ar/ write ../assets/fonts/:
  // build-lang.mjs), so the names resolve from the folder it names.
  for (const m of src.matchAll(/'((?:\.\.\/)*assets\/[^'?\s]+)/g)) {
    if (m[1].endsWith('/')) continue;                      // a prefix, not a file
    if (!existsSync(join(ROOT, base, m[1]))) missing.push(`${f} → ${m[1]} (script)`);
  }
  const pre = (/((?:\.\.\/)*)assets\/fonts\/' \+ \w+ \+ '\.woff2/.exec(src) || [])[1];
  if (pre !== undefined) {
    for (const m of src.matchAll(/'([a-z0-9]+(?:-[a-z0-9]+)*-(?:latin|arabic|latin-ext))'/g)) {
      if (!existsSync(join(ROOT, base, pre, 'assets/fonts', m[1] + '.woff2'))) missing.push(`${f} → ${pre}assets/fonts/${m[1]}.woff2 (preload)`);
    }
  }
}
missing.length ? bad('missing assets: ' + missing.join(', '))
  : wrongWidth.length ? bad('srcset descriptors: ' + wrongWidth.join('; '))
  : ok(`all local asset references resolve (${nCandidates} srcset candidates, each NNNw its file's width)`);

/* 3b — parallax depths parse. A typo'd data-parallax silently coerces to 0,
   which looks like "the effect just isn't working" and is miserable to find. */
const badDepth = [];
for (const f of ['index.html', 'hub/index.html', 'hub/bible/index.html']) {
  for (const m of read(f).replace(/<!--[\s\S]*?-->/g, '').matchAll(/data-parallax="([^"]*)"/g)) {
    if (!Number.isFinite(parseFloat(m[1])) || parseFloat(m[1]) === 0) badDepth.push(`${f} → "${m[1]}"`);
  }
}
badDepth.length
  ? bad('unparseable data-parallax depths: ' + badDepth.join(', '))
  : ok('parallax depths all parse to a non-zero number');

/* 4 — cache stamps identical everywhere */
const stamps = new Set();
for (const f of Object.keys(pages)) for (const m of read(f).matchAll(/\?v=(\d+)/g)) stamps.add(m[1]);
stamps.size > 1
  ? bad('cache-bust stamps diverge: ' + [...stamps].join(' vs ') + '  (run: npm run bump)')
  : ok(`cache-bust stamp uniform (${[...stamps][0] || 'none'})`);

/* 5 — client links agree everywhere. index.html is the source: every link to
   a client site carries data-client="<slug>" (the work cards and the lines under
   them; the hero's plate carried them too until 2026-11-27). Every link of one
   client must point at the same URL, the card's fake browser bar must name
   that host, scripts/shots.mjs must cover the same clients, the showcase may
   only use those URLs, and the hub (the artist's page) lists none of them. */
const clientHref = {};
const tagDrift = [];
for (const m of html.matchAll(/<a\b[^>]*\bdata-client="([a-z0-9-]+)"[^>]*>/g)) {
  const href = (/\bhref="([^"]+)"/.exec(m[0]) || [])[1];
  if (!href) { tagDrift.push(`${m[1]}: link without href`); continue; }
  if (clientHref[m[1]] && clientHref[m[1]] !== href) tagDrift.push(`${m[1]}: ${clientHref[m[1]]} vs ${href}`);
  clientHref[m[1]] ||= href;
}
for (const art of html.split(/<article\b/).slice(1)) {
  const bar = (/class="browser"[^>]*>(?:<i><\/i>)*<span>([^<]+)<\/span>/.exec(art) || [])[1];
  const link = /<a\b[^>]*\bdata-client="([a-z0-9-]+)"/.exec(art);
  if (bar && link && new URL(clientHref[link[1]]).host !== bar) tagDrift.push(`${link[1]}: browser bar "${bar}" vs ${clientHref[link[1]]}`);
}
const shotClients = new Set([...read('scripts/shots.mjs').matchAll(/client:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]));
const pageClients = new Set(Object.keys(clientHref));
const shotDrift = [...new Set([...shotClients, ...pageClients])].filter((c) => !(shotClients.has(c) && pageClients.has(c)));
const known = new Set(Object.values(clientHref));
const stray = [...read('scripts/scene-data.mjs').matchAll(/url:\s*'(https:[^']+)'/g)].map((m) => m[1]).filter((u) => !known.has(u));
const captureHosts = [...read('scripts/shots.mjs').matchAll(/capture:\s*'https:\/\/([^'/]+)/g)].map((m) => m[1]);
const hub = read('hub/bible/index.html').replace(/<!--[\s\S]*?-->/g, '');
const studio = read('hub/index.html').replace(/<!--[\s\S]*?-->/g, '');
const homeHosts = new Set(Object.values(clientHref).map((u) => new URL(u).host));
const studioStray = [...new Set([...studio.matchAll(/href="https:\/\/([a-z0-9.-]+\.netlify\.app)/g)].map((m) => m[1]))].filter((h) => !homeHosts.has(h));
const onHub = [...new Set([...Object.values(clientHref).map((u) => new URL(u).host), ...captureHosts])].filter((h) => hub.includes(h));
// a sheet's `identity` link (not a `url`: the founder's own design work on his
// Behance, beside the deliverables) is a Behance gallery page
// (https://www.behance.net/gallery/<number>/<SLUG>, the shape links.mjs waives:
// gallery pages answer 403 to a script), and the hub links the Behance profile
// that gallery is shown on, so the sheets never cite design work the founder's
// page does not lead to. Until 56f29c1 the hub's design grid (.covers) showed
// the gallery itself; the character bible that replaced it has no grid
const GALLERY = /^https:\/\/www\.behance\.net\/gallery\/\d+\/[A-Za-z0-9-]+$/;
const behanceProfile = /href="https:\/\/www\.behance\.net\/[A-Za-z0-9_-]+"/.test(hub);
const identityOff = [...read('scripts/scene-data.mjs').matchAll(/identity:\s*\{[^}]*?href:\s*'([^']+)'/g)].map((m) => m[1])
  .filter((u) => !GALLERY.test(u) || !behanceProfile).map((u) => u + (GALLERY.test(u) ? ' (the hub links no Behance profile)' : ' (not a behance.net/gallery/<number>/<slug> page)'));
tagDrift.length ? bad('client links disagree: ' + tagDrift.join('; ')) : ok(`client links agree across the work cards and browser bars (${pageClients.size} clients)`);
shotDrift.length ? bad('scripts/shots.mjs and the page cover different clients: ' + shotDrift.join(', ')) : ok('screenshot pipeline covers exactly the linked clients');
stray.length ? bad('showcase uses URLs the main page does not link: ' + stray.join(', ')) : ok('showcase URLs all linked from the main page');
identityOff.length ? bad("a sheet's identity link is not a Behance gallery the hub leads to: " + identityOff.join(', ')) : ok("every sheet's identity link is a Behance gallery, and the hub links the Behance profile");
onHub.length ? bad("client sites listed on the character bible (a project of the studio, not a client): " + onHub.join(', ')) : ok('the character bible lists no client sites');
studioStray.length ? bad("the Studio links client sites the home does not: " + studioStray.join(', ')) : ok('the Studio links only the home page\'s client sites');

/* 5b — the client logo strip in the proof band ("Ils nous ont confié leur
   site"): exactly the four delivered clients (VOICE_CLIENTS: never the Glaive
   demo or WorkspaceHQ), each logo a file in assets/clients/ with the client's
   name as its alt, width/height equal to the file's own size (the box is
   reserved before the file arrives), the same file as its styles.css
   mask, and a link to that client's own work card. scripts/client-logos.mjs
   takes the files from the live sites. */
const logoErr = [];
const strip = (/<ul class="cl-row">([\s\S]*?)<\/ul>/.exec(html) || [])[1];
const css = read('assets/styles.css');
const seen = [];
if (!strip) logoErr.push('no <ul class="cl-row"> in index.html');
else for (const li of strip.match(/<li>[\s\S]*?<\/li>/g) || []) {
  const slug = (/class="cl cl-([a-z0-9-]+)"/.exec(li) || [])[1];
  const at = (k) => (new RegExp(`\\s${k}="([^"]*)"`).exec(li) || [])[1];
  if (!slug || !Object.hasOwn(VOICE_CLIENTS, slug)) { logoErr.push(`${slug || '?'}: not a delivered client`); continue; }
  seen.push(slug);
  const [href, src, alt] = [at('href'), at('src'), at('alt')];
  if (alt !== VOICE_CLIENTS[slug]) logoErr.push(`${slug}: alt "${alt}" ≠ "${VOICE_CLIENTS[slug]}"`);
  const card = html.split(/<article\b/).slice(1).find((a) => a.startsWith(` id="w-${slug}"`));
  if (href !== `#w-${slug}` || !card || !card.includes(`data-client="${slug}"`)) logoErr.push(`${slug}: must link to its own work card, <article id="w-${slug}"> with data-client="${slug}"`);
  if (!/^assets\/clients\/[a-z0-9-]+\.(svg|webp)$/.test(src || '') || !existsSync(join(ROOT, src))) { logoErr.push(`${slug}: logo file ${src} missing`); continue; }
  const [w, h] = fileSize(src);
  if (Number(at('width')) !== Math.round(w) || Number(at('height')) !== Math.round(h)) logoErr.push(`${slug}: width/height ${at('width')}×${at('height')} ≠ ${src} ${Math.round(w)}×${Math.round(h)}`);
  const masks = [...css.matchAll(new RegExp(`\\.cl-${slug} img\\{[^}]*?mask-image:url\\(([^)]+)\\)`, 'g'))].map((m) => m[1]);
  if (!masks.length || masks.some((m) => 'assets/' + m !== src)) logoErr.push(`${slug}: styles.css mask (${masks.join(', ') || 'none'}) is not ${src}`);
}
const absent = Object.keys(VOICE_CLIENTS).filter((c) => !seen.includes(c));
if (strip && absent.length) logoErr.push('missing: ' + absent.join(', '));
const unused = readdirSync(join(ROOT, 'assets/clients')).filter((f) => !(strip || '').includes(`assets/clients/${f}"`));
if (unused.length) logoErr.push('assets/clients/ files not on the strip: ' + unused.join(', '));
logoErr.length ? bad('client logo strip: ' + logoErr.join('; ')) : ok(`client logo strip: the ${seen.length} delivered clients, each its own file, alt, size and work card`);

/* 5c — what each project gives the client: every project sheet carries the
   client's context and 3-5 benefits in fr/en/ar, each with the live page
   that shows it (`at`); every delivered client's work card carries one
   benefit line (<slug-key>.gain, linked to its sheet's #gv-<slug> when it
   has one, the link named "… — le détail sur la planche" by a visually
   hidden work.gainMore so it says where it goes). Benefits say what someone can now do, never a result: no
   figures at all, no %, no "increased"/"boosted"/"conversion" and the like. */
const gainErr = [];
const RESULT = /[0-9٠-٩۰-۹%]|\b(augment|hausse|boost|doubl|tripl|record|increas|grow|conversion|ranking|classement|r[ée]sultat|result|ROI|leader)|زياد|ارتفاع|ضاعف|نسبة|نتائج|الأول في/i;
const say = (where, s) => { if (typeof s !== 'string' || !s.trim()) gainErr.push(`${where}: empty`); else if (RESULT.test(s)) gainErr.push(`${where}: reads as a metric or result ("${s.match(RESULT)[0]}")`); };
for (const p of SCENE_PROJECTS) {
  for (const l of LANGS) say(`${p.slug} context.${l}`, p.context?.[l]);
  const g = p.gains || [];
  if (g.length < 3 || g.length > 5) gainErr.push(`${p.slug}: ${g.length} benefits (3 to 5)`);
  g.forEach((x, i) => {
    if (!/^\/\S*$/.test(x.at || '')) gainErr.push(`${p.slug} gains[${i}]: \`at\` must be the live page that shows it ("/…")`);
    for (const l of LANGS) say(`${p.slug} gains[${i}].${l}`, x[l]);
  });
}
const sheets = new Set(SCENE_PROJECTS.map((p) => p.slug));
for (const slug of Object.keys(VOICE_CLIENTS)) {
  const card = html.split(/<article\b/).slice(1).find((a) => a.startsWith(` id="w-${slug}"`)) || '';
  // a link: the sentence in its own span, then a visually hidden suffix
  // (work.gainMore) so its name says it opens the sheet; plain text: <p>.
  // The arrow is the stylesheet's (.gain::after); if the markup carries it
  // instead, it is joined to the last word (&nbsp;) and hidden from the name:
  // &nbsp;<span class="arr" aria-hidden="true">→</span>, before the suffix
  const a = /<a class="gain" href="([^"]*)"><span data-i18n="([^"]+)">[^<]*<\/span>(?:&nbsp;<span class="arr" aria-hidden="true">→<\/span>)?<span class="sr-only" data-i18n="work\.gainMore">[^<]*<\/span><\/a>/.exec(card);
  const p = /<p class="gain" data-i18n="([^"]+)">/.exec(card);
  if (!a && !p) { gainErr.push(`${slug}: work card has no benefit line (<a class="gain"><span data-i18n>…</span><span class="sr-only" data-i18n="work.gainMore">…</span></a>, or <p class="gain" data-i18n>)`); continue; }
  const [href, key] = a ? [a[1], a[2]] : [undefined, p[1]];
  const want = sheets.has(slug) ? `scene/#gv-${slug}` : undefined;
  if (href !== want) gainErr.push(`${slug}: benefit line ${want ? 'must link to ' + want : 'has no sheet, so it links nowhere'} (found ${href || 'no link'})`);
  for (const l of LANGS) say(`${key} (${l})`, DICT[l]?.[key]);
}
for (const l of LANGS) say(`work.gainMore (${l})`, DICT[l]?.['work.gainMore']);
gainErr.length ? bad('client benefits: ' + gainErr.join('; '))
  : ok(`client benefits: ${SCENE_PROJECTS.length} sheets with context and 3-5 benefits each, ${Object.keys(VOICE_CLIENTS).length} work cards with a line, no figures or results`);

/* 6 — deploy coverage */
const deployMissing = DEPLOY.filter((e) => !existsSync(join(ROOT, e)));
// every root folder, page or not: a new folder (campaign/, drafts…) must be
// declared published or private before it can reach a deploy by accident
const rootDirs = readdirSync(ROOT).filter((e) => statSync(join(ROOT, e)).isDirectory());
const unclassified = rootDirs.filter((d) => !DEPLOY.includes(d) && !NOT_DEPLOYED.includes(d));
const leaks = [];
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  const src = read(f).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of src.matchAll(/(?:src|href)="([^"#][^"]*)"/g)) {
    const u = m[1].split('#')[0].split('?')[0];
    if (!u || /^(https?:|mailto:|tel:|data:|\/\/)/.test(u) || u.includes('{{') || u.includes("'")) continue;
    const rel = normalize(join(dirname(f), u)).replace(/\\/g, '/').replace(/\/$/, '');
    if (rel === '.' || rel === '') continue;               // the site root is index.html
    const top = rel.split('/')[0];
    if (rel.startsWith('..') || !DEPLOY.includes(top) || isDeploySkipped(basename(rel)) || isDeployPathSkipped(rel)) leaks.push(`${f} → ${m[1]}`);
  }
}
const sitemapLeaks = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => {
  if (!u.startsWith(BASE)) return true;
  // ?lang= alternates are the same published page
  const rel = u.slice(BASE.length).split('?')[0].replace(/\/$/, '');
  return rel !== '' && !DEPLOY.includes(rel.split('/')[0]);
});
const problems = [
  deployMissing.length && 'deploy list names missing paths: ' + deployMissing.join(', '),
  unclassified.length && 'root folders neither deployed nor excluded (add to scripts/site.mjs): ' + unclassified.join(', '),
  leaks.length && 'deployed pages link to files that are not published: ' + leaks.join(', '),
  sitemapLeaks.length && 'sitemap lists unpublished URLs: ' + sitemapLeaks.join(', '),
].filter(Boolean);
// absolute links to this site (og:image, canonical, hreflang) are deploy links too
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  for (const m of read(f).matchAll(new RegExp('"' + BASE.replace(/[.]/g, '\\.') + '([^"?#]*)', 'g'))) {
    const rel = m[1].replace(/\/$/, '') || 'index.html';
    const file = existsSync(join(ROOT, rel)) && statSync(join(ROOT, rel)).isDirectory() ? join(rel, 'index.html') : rel;
    if (!existsSync(join(ROOT, file)) || !DEPLOY.includes(rel.split('/')[0])) problems.push(`${f} names ${BASE}${m[1]}, which is not published`);
  }
}
if (lf(read('sitemap.xml')) !== lf(renderSitemap())) problems.push('sitemap.xml is stale (run: npm run build)');
// the jump list's index and the chip's game data (scripts/build-jump.mjs, 2026-12-05): written from the built pages
try { execFileSync(process.execPath, [join(ROOT, 'scripts/build-jump.mjs'), '--check'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { problems.push('assets/nav/ is stale: ' + String(e.stderr || e.message).trim() + ' (run: npm run build)'); }
// the chat's knowledge pack (scripts/build-chat-kb.mjs, 2026-12-06): the site's own text, as Yasser reads it
try { execFileSync(process.execPath, [join(ROOT, 'scripts/build-chat-kb.mjs'), '--check'], { stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { problems.push('api/_kb.js is stale: ' + String(e.stderr || e.message).trim() + ' (run: npm run build)'); }
problems.length ? problems.forEach(bad) : ok(`deploy set covers every page and link (${DEPLOY.length} entries); sitemap current`);
// 404.html is served at any depth. Staging gives the published copy its
// JavaScript-off links (the <noscript> copy, the home links) from the site
// root (scripts/lib/stage-404.mjs): that must still find what it rewrites,
// leave nothing relative outside the scripts, and change no script, or the
// CSP hashes would stop matching on the host.
{
  const { stage404 } = await import('./lib/stage-404.mjs');
  const { scripts } = await import('./lib/csp.mjs');
  const src = read('404.html'), code = (h) => scripts(h).map((x) => x.text).join('\0');
  const markup = (h) => h.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  const errs = [];
  for (const root of [...new Set([new URL(PAGES_BASE).pathname, new URL(BASE).pathname, '/'])]) {
    let out;
    try { out = stage404(src, root); } catch (e) { errs.push(e.message); continue; }
    if (code(out) !== code(src)) errs.push(`staging for ${root} changes an inline script`);
    const rel = [...markup(out).matchAll(/\bhref="(?!https?:|\/|#|mailto:)([^"]*)"/g)].map((m) => m[1]);
    if (rel.length) errs.push(`staged for ${root}, 404.html still has relative links: ${rel.join(', ')}`);
  }
  errs.length ? bad('404.html staging: ' + errs.join('; '))
    : ok(`404.html stages with its JavaScript-off links from the site root (${new URL(PAGES_BASE).pathname} on the Pages mirror, / on Vercel and Netlify)`);
}
// One canonical per page, from one place. A page whose language follows
// ?lang= (its head script reads it: index.html, which sends ?lang= to the
// language's page, scene/ and legal/, which switch in place) sets its
// canonical in that script, because each language version names itself
// (?lang=en is its own URL; index.html's canon() resolves a language through
// its hreflang alternates, so BASE/en/ for en); a static <link
// rel="canonical"> back in their markup would give them two, the static one
// naming the French page on every language view, and search engines then
// fold the versions together. A page that is one language (its head script
// reads no ?lang=: en/, ar/, written static by build-lang.mjs, hub/,
// workspacehq/) carries a static one naming itself, read without scripts.
// The Studio's pages and the Librairie's are one language each since
// 2026-11-28 (hub/…, en/hub/…, ar/hub/…, HUB_LANG): their head script reads
// ?lang= only to send an old address to its page, so they are held as
// one-language pages. 404.html has none.
const canonErr = [];
let canonStatic = 0, canonScripted = 0;
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  const src = read(f).replace(/<!--[\s\S]*?-->/g, '');
  const inline = [...src.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join('\n');
  const scripted = /\.rel\s*=\s*(['"])canonical\1|setAttribute\(\s*(['"])rel\2\s*,\s*(['"])canonical\3/.test(inline) ? 1 : 0;
  const links = src.replace(/<script\b[\s\S]*?<\/script>/gi, '').match(/<link\b[^>]*\brel\s*=\s*["']?[^"'>]*\bcanonical\b[^>]*>/gi) || [];
  // the old manual (hub/manuel.html) is a noindex stub that forwards to the Librairie since 2026-11-21: like 404.html, it names none
  const want = f === '404.html' || f === 'hub/manuel.html' ? 0 : 1, self = BASE + (HUB_LANG[f] ? f.replace(/(^|\/)index\.html$/, '$1') : dirname(f) === '.' ? '' : dirname(f) + '/');
  // a legacy theme page (classique/) names its main page, the one search should keep (it is noindex)
  const own = LEGACY_PAGES.includes(f) ? self.replace(BASE + 'classique/', BASE) : self;
  // a page with language versions (hreflang alternates) whose head script
  // reads ?lang= must name itself from that script, whatever else changes: a
  // static canonical alone would name the French page on every ?lang= view.
  // One that reads no ?lang= is one language: it needs the static one.
  const multi = /<link\b[^>]*\bhreflang\s*=/i.test(src);
  const readsLang = !HUB_LANG[f] && /get\((['"])lang\1\)|[?&]lang=/.test(inline);
  if (multi && readsLang && !scripted) canonErr.push(`${f} has language versions and reads ?lang=, but its head script sets no canonical`);
  if (multi && !readsLang && !links.length) canonErr.push(`${f} has language versions and reads no ?lang= (it is one language): it needs a static canonical naming itself`);
  if (multi && readsLang && links.length) canonErr.push(`${f} has language versions, reads ?lang= and has a static canonical (remove the <link>)`);
  else if (scripted && links.length) canonErr.push(`${f} has a static canonical and sets one in its head script (remove the <link>)`);
  else if (links.length + scripted !== want) canonErr.push(`${f} names ${links.length + scripted} canonical URLs (want ${want})`);
  for (const l of links) {
    const href = (/\bhref\s*=\s*["']?([^"'\s>]+)/.exec(l) || [])[1];
    if (href !== own) canonErr.push(`${f}: static canonical ${href} is not ${own === self ? "the page's own URL" : 'its main page'} ${own}`);
  }
  canonStatic += links.length; canonScripted += scripted;
}
canonErr.length ? bad('canonical: ' + canonErr.join('; '))
  : ok(`one canonical per page (${canonStatic} static, ${canonScripted} set by the head script where it reads ?lang=, none on 404.html)`);

/* 7 — generated pages */
lf(read('scene/index.html')) === lf(SCENE_HTML)
  ? ok('scene/index.html matches scripts/build-scene.mjs')
  : bad('scene/index.html differs from its generator (edit scripts/scene-data.mjs, then npm run scene)');
// the price guide: each language's page equals its generator's render of the
// committed index.html (the tiers, the estimator and the chrome come from
// it) and that language's dictionary, so a home edit or a tarifs.* change
// without the build cannot ship an older guide
const guideStale = [];
for (const [f, l] of Object.entries(TARIFS_LANG)) {
  try { if (lf(read(f)) !== lf(renderTarifs(l, lf(html), DICT))) guideStale.push(`${f} differs`); }
  catch (e) { guideStale.push(`${f}: ${e.message}`); }
}
guideStale.length ? bad('price guide: ' + guideStale.join('; ') + ' (edit index.html, the dictionaries or scripts/build-tarifs.mjs, then npm run build)')
  : ok('tarifs/, en/tarifs/ and ar/tarifs/ match scripts/build-tarifs.mjs');
const dictGaps = [];
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  const src = read(f);
  const m = /<script type="application\/json" id="i18n">([\s\S]*?)<\/script>/.exec(src);
  if (!m) continue;
  let dict; try { dict = JSON.parse(m[1]); } catch (e) { dictGaps.push(`${f}: dictionary is not valid JSON`); continue; }
  for (const r of src.matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)) {
    for (const l of LANGS) if (!dict[l] || dict[l][r[1]] == null) dictGaps.push(`${f}: ${r[1]} missing in ${l}`);
  }
}
dictGaps.length ? bad('inline dictionaries incomplete: ' + [...new Set(dictGaps)].join(', ')) : ok('inline dictionaries cover every key in fr/en/ar');

/* 8 — anchors (8b-8h follow: the Supabase switch, prices, legal gating, baked
   French and voices, digits and typography, contact and JSON-LD, retired claims) */
const ids = (f) => new Set([...read(f).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const deadAnchors = [];
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  const src = read(f).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of src.matchAll(/\bhref="([^"]*)#([^"/]+)"/g)) {
    const [, path, frag] = m;
    if (/^(https?:|mailto:|\/\/)/.test(path) || path.includes("'") || frag.includes("'")) continue;
    let target = path ? normalize(join(dirname(f), path)).replace(/\\/g, '/') : f;
    if (target === '.' || target.endsWith('/') || existsSync(join(ROOT, target)) && statSync(join(ROOT, target)).isDirectory()) target = join(target, 'index.html').replace(/\\/g, '/');
    if (!existsSync(join(ROOT, target))) continue;            // check 3 reports missing files
    if (!ids(target).has(frag)) deadAnchors.push(`${f} → ${m[1]}#${frag}`);
  }
}
deadAnchors.length ? bad('links to ids that do not exist: ' + deadAnchors.join(', ')) : ok('every #fragment link lands on an id');
// id references inside a page (a dangling aria-labelledby names nothing)
const deadRefs = [];
for (const f of [...PAGES, ...LEGACY_PAGES]) {
  const src = read(f).replace(/<!--[\s\S]*?-->/g, ''), own = ids(f);
  for (const m of src.matchAll(/\b(aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g)) {
    for (const id of m[2].split(/\s+/)) if (id && !id.includes("'") && !own.has(id)) deadRefs.push(`${f}: ${m[1]}="${id}"`);
  }
}
/* 8b — Supabase switch */
// The form note promises the site keeps nothing. Turning the Supabase lead
// store on breaks that promise: it needs the published legal page, the store's
// region in scripts/legal-data.mjs, and new form.note copy in every language
// and in the French baked into index.html. Whether it is on is decided the way
// the browser decides it: the inline script that sets the two values is run
// in a sandbox with a bare window, and either value being truthy counts as on
// (app.js needs both; the guard is stricter). A script that cannot run counts
// as on too: fail safe.
let supaOn = false;
{
  const cfg = [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => m[1]).filter((t) => /NUMIDEA_SUPABASE_(URL|KEY)/.test(t));
  for (const code of cfg) {
    const win = {};
    try { runInNewContext(code, { window: win }, { timeout: 200 }); }
    catch (e) { supaOn = true; continue; }
    if (win.NUMIDEA_SUPABASE_URL || win.NUMIDEA_SUPABASE_KEY) supaOn = true;
  }
}
if (supaOn) {
  const KEEPS_NOTHING = /ne conserve pas|does not keep|keeps nothing|لا يحتفظ|لا يحفظ/;
  const notes = ['fr', 'en', 'ar'].map((l) => DICT[l]['form.note'] || '');
  notes.push((/data-i18n="form\.note">([^<]*)</.exec(html) || [])[1] || '');
  if (!LEGAL_PUBLISHED || !LEGAL.privacy.supabaseRegion || notes.some((n) => KEEPS_NOTHING.test(n)))
    bad('the Supabase lead store is on: publish legal/, set privacy.supabaseRegion in scripts/legal-data.mjs, and rewrite form.note in fr, en and ar');
  else ok('Supabase store on, with the legal page, its region and an honest form note');
} else ok('form store off; form.note ("the site keeps nothing") holds');
/* 8c — prices */
// Prices have one source. The tier cards and the maintenance line carry their
// dinar figures in the markup (scripts off); they must equal PRICE_MODEL and
// RETAINER in app.js, and no € or $ amount may be typed into the page: the
// converted views are computed at runtime from the same numbers. Two pages
// carry them: the home, the source, and the price guide, which copies them
// from index.html's SLOT (build-tarifs.mjs: block 7 holds the guide to its
// generator and 8e en/ and ar/ to theirs, so each page's French is enough).
// Each page's own prices run from the tiers to where its own figures end:
// the home's at the estimator's end marker, the guide's where the market
// comparison starts, which quotes other markets on purpose.
const priceErr = [];
const digits = (x) => Number(String(x).replace(/\D/g, ''));
const base = (key) => { const m = new RegExp(key + ":\\s*\\{\\s*base:\\s*\\[(\\d+),\\s*(\\d+)\\]").exec(app); return m && [Number(m[1]), Number(m[2])]; };
const ret = (/RETAINER = \[(\d+), (\d+)\]/.exec(app) || []).slice(1).map(Number);
// the legacy theme's home and guide (classique/) quote the same figures: a price change that leaves them behind fails here
const PRICED = { 'index.html': '<!-- /SLOT:estimator -->', 'tarifs/index.html': '<div class="market"', 'classique/index.html': '<!-- /SLOT:estimator -->', 'classique/tarifs/index.html': '<div class="market"' };
for (const [f, end] of Object.entries(PRICED)) {
  const src = f === 'index.html' ? html : read(f);
  let tiers = 0;
  for (const m of src.matchAll(/<p class="t-range" data-tier="([a-z]+)"><b>([^<]+)<\/b>/g)) {
    const want = base(m[1]); const got = m[2].split('–').map(digits);
    tiers++;
    if (!want || got[0] !== want[0] || got[1] !== want[1]) priceErr.push(`${f} tier ${m[1]}: markup ${m[2]} vs PRICE_MODEL ${want}`);
  }
  if (!tiers) priceErr.push(`${f}: no tier card with a data-tier range`);
  const retHtml = (/<b id="pr-ret">([^<]+)<\/b>/.exec(src) || [])[1] || '';
  if (retHtml.split('–').map(digits).join() !== ret.join()) priceErr.push(`${f} maintenance: markup ${retHtml} vs RETAINER ${ret}`);
  if ((src.match(/class="t-range"/g) || []).length !== (src.match(/class="t-range" data-tier=/g) || []).length) priceErr.push(`${f}: a tier range without data-tier is not converted`);
  const from = src.indexOf('<div class="tiers">'), to = from < 0 ? -1 : src.indexOf(end, from);
  if (from < 0 || to < 0) { priceErr.push(`${f}: could not find the region from the tiers to ${end}`); continue; }
  const typed = [...src.slice(from, to).replace(/<!--[\s\S]*?-->/g, '').matchAll(/(?:€|\$)\s?\d[\d\s  .,]*|\d[\d  .,]*\s?(?:€|\$)/g)]
    .map((m) => m[0]).filter((x) => !/^\$\{/.test(x));
  if (typed.length) priceErr.push(`hard-coded €/$ amounts in ${f}: ` + typed.slice(0, 5).join(' | '));
}
// The FAQ's "what does it cost?" answer quotes the Essentiel floor in every
// language, written so it cannot wrap apart (French once had no figure while
// English and Arabic did).
{
  const floor = (base('vitrine') || [])[0];
  const group = (n, sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  const want = { fr: `${group(floor, ' ')} DA`, en: `${group(floor, ',')} DZD`, ar: `${group(floor, ' ')} دج` };
  for (const [lang, w] of Object.entries(want))
    if (!String((DICT[lang] || {})['faq2.a'] || '').includes(w)) priceErr.push(`faq2.a (${lang}) does not quote the starting price as "${w}"`);
}
// The estimator's arithmetic (ESTIMATE in app.js, a pure block) is tested on
// every size, option set and pace: a quote is a real range, a Vitrine is never
// quoted above the Studio tier for the same pages, and no tier charges for an
// option it includes.
{
  const at = app.indexOf('  var ESTIMATE = (function () {');
  const end = at < 0 ? -1 : app.indexOf('\n  })();', at);
  if (at < 0 || end < 0) priceErr.push('could not find the ESTIMATE block in app.js');
  else {
    const E = new Function(`${app.slice(at, end + 7)}\nreturn ESTIMATE;`)();
    const keys = Object.keys(E.PRICE_OPTS), subsets = [];
    for (let m = 0; m < 1 << keys.length; m++) subsets.push(keys.filter((_, b) => m >> b & 1));
    const bad = [];
    for (const [key, M] of Object.entries(E.PRICE_MODEL)) {
      for (let n = M.min; n <= M.max; n += M.step) for (const o of subsets) for (const rush of [false, true]) {
        const q = E.quote(key, n, o, rush);
        if (!(q.lo > 0 && q.lo <= q.hi && q.wLo >= 1 && q.wLo <= q.wHi)) bad.push(`${key} n=${n} [${o}] ${rush ? 'rush' : ''}: ${q.lo}-${q.hi}, ${q.wLo}-${q.wHi} wk`);
        // the receipt adds up: the total is the exact sum of its lines, bound by bound, in whole thousands
        const sum = (f) => q.lines.reduce((a, l) => a + l[f], 0);
        if (sum('lo') !== q.lo || sum('hi') !== q.hi || q.lo % 1000 || q.hi % 1000) bad.push(`${key} n=${n} [${o}] ${rush ? 'rush' : ''}: the lines add up to ${sum('lo')}-${sum('hi')}, the total says ${q.lo}-${q.hi}`);
        // never above what the tier itself adds up to (the rush line is a quarter of the subtotal, to the thousand)
        const t = E.tally(key, n, o), k = rush && !M.noRush ? E.RUSH_PRICE : 1;
        if (q.lo > Math.round(t.lo * k / 1000) * 1000 || q.hi > Math.round(t.hi * k / 1000) * 1000) bad.push(`${key} n=${n} [${o}] ${rush ? 'rush' : ''} above its own sum`);
        // no dead control: one more step of size prints a different receipt, and never a cheaper or a faster one
        if (n + M.step <= M.max) {
          const up = E.quote(key, n + M.step, o, rush);
          if (JSON.stringify(up.lines) === JSON.stringify(q.lines) && n >= M.base_u) bad.push(`${key} n=${n} [${o}]: a step of size changes nothing`);
          if (up.lo < q.lo || up.hi < q.hi || up.wHi < q.wHi) bad.push(`${key} n=${n} [${o}]: a bigger size is quoted lower`);
        }
        // every ticked option is a line (charged, or shown as included)
        if (q.lines.filter((l) => l.k === 'opt').length !== o.filter((x) => E.applies(x, key)).length) bad.push(`${key} n=${n} [${o}]: an option that applies has no line, or one that does not is charged`);
        // a bundle is a line worth exactly its saving, and only when its options and size are there
        if (M.kit) { const due = n >= M.kit.n && M.kit.needs.every((x) => o.includes(x)), got = q.lines.filter((l) => l.k === 'kit'); if (got.length !== (due ? 1 : 0) || (due && (got[0].lo !== -M.kit.off || got[0].hi !== -M.kit.off))) bad.push(`${key} n=${n} [${o}]: the bundle line is wrong`); }
        if (M.noRush && q.lines.some((l) => l.k === 'rush')) bad.push(`${key} n=${n}: a type that is not rushed has a rush line`);
        if (key === 'vitrine') {
          const s = E.quote('surmesure', n, o, rush);
          if (q.lo > s.lo || q.hi > s.hi || q.wHi > s.wHi) bad.push(`vitrine n=${n} [${o}] ${rush ? 'rush' : ''} above Studio (${q.lo}-${q.hi} vs ${s.lo}-${s.hi})`);
        }
        const incl = M.incl || [];
        if (incl.length) {
          const without = E.quote(key, n, o.filter((x) => !incl.includes(x)), rush);
          if (without.lo !== q.lo || without.hi !== q.hi) bad.push(`${key} charges for an included option [${o}]`);
        }
      }
    }
    if (bad.length) priceErr.push(`estimator: ${bad.length} bad quotes, e.g. ` + bad.slice(0, 3).join('; '));
  }
}
// The Studio carries a port of that arithmetic (hub/app.js section 6, fed by
// #hub-prices, which build-hub.mjs copies from the home's model). It must not
// drift: the same quote over every type, size, option set and pace, and the
// copied model must be the home's.
{
  const hubApp = read('hub/app.js'), hubHtml = read('hub/index.html');
  const from = hubApp.indexOf('var M = P.model, O = P.opts;');
  const qAt = hubApp.indexOf('var quote = function', from);
  const to = qAt < 0 ? -1 : hubApp.indexOf('\n      return q;\n    };', qAt);
  const priceJson = /<script type="application\/json" id="hub-prices">([\s\S]*?)<\/script>/.exec(hubHtml);
  const at = app.indexOf('  var ESTIMATE = (function () {');
  const end = at < 0 ? -1 : app.indexOf('\n  })();', at);
  if (from < 0 || to < 0 || !priceJson || end < 0) priceErr.push('Studio estimator: could not find hub/app.js section 6 (var M = P.model … var quote) or #hub-prices');
  else {
    const P = JSON.parse(priceJson[1].replace(/\\u003c/g, '<'));
    const H = new Function('P', `${hubApp.slice(from, to + '\n      return q;\n    };'.length)}\nreturn { quote: quote };`)(P);
    const E = new Function(`${app.slice(at, end + 7)}\nreturn ESTIMATE;`)();
    const drift = [];
    if (JSON.stringify(P.model) !== JSON.stringify(Object.fromEntries(Object.entries(E.PRICE_MODEL).map(([k, m]) => [k, Object.fromEntries(Object.keys(P.model[k] || {}).map((f) => [f, f === 'u' ? m.u.replace(/^price\./, '') : m[f]]))]))))
      drift.push('#hub-prices model differs from assets/app.js PRICE_MODEL');
    // la carte's approved figures and lead times (2026-11-21): the page's copy is assets/app.js's DESIGN
    if (JSON.stringify(P.design) !== JSON.stringify(E.DESIGN)) drift.push('#hub-prices design differs from assets/app.js DESIGN');
    const optKeys = Object.keys(E.PRICE_OPTS);
    if (!optKeys.every((o) => P.opts[o] && JSON.stringify(P.opts[o].add) === JSON.stringify(E.PRICE_OPTS[o].add) && JSON.stringify(P.opts[o].weeks) === JSON.stringify(E.PRICE_OPTS[o].weeks))) drift.push('#hub-prices options differ from assets/app.js PRICE_OPTS');
    const rw = Number((/RUSH_WEEKS = ([\d.]+);/.exec(app) || [])[1]);
    if (P.rush[0] !== E.RUSH_PRICE || P.rush[1] !== rw) drift.push(`#hub-prices rush ${P.rush} differs from ${E.RUSH_PRICE}, ${rw}`);
    const subsets = [];
    for (let m = 0; m < 1 << optKeys.length; m++) subsets.push(optKeys.filter((_, b) => m >> b & 1));
    let n = 0;
    for (const [key, M] of Object.entries(E.PRICE_MODEL))
      for (let u = M.min; u <= M.max; u += M.step) for (const o of subsets) for (const rush of [false, true]) {
        const a = E.quote(key, u, o, rush), b = H.quote(key, u, o, rush);
        n++;
        if (a.lo !== b.lo || a.hi !== b.hi || a.wLo !== b.wLo || a.wHi !== b.wHi || JSON.stringify(a.lines) !== JSON.stringify(b.lines)) drift.push(`${key} n=${u} [${o}] ${rush ? 'rush ' : ''}home ${a.lo}-${a.hi} ${a.wLo}-${a.wHi} wk, Studio ${b.lo}-${b.hi} ${b.wLo}-${b.wHi} wk`);
      }
    drift.length ? priceErr.push(`Studio estimator drifts from the home's: ${drift.length} differences, e.g. ` + drift.slice(0, 3).join('; '))
      : ok(`the Studio's estimator port quotes what the home does over ${n} type, size, option and pace combinations`);
  }
}
// La carte (hub/index.html #carte, 2026-11-21, scripts/lib/carte.mjs): no figure of it is typed. Each one the build
// wrote carries its hook, data-price="<kind>:<what>" (several joined by "|") with data-lo/data-hi: pm:<type>:<n>:<opts>
// (quote()), opt:<k>, unit:<k>, base:<k> (the estimator's model), design:<path> (DESIGN, the owner's approved figures
// of 2026-11-21) or calc:<rule>. Every hook is read again here from assets/app.js and must equal it, and the printed
// text must hold its low figure; every tag equals its card's ★ tier; a bundle's « à la carte » line is the exact sum
// of its three lines, its price is below that sum, and its saving is that sum's low end minus its price.
{
  const hubHtml = read('hub/index.html');
  const from = hubHtml.indexOf('<section class="st-carte crt" id="carte"'), to = hubHtml.indexOf('</section>\n', hubHtml.lastIndexOf('class="crt__src"'));
  const at = app.indexOf('  var ESTIMATE = (function () {'), end = at < 0 ? -1 : app.indexOf('\n  })();', at);
  if (from < 0 || to < 0 || end < 0) priceErr.push('la carte: could not find #carte in hub/index.html or ESTIMATE in app.js');
  else {
    const E = new Function(`${app.slice(at, end + 7)}\nreturn ESTIMATE;`)(), DZ = E.DESIGN || {};
    const carte = hubHtml.slice(from, to), cErr = [];
    const pairOf = (v) => (Array.isArray(v) ? v : [v, v]);
    const dget = (p) => p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), DZ);
    const fm = Object.fromEntries([...carte.matchAll(/<article class="fm" aria-labelledby="fm-([a-z]+)-h">([\s\S]*?)<\/article>/g)].map((m) => [m[1], m[2]]));
    // (a figure cell takes its direction from its text since 2026-11-22: Arabic reads « دج » after the figures, as on the tag)
    const fmSum = (id) => [...(fm[id] || '').matchAll(/<tr><td[^>]*>[^<]*<\/td><td><bdi(?: dir="ltr")? data-price="[^"]+" data-lo="(\d+)" data-hi="(\d+)"/g)].reduce((s, m) => [s[0] + +m[1], s[1] + +m[2]], [0, 0]);
    const CALC = {
      'identite-minus-signature': () => pairOf(E.PRICE_MODEL.identite.base[0] - (DZ.logo || {}).signature),
      'mois-saving': () => pairOf(3 * (DZ.mois || {}).mois - (DZ.mois || {}).trimestre),
    };
    const read1 = (h) => {
      const [kind, a, n, o] = h.split(':');
      if (kind === 'pm') { const q = E.quote(a, Number(n), o ? o.split('+') : [], false); return [q.lo, q.hi]; }
      if (kind === 'opt') return E.PRICE_OPTS[a] && E.PRICE_OPTS[a].add;
      if (kind === 'unit') return E.PRICE_MODEL[a] && E.PRICE_MODEL[a].unit;
      if (kind === 'base') return E.PRICE_MODEL[a] && E.PRICE_MODEL[a].base;
      if (kind === 'design') { const v = dget(a); return v == null ? null : pairOf(v); }
      if (kind === 'calc') { const f = /^([a-z]+)-saving$/.exec(a); if (f && fm[f[1]]) { const p = /data-price="design:([^"]+)" data-lo="(\d+)"/.exec(fm[f[1]]); return p ? pairOf(fmSum(f[1])[0] - dget(p[1])[0]) : null; } return CALC[a] ? CALC[a]() : null; }
      return null;
    };
    let nHooks = 0;
    for (const m of carte.matchAll(/<([a-z]+)\b[^>]*?\sdata-price="([^"]+)" data-lo="([\d|]+)" data-hi="([\d|]+)"[^>]*>([^<]*)/g)) {
      const [, , hs, los, his, text] = m, H = hs.split('|'), LO = los.split('|').map(Number), HI = his.split('|').map(Number), dig = text.replace(/\D/g, '');
      H.forEach((h, i) => {
        nHooks++;
        const want = read1(h);
        if (!want) { cErr.push(`${h}: not in assets/app.js`); return; }
        if (want[0] !== LO[i] || want[1] !== HI[i]) cErr.push(`${h}: markup ${LO[i]}–${HI[i]}, model ${want[0]}–${want[1]}`);
        const k = /^(\d+)k$/.exec(text.trim());
        if (k ? Math.round(want[0] / 1000) !== Number(k[1]) : !dig.includes(String(want[0]))) cErr.push(`${h}: the text "${text.trim().slice(0, 40)}" does not print ${want[0]}`);
      });
    }
    for (const c of carte.split('<article class="cc').slice(1)) {
      const id = (/id="(carte-[a-z]+)"/.exec(c) || [, 'build'])[1];
      const tag = /class="tag__f"><bdi dir="ltr" data-price="([^"]+)"/.exec(c), lead = /<tr class="is-lead">[\s\S]*?data-price="([^"]+)"/.exec(c);
      if (/cc--blanche/.test(c.slice(0, 30))) continue;
      if (!tag || !lead || tag[1] !== lead[1]) cErr.push(`${id}: the tag (${tag && tag[1]}) is not the ★ tier (${lead && lead[1]})`);
    }
    for (const [id, f] of Object.entries(fm)) {
      const [sLo, sHi] = fmSum(id), sum = /data-sum="[^"]+" data-lo="(\d+)" data-hi="(\d+)"[^>]*>([^<]*)/.exec(f), price = /data-price="(design:[^"]+)"/.exec(f);
      if (!sum || +sum[1] !== sLo || +sum[2] !== sHi || !sum[3].replace(/\D/g, '').includes(String(sLo))) cErr.push(`bundle ${id}: « à la carte » ${sum && sum[1]}–${sum && sum[2]}, its lines add up to ${sLo}–${sHi}`);
      const p = price && read1(price[1]);
      if (!p || !(p[0] < sLo && p[1] < sHi)) cErr.push(`bundle ${id}: its price ${p} is not below its lines' sum ${sLo}–${sHi}`);
    }
    if (nHooks < 80) cErr.push(`only ${nHooks} hooked figures in #carte (a card lost its hooks?)`);
    if (/BROUILLON|draft:/i.test(carte)) cErr.push('a « BROUILLON » tag or a draft: hook is still in #carte (every figure is approved)');
    if (cErr.length) priceErr.push(`la carte: ${cErr.length} problems, e.g. ` + cErr.slice(0, 4).join('; '));
    else ok(`la carte: ${nHooks} figures equal assets/app.js (PRICE_MODEL, PRICE_OPTS, quote(), DESIGN), every tag is its ★ tier, the bundles add up`);
  }
}
priceErr.length ? bad('prices drift from PRICE_MODEL: ' + priceErr.join('; ')) : ok('tier, maintenance and FAQ figures equal PRICE_MODEL/RETAINER on the home and the price guide; no typed €/$ amounts on either; estimator sound on every size, option set and pace, every receipt adding up line by line');
/* 8d — legal gating */
// Legal notice + privacy: published only when complete. While legal/ does not
// exist, nothing may point at it (comments included) and the two link regions
// in index.html stay empty; once it exists, every owner field must be filled,
// the page must equal fresh generator output and both links must be in place.
const legalErr = [];
const regions = (published) => { try { return lf(markerRegions(lf(html), published)); } catch (e) { legalErr.push(e.message); return lf(html); } };
if (!LEGAL_PUBLISHED) {
  for (const f of PAGES) if (/["'(=](?:\.\.\/|\.\/)?legal\//.test(read(f))) legalErr.push(`${f} points at legal/, which is not published`);
  if (regions(false) !== lf(html)) legalErr.push('index.html legal link regions must stay empty until legal/ is published');
} else {
  const gaps = legalMissing(LEGAL);
  if (gaps.length) legalErr.push('legal/ exists but scripts/legal-data.mjs still misses ' + gaps.join(', '));
  else if (lf(read('legal/index.html')) !== lf(renderLegal(LEGAL))) legalErr.push('legal/index.html differs from scripts/build-legal.mjs (run: npm run build)');
  if (regions(true) !== lf(html)) legalErr.push('index.html lacks the legal and privacy links (run: npm run build)');
  for (const h of ['legal/#mentions', 'legal/#confidentialite'])
    if (!html.includes(`href="${h}"`)) legalErr.push(`index.html has no link to ${h}`);
}
legalErr.length ? bad('legal page: ' + legalErr.join('; '))
  : ok(LEGAL_PUBLISHED ? 'legal page complete, current and linked' : 'legal page unpublished and nothing points at it');
/* 8e — baked languages and voices */
// The French baked into index.html (text, translated attributes, title,
// description, FAQ structured data) equals I18N.fr: app.js re-applies the
// dictionary on load, so any drift shows as copy changing after paint, and
// no-JS readers and the FAQ rich result would read an older offer. en/ and
// ar/ are index.html written in their language by the same generator
// (bakeLang: their head, paths and CSP included), so each must equal that
// bake of the committed template: a template edit without the build would
// otherwise ship an older page in two languages.
let frStale = '';
try { frStale = lf(bakeFr(lf(html), DICT.fr)) !== lf(html) ? 'differs' : ''; } catch (e) { frStale = e.message; }
frStale ? bad('index.html French: ' + (frStale === 'differs' ? 'differs from I18N.fr (run: npm run build)' : frStale))
  : ok("index.html French, its FAQ structured data and the studio's JSON-LD description equal I18N.fr");
const langStale = [];
for (const [file, l] of Object.entries(STATIC_LANG).filter(([f]) => f !== 'index.html')) {
  try { if (lf(bakeLang(lf(html), l, DICT[l])) !== lf(read(file))) langStale.push(`${file} differs from index.html baked with I18N.${l}`); }
  catch (e) { langStale.push(`${file}: ${e.message}`); }
}
langStale.length ? bad('language pages: ' + langStale.join('; ') + ' (run: npm run build)')
  : ok('en/ and ar/ equal index.html baked with I18N.en and I18N.ar (scripts/build-lang.mjs)');
// 2026-11-27 (owner): each language's Réalisations open on its lead card, the
// first card and the only proj--lead: Nomara on the Arabic page (an Arabic-
// language site, as its hero plate opened before the hero left), Bordj Steel
// on the French and English ones (build-lang.mjs WORK_ORDER)
{
  const LEAD = { 'index.html': 'bordjsteel', 'en/index.html': 'bordjsteel', 'ar/index.html': 'nomara' };
  const wrong = Object.entries(LEAD).filter(([f, c]) => {
    const cards = [...read(f).matchAll(/<article id="w-([a-z0-9-]+)" class="([^"]*)"/g)];
    return !cards.length || cards[0][1] !== c || !/\bproj--lead\b/.test(cards[0][2]) || cards.filter((m) => /\bproj--lead\b/.test(m[2])).length !== 1;
  }).map(([f, c]) => `${f} (want #w-${c} first and the only proj--lead)`);
  wrong.length ? bad('work lead card: ' + wrong.join('; ')) : ok('work lead card: Bordj Steel on / and /en/, Nomara on /ar/');
}
// Client voices: valid (consent recorded, delivered clients only) and the
// index.html region equals what scripts/build-voices.mjs writes from them.
const voiceErr = validateVoices();
let voiceStale = false;
try { voiceStale = lf(applyVoices(lf(html))) !== lf(html); } catch (e) { voiceErr.push(String(e.message)); }
voiceErr.length ? bad('client voices: ' + voiceErr.join('; '))
  : voiceStale ? bad('voices region in index.html is stale (run: npm run build)')
  : ok('client voices valid and in step with index.html');
/* 8f — digits and French typography */
// Arabic uses Western digits on this site (owner decision): no Arabic-Indic
// digits in any shipped page, dictionary or generator.
const indic = [];
// Kūro's episodes (hub/kuro/*.json) carry their own Arabic, so they are scanned too.
// The night case c10 is exempt on purpose: its puzzle is a look-alike ٤ in a domain name.
const KURO_EPS = readdirSync(join(ROOT, 'hub/kuro')).filter((f) => f.endsWith('.json')).map((f) => 'hub/kuro/' + f);
for (const f of [...PAGES, ...Object.values(I18N_FILES), 'assets/app.js', 'hub/i18n.js', 'hub/app.js', 'scripts/scene-data.mjs', 'scripts/build-legal.mjs', 'scripts/voices-data.mjs', ...KURO_EPS]) {
  const hits = (read(f).match(/[٠-٩۰-۹٫٬]/g) || []).length;
  if (hits) indic.push(`${f} (${hits})`);
}
indic.length ? bad('Arabic-Indic digits (use 0-9): ' + indic.join(', ')) : ok('Arabic uses Western digits everywhere');
// French typography: no breakable space before ? ! ; : » or after «, nor
// between a number and % or h (U+202F narrow no-break space, or U+00A0, holds
// them together). Otherwise the browser may break the line there and strand
// the mark or the unit on its own. Every French string the pages show:
// I18N.fr (EXTRA merged), scene-data UI.fr and each project's French.
const frStrings = [];
const collect = (v, at) => {
  if (typeof v === 'string') frStrings.push([at, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => collect(x, `${at}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) collect(x, `${at}.${k}`);
};
const collectFr = (v, at) => {                 // only what sits under a `fr` key
  if (Array.isArray(v)) v.forEach((x, i) => collectFr(x, `${at}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) (k === 'fr' ? collect : collectFr)(x, `${at}.${k}`);
};
collect(DICT.fr, 'I18N.fr');
// the Studio's own dictionary (hub/i18n.js, window.HUB_I18N), French as the reference
const HUB_DICT = (() => { const w = {}; new Function('window', read('hub/i18n.js'))(w); return w.HUB_I18N || {}; })();
collect(HUB_DICT.fr, 'HUB_I18N.fr');
collect(SCENE_UI.fr, 'scene UI.fr');
SCENE_PROJECTS.forEach((p) => collectFr(p, `scene ${p.slug}`));
// breakable: any white space but the no-break ones (U+00A0, U+202F, U+2007);
// a thin space U+2009 looks like U+202F but breaks
const FR_SPACE = /[^\S\u00a0\u202f\u2007](?=[?!;:»])|«[^\S\u00a0\u202f\u2007]|\d[^\S\u00a0\u202f\u2007](?=(?:%|h)(?!\p{L}))/gu;
const frTypo = [];
for (const [at, s] of frStrings) {
  const t = norm(s.replace(/<[^>]*>/g, ''));   // as rendered: tags out, entities decoded
  const hits = [...t.matchAll(FR_SPACE)].map((m) => `"…${t.slice(Math.max(0, m.index - 12), m.index + 4)}…"`);
  if (hits.length) frTypo.push(`${at} ${hits.join(' ')}`);
}
frTypo.length ? bad(`French typography (U+202F before ? ! ; : », after «, and between a number and % or h; ${frTypo.length} strings): ` + frTypo.join(', '))
  : ok(`French typography holds in ${frStrings.length} strings (no breakable space before ? ! ; : », after «, or before % and h)`);
/* 8f-3 — the names law of web3 volume 2 (X5/X7) */
// Every product, project, chain or case name the nine modules print sits in a stop scripts/lib/w3m-names.mjs allows,
// and no name of its NEVER list is printed anywhere in the volume: the three dictionaries' web3c.* and lant.at.w3m.*
// strings, and the text of the atlas's partials (the source lists aside, which cite documents by their publishers).
{
  const { NAMES: W3M_NAMES, NEVER: W3M_NEVER } = await import('./lib/w3m-names.mjs');
  const never = new RegExp(W3M_NEVER), watch = W3M_NAMES.filter((n) => n.allow !== '*').map((n) => ({ ...n, re: new RegExp(n.rx), ok: n.allow.split(' ') }));
  const stopOf = (k) => {
    let m = /^web3c\.mods\.(\d+)(?:\.items\.(\d+))?/.exec(k);
    if (m) return `${+m[1] + 1}.${m[2] != null ? +m[2] + 1 : 'mod'}`;
    m = /^lant\.at\.w3m\.d\.m(\d)(\d)\./.exec(k);
    if (m) return `${m[1]}.${m[2]}`;
    return k.startsWith('web3c.') ? 'shared' : 'book';
  };
  const texts = [];
  for (const lang of ['fr', 'en', 'ar']) for (const [k, v] of Object.entries(HUB_DICT[lang] || {}))
    if (typeof v === 'string' && (k.startsWith('web3c.') || k.startsWith('lant.at.w3m.'))) texts.push([`${lang} ${k}`, stopOf(k), v]);
  const EXD = 'hub/src/lanterne/ex/web3-modules';
  for (const f of readdirSync(join(ROOT, EXD)).filter((f) => f.endsWith('.html') && f !== '_sources.html')) {
    const m = /^(?:_\w+-)?m(\d)(\d)?\.html$/.exec(f);
    const t = norm(read(`${EXD}/${f}`).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' '));
    texts.push([f, m ? `${m[1]}.${m[2] || 'mod'}` : 'book', t]);
  }
  const off = [];
  for (const [at, st, s] of texts) {
    const nv = never.exec(s);
    if (nv) off.push(`never-named ${nv[0]} at ${at}`);
    for (const n of watch) {
      const hit = n.re.exec(s);
      if (!hit) continue;
      const mod = st.split('.')[0];
      if (n.ok.includes(st) || (st.endsWith('.mod') && n.ok.some((a) => a.split('.')[0] === mod))) continue;
      off.push(`${hit[0]} at ${at} (stop ${st}; allowed in ${n.allow})`);
    }
  }
  off.length ? bad(`web3 vol. 2 names law (scripts/lib/w3m-names.mjs; ${off.length}): ` + off.join(', '))
    : ok(`web3 vol. 2 names law holds: ${W3M_NAMES.length} watched names in their stops, none of the never-list, in ${texts.length} strings and partials`);
}
/* 8f-4 — the names law of « Les enquêtes de nuit » */
// Every lant.enq.* value in the three languages against scripts/lib/enquetes-names.mjs: a chart name outside the chart's
// rows, a never-name anywhere, and, in Arabic, a Latin-letter word that is on no list (a name nobody approved, or a
// string left in English). The three languages hold the same keys, none empty.
if (existsSync(join(ROOT, 'hub/src/lanterne/enquetes.json'))) {
  const { LEVELS, LEVEL_NAMES, CHART, NEVER, PLAIN, ADDRESS, CASES, HANDLES, TERMS } = await import('./lib/enquetes-names.mjs');
  const never = new RegExp(NEVER), rxOf = (n) => new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/\./g, '\\.')}(?![\\p{L}\\p{N}])`, 'u');
  /* a case's strings print a name of the chart or of case 1 (LEVEL_NAMES) only from its own list (CASES[slug]); outside
     the cases, LEVELS stay free (the shell's Shields panel) and the chart's names stay on the chart's rows */
  const chart = CHART.map((n) => [n, rxOf(n)]), levelNames = LEVEL_NAMES.map((n) => [n, rxOf(n)]);
  const okLatin = new Set([...LEVELS, ...PLAIN, ...CHART.flatMap((n) => n.split(' '))]), chartWords = new Set(CHART.flatMap((n) => n.split(' ')));
  const off = [], awaiting = []; let n = 0;
  /* a value still in English where its language's own file or dictionary lacks it (ENQ_PLACEHOLDERS lent it): the
     never-list and the chart's names hold for it; the Arabic check of Latin words waits for the Arabic */
  const flat = (o, pre, out = {}) => { for (const [k, v] of Object.entries(o)) { if (v && typeof v === 'object') flat(v, pre + k + '.', out); else out[pre + k] = v; } return out; };
  const srcAr = flat(JSON.parse(read('hub/src/i18n/ar.json')), '');
  const E0 = JSON.parse(read('hub/src/lanterne/enquetes.json')), CD = 'hub/src/lanterne/enquetes';
  const slugs = Object.fromEntries(E0.season.map((r) => [r.id, r]));
  const caseOf = (k) => { const m = /^lant\.enq\.c\.([a-z0-9]+)\./.exec(k); return m && slugs[m[1]] ? m[1] : null; };
  const lent = (slug, lang) => lang === 'ar' && slug && slugs[slug].file !== 'c01' && !existsSync(join(ROOT, CD, `${slugs[slug].file}.ar.json`));
  const one = (lang, k, v) => {
    n++;
    if (typeof v !== 'string' || !v.trim()) { off.push(`${lang} ${k} is empty`); return; }
    const nv = never.exec(v); if (nv) off.push(`never-named ${nv[0]} at ${lang} ${k}`);
    const season = k.startsWith('lant.enq.season.'), slug = caseOf(k), own = slug ? (CASES[slug] || []) : [], terms = slug ? (TERMS[slug] || []).flatMap((x) => x.split(' ')) : [];
    if (!season) for (const [name, rx] of chart) if (!own.includes(name) && rx.test(v)) off.push(`${name} at ${lang} ${k} (a chart name, printed on the chart's rows${slug ? ` and by its own case, not ${slug}` : ' only'})`);
    if (slug) for (const [name, rx] of levelNames) if (!own.includes(name) && rx.test(v)) off.push(`${name} at ${lang} ${k} (a name of case 1, printed by a case whose list holds it, not ${slug})`);
    if (lang === 'ar' && (lent(slug, lang) || (!slug && srcAr[k] == null))) { awaiting.push(k); return; }
    if (lang === 'ar') for (const m of HANDLES.reduce((x, h) => x.split(h).join(' '), v).replace(/\{\w+\}/g, ' ').matchAll(/[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z0-9-]+)*(?:\/[A-Za-z0-9.-]*)?/g)) {
      const w = m[0].replace(/\.$/, '');
      if (terms.includes(w) || (okLatin.has(w) ? (!chartWords.has(w) || season || LEVELS.includes(w) || PLAIN.includes(w) || own.some((x) => x.split(' ').includes(w))) : ADDRESS.test(w))) continue;
      off.push(`« ${w} » at ar ${k} (a Latin-letter word on no list)`);
    }
  };
  const keys = Object.keys(HUB_DICT.fr || {}).filter((k) => k.startsWith('lant.enq.'));
  for (const lang of ['fr', 'en', 'ar']) for (const k of keys) one(lang, k, (HUB_DICT[lang] || {})[k]);
  /* each open case's own files, against its own list; the three languages hold the same keys */
  let files = 0;
  for (const r of E0.season.filter((x) => x.open && existsSync(join(ROOT, CD, `${x.file}.json`)))) {
    const L = {};
    for (const lang of ['fr', 'en', 'ar']) { const f = join(ROOT, CD, `${r.file}.${lang}.json`); if (existsSync(f)) { L[lang] = JSON.parse(readFileSync(f, 'utf8')); files++; } }
    if (!L.en) { off.push(`${CD}/${r.file}.en.json is missing`); continue; }
    for (const lang of ['fr', 'ar']) {
      if (!L[lang]) { awaiting.push(`${r.file}.${lang}`); continue; }
      const a = Object.keys(L.en).sort().join(), b = Object.keys(L[lang]).sort().join();
      if (a !== b) off.push(`${CD}/${r.file}.${lang}.json and ${r.file}.en.json do not hold the same keys`);
    }
    for (const [lang, S] of Object.entries(L)) for (const [k, v] of Object.entries(S)) one(lang, `lant.enq.c.${r.id}.${k}`, v);
  }
  if (!keys.length) off.push('no lant.enq.* key in hub/i18n.js');
  off.length ? bad(`the night cases' names law (scripts/lib/enquetes-names.mjs; ${off.length}): ` + off.slice(0, 40).join(', ') + (off.length > 40 ? ', …' : ''))
    : ok(`the night cases' names law holds: ${LEVELS.length} names any step may print, ${CHART.length} on the chart's rows only and each case's own in its strings (${files} case files), none of the never-list, no unlisted Latin word in Arabic, in ${n} strings` + (awaiting.length ? `; waiting for their translation (English placeholders, ENQ_PLACEHOLDERS): ${awaiting.length} Arabic strings or files` : ''));
}
/* 8f-2 — the Studio's dictionaries, and no tool names */
// hub/i18n.js holds three dictionaries with one set of keys (build-hub refuses a
// mismatch; this keeps the shipped file honest too).
{
  const keys = (l) => Object.keys(HUB_DICT[l] || {}).sort();
  const fr = keys('fr'), off = ['en', 'ar'].map((l) => [l, keys(l)]).filter(([, k]) => k.join() !== fr.join()).map(([l, k]) => `${l} (${k.length} vs ${fr.length})`);
  off.length ? bad('hub/i18n.js: key sets differ from French: ' + off.join(', ')) : ok(`hub/i18n.js: ${fr.length} keys in fr, en and ar`);
}
// No image tool or AI model is named anywhere under hub/ (owner rule, public
// repo). The names are not spelled here: each word of every text file there, and
// each pair of adjacent words joined, is hashed and looked up in this list.
{
  const NAMES = new Set('d931372ba7f836a0 194cbf5c4433b278 7d3194f79e645c42 60965168ce762e94 afac327e73694e68 66dc8bf3821c48bc 67133053bd92694d 5ca0b910e19bfef2 c70eca6b0f88f44d c857d09db23e6822 c9ad8f2cc1294afa e12ce8285efc67c6 090af99262e4c433 50b2676afbe30c83 8a105898989c6e17 61b77e47289aa9c2 e47b457d5f76ab05 422332977c41eb77 d61752abfdf7c0a1 9e365138bc2227d9 053ea4804ef1bb33 3ea125d0bff386e6 5d72436256ada538 d44dcb440c54129b 19621d3b5ab0aac8 66c6f57f73358bfa 5982776464b2533a'.split(' '));
  const kinds = /\.(?:html|css|js|json|svg|mjs|md|txt)$/;
  const walk = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
  const hits = [];
  for (const f of walk('hub').filter((f) => kinds.test(f))) {
    const w = read(f).toLowerCase().match(/[a-z0-9]+/g) || [];
    for (let i = 0; i < w.length; i++) for (const x of [w[i], w[i] + (w[i + 1] || '')])
      if (NAMES.has(createHash('sha256').update(x).digest('hex').slice(0, 16))) hits.push(`${f} ("${x}")`);
  }
  hits.length ? bad('an image tool or model is named under hub/ (keep the public repo free of them): ' + [...new Set(hits)].slice(0, 6).join(', '))
    : ok('no image tool or AI model is named in the hub/ text files');
}
/* 8g — contact and JSON-LD */
// One contact address everywhere: every mailto on every page, the form's
// mailto in app.js and the structured-data email are the same string.
const mails = new Map();
for (const f of [...PAGES, 'assets/app.js']) {
  const src = read(f).replace(/<!--[\s\S]*?-->/g, '');
  for (const m of src.matchAll(/mailto:([^"'?\s<>$]+)/g)) mails.set(m[1], (mails.get(m[1]) || []).concat(f));
  for (const m of src.matchAll(/"email"\s*:\s*"([^"]+)"/g)) mails.set(m[1], (mails.get(m[1]) || []).concat(f + ' (JSON-LD)'));
}
mails.size === 1 ? ok(`one contact address across the site (${[...mails.keys()][0]})`)
  : bad('contact addresses differ: ' + [...mails].map(([a, fs]) => `${a} in ${[...new Set(fs)].join(', ')}`).join(' | '));
// structured data parses, and states the same phone and email as the page
// (every ld+json block, whatever other attributes it carries: id="ld-faq"…)
const ldErr = [];
for (const f of PAGES) for (const m of read(f).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*\btype=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
  let d; try { d = JSON.parse(m[1]); } catch (e) { ldErr.push(`${f}: JSON-LD does not parse`); continue; }
  const wa = (/NUMIDEA_WA = '(\d+)'/.exec(read(f)) || [])[1];
  if (d.telephone && wa && d.telephone.replace(/\D/g, '') !== wa) ldErr.push(`${f}: JSON-LD telephone ${d.telephone} ≠ NUMIDEA_WA ${wa}`);
  if (d.email && !read(f).includes('mailto:' + d.email)) ldErr.push(`${f}: JSON-LD email ${d.email} is not the page's mailto`);
}
ldErr.length ? bad(ldErr.join(', ')) : ok('structured data parses and matches the page');
// (8's id references, reported here with the other attribute checks)
deadRefs.length ? bad('attributes point at ids that do not exist: ' + deadRefs.join(', ')) : ok('every aria-labelledby/describedby/controls and label for= resolves');
/* 8h — retired claims and retired copy */
// Owner decision: Glaive is a portfolio demo (4 live client sites, not 5), the
// "most chosen" tier claim has no data behind it, and client sites are not demos.
// The 2026-10-31 CMO audit retired the English startup register and the
// Arabic calques (the brand in Arabic script, "الأورو" for the euro: اليورو),
// and the Arabic CV's Maghreb month names (numbered months since 60bfc8f).
// A phrase is matched as written; a single Arabic word (WHOLE) is matched
// with no letter on either side, since "الأوروبية" (European) and
// "أوتوماتيكي" (automatic) carry a retired word inside them.
const WHOLE = new Set(['الأورو', 'فيفري', 'أوت', 'جويلية']);
const RETIRED = ['Le plus choisi', 'Most chosen', 'الأكثر اختياراً', 'Démo →', 'Live demo →', 'عرض حيّ', '5 / 7',
  'Data, not vibes.', 'brutally honest', 'one-click factory', 'View the track record', 'Technical representative',
  'اعرض لوحة المشروع', 'احذف العمل الممل', 'نوميديا لابز', ...WHOLE];
const hit = (src, s) => (WHOLE.has(s) ? new RegExp('(?<!\\p{L})' + s + '(?!\\p{L})', 'u').test(src) : src.includes(s));
const back = [];
for (const f of [...PAGES, ...Object.values(I18N_FILES), 'assets/app.js', 'scripts/scene-data.mjs', 'scripts/voices-data.mjs']) {
  const src = read(f);
  for (const s of RETIRED) if (hit(src, s)) back.push(`${f}: "${s}"`);
}
back.length ? bad('retired claims are back: ' + back.join(', ')) : ok('retired claims stay retired');

/* 8i — the legacy theme (classique/) */
// LEGACY THEME (owner, 2026-11-28): classique/ is the client pages as live at 9c3f0d6, frozen by
// scripts/freeze-classique.mjs and committed; blocks 3, 4, 6, 7, 8, 8c, 16, 16b and 17c read them with PAGES. Here: each
// is noindex with its main page as canonical, carries no hreflang and no structured data, and has the band back to its
// main page; the main pages each carry the LEGACY THEME button and the head-script redirect to their own twin; the frozen
// dictionaries hold the same keys and cover their pages; the frozen sheets' url()s resolve; and every file classique/
// shares with the main site by path is still the one it was frozen with (scripts/classique-manifest.json): a shared file
// that changes changes the legacy look, so freeze 9c3f0d6's copy into classique/ (FROZEN in freeze-classique.mjs) instead.
{
  const { FROZEN, LEGACY_SRC, MANIFEST, sharedRefs, sha } = await import('./freeze-classique.mjs');
  const errs = [];
  const twin = (main) => 'classique/' + main;
  for (const src of LEGACY_SRC) {
    const f = twin(src), main = src;
    if (!LEGACY_PAGES.includes(f)) errs.push(`${f} is not in LEGACY_PAGES (scripts/site.mjs)`);
    if (!existsSync(join(ROOT, f))) { errs.push(`${f} is missing`); continue; }
    const h = read(f), bare = h.replace(/<!--[\s\S]*?-->/g, '');
    if ((bare.match(/<meta name="robots" content="noindex, follow">/g) || []).length !== 1) errs.push(`${f}: wants one <meta name="robots" content="noindex, follow">`);
    if (/<link\b[^>]*\bhreflang=/.test(bare)) errs.push(`${f}: has hreflang alternates (a noindex page names none)`);
    if (/application\/ld\+json/.test(bare)) errs.push(`${f}: has structured data (a noindex page carries none)`);
    if (!/<title\b[^>]*>[^<]+<\/title>/.test(bare) || !/<meta name="description" content="[^"]{50,}"/.test(bare)) errs.push(`${f}: no title or description`);
    const og = (/<meta property="og:url" content="([^"]*)"/.exec(bare) || [])[1];
    if (og !== BASE + main.replace(/index\.html$/, '')) errs.push(`${f}: og:url ${og} is not its main page`);
    const back = /<nav class="idbar"[^>]*><a class="idbar-a" href="([^"]+)"[^>]*\sdata-i18n="identity\.numidea"/.exec(bare);
    if (!back || !back[1].endsWith('?identity=numidea') || normalize(join(dirname(f), back[1].split('?')[0], 'index.html')).replace(/\\/g, '/') !== main)
      errs.push(`${f}: the band back (« Identité Numidea », ?identity=numidea) is missing or does not name ${main}`);
    if (!/searchParams\.get\('identity'\)==='classique'\)\{localStorage\.setItem\('numidea-identity','classique'\)/.test(bare)) errs.push(`${f}: its head script does not store ?identity=classique`);
    // the main page's button and redirect name this twin
    const m = read(main), rel = (to) => posix.relative(posix.dirname(main), posix.dirname(to)) + '/';
    const want = rel(f);
    if (!new RegExp(`<nav class="idbar"[^>]*><a class="idbar-a" href="${want.replace(/[.?]/g, '\\$&')}\\?identity=classique"`).test(m)) errs.push(`${main}: no LEGACY THEME button to ${want}`);
    if (!/>LEGACY THEME<\/span><\/a><\/nav>/.test(m)) errs.push(`${main}: the button's label is not « LEGACY THEME » (the owner's name for it, in every language)`);
    if (!m.includes(main.startsWith('scene/') ? `location.replace('${want}'+location.search+location.hash)` : `var LEGACY = '${want}'`)) errs.push(`${main}: its head script does not send a stored classique identity to ${want}`);
  }
  // the frozen dictionaries: the same keys, and every key their pages name
  const fdicts = Object.fromEntries(LANGS.map((l) => [l, loadDicts({ [l]: read(`classique/assets/i18n/${l}.js`) })[l]]));
  const keysOf = (d) => Object.keys(d).sort().join('\n');
  for (const l of LANGS.slice(1)) if (keysOf(fdicts[l]) !== keysOf(fdicts.fr)) errs.push(`classique/assets/i18n/${l}.js and fr.js hold different keys`);
  for (const f of LEGACY_PAGES.filter((x) => !x.startsWith('classique/scene/'))) {
    const l = (/<html\b[^>]*\slang="([a-z]{2})"/.exec(read(f)) || [])[1];
    for (const r of read(f).matchAll(/data-i18n(?:-[a-z]+)?="([^"]+)"/g)) if (fdicts[l]?.[r[1]] == null) errs.push(`${f}: ${r[1]} is not in classique/assets/i18n/${l}.js`);
  }
  // the frozen sheets' url()s
  for (const s of FROZEN.filter((x) => x.endsWith('.css')).map((x) => 'classique/' + x)) {
    for (const u of read(s).matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) if (!u[2].startsWith('data:') && !existsSync(join(ROOT, dirname(s), u[2].split(/[?#]/)[0]))) errs.push(`${s} → ${u[2]}`);
  }
  // the shared files, as frozen
  let man = null;
  try { man = JSON.parse(read(MANIFEST)).files; } catch (e) { errs.push(`${MANIFEST}: ${e.message}`); }
  if (man) {
    const refs = sharedRefs(read);
    for (const r of refs) if (!(r in man)) errs.push(`classique/ now uses ${r}, which ${MANIFEST} does not hold (re-freeze: node scripts/freeze-classique.mjs)`);
    for (const [r, h] of Object.entries(man)) {
      if (!existsSync(join(ROOT, r))) errs.push(`${r}, shared with classique/, is gone: freeze its 9c3f0d6 copy into classique/ (FROZEN in scripts/freeze-classique.mjs)`);
      else if (sha(r) !== h) errs.push(`${r}, shared with classique/, changed since the freeze: the legacy look would change with it. Freeze its 9c3f0d6 copy into classique/ (FROZEN in scripts/freeze-classique.mjs)`);
    }
  }
  // crawlers must reach the noindex; the sitemap lists none of them
  if (/^Disallow:\s*\/classique/im.test(read('robots.txt'))) errs.push('robots.txt disallows /classique/: crawlers could not read its noindex');
  if (read('sitemap.xml').includes(BASE + 'classique/')) errs.push('sitemap.xml lists classique/ (it is noindex)');
  errs.length ? bad('legacy theme: ' + errs.join('; '))
    : ok(`legacy theme: ${LEGACY_PAGES.length} classique/ pages noindex, each canonical to its main page and linked both ways; frozen dictionaries agree; ${Object.keys(man || {}).length} shared files as frozen`);
}

/* 15 — the knowledge base stays public */
// knowledge-base/ sits in the public repository (never deployed). The full
// vault — competitor research, the campaign kit, the owner's decision log —
// is kept privately; nothing from it, and no machine path, may land here.
const kbErr = [];
const KB_PRIVATE = [/\/tmp\//, /scratchpad/i, /claude\.ai\/(?:code\/)?artifact/, /copy-gulf-(?:ar|en)|outreach-fr|prospects-template/,
  /^type:\s*(?:competitor|market|decision-log|self-audit|design-direction|review|timeline)\s*$/m];
const KB_EMAILS = new Set(['hamissemedyasser@numedialab.dev', 'hamissemohamedyasser@gmail.com', 'hello@numidealabs.com']);   // the contact; the archive's old Gmail and placeholder
const kbWalk = (d) => readdirSync(join(ROOT, d)).flatMap((e) => (statSync(join(ROOT, d, e)).isDirectory() ? kbWalk(d + '/' + e) : [d + '/' + e]));
if (existsSync(join(ROOT, 'knowledge-base'))) {
  for (const f of kbWalk('knowledge-base').filter((p) => /\.(md|json|canvas|html|txt)$/.test(p))) {
    const src = read(f);
    for (const re of KB_PRIVATE) if (re.test(src)) kbErr.push(`${f} (${re.source.slice(0, 24)})`);
    for (const m of src.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[a-z]{2,}\b/g)) if (!KB_EMAILS.has(m[0].toLowerCase())) kbErr.push(`${f} (e-mail ${m[0]})`);
  }
}
kbErr.length ? bad('knowledge-base/ holds private material: ' + [...new Set(kbErr)].slice(0, 8).join(', ')) : ok('knowledge-base/ holds nothing from the private vault');

/* 15b — line endings: LF in every tracked text file */
// .gitattributes stores and checks out every text file with LF, so a Windows
// clone no longer gets CRLF, and the generator comparisons ignore CR anyway
// (lf, at the top). A CR can still come in another way: an editor saving
// CRLF, a file committed before .gitattributes existed, an unpacked export.
// So the LF rule must be the first rule in .gitattributes (later lines may
// mark types binary), every tracked file with a NUL byte (git's own test for
// binary) must have its type marked binary there, and no other tracked file
// may hold a CR. Tracked means `git ls-files` when ROOT is the top of a git
// work tree; without git (an export, a mirror's build) it means every file
// that .gitignore does not exclude. The .gitignore patterns are read on every
// run, git or not, so a pattern this check cannot read fails in CI too, not
// only in the next build without git.
const eolErr = [];
// a .gitignore or .gitattributes pattern as a RegExp on the repo-relative
// path, for the syntax those files use here: '*' inside a name, no slash =
// any depth, a slash = from the root, a trailing '/' = folders only
const glob = (from, p) => {
  if (/[?[\\]|\*\*|^!/.test(p)) { eolErr.push(`${from}: "${p}" uses pattern syntax this check does not read (only *)`); return null; }
  const body = p.replace(/^\/|\/$/g, '').split('*').map((s) => s.replace(/[.+^${}()|\]]/g, '\\$&')).join('[^/]*');
  return { dir: p.endsWith('/'), re: new RegExp((p.replace(/\/$/, '').includes('/') ? '^' : '(?:^|/)') + body + '$') };
};
const rules = (f) => (existsSync(join(ROOT, f)) ? lf(read(f)).split('\n') : []).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const attrRules = rules('.gitattributes');
if (!/^\*\s+text=auto\s+eol=lf$/.test(attrRules[0] || '')) eolErr.push('the first rule in .gitattributes must be "* text=auto eol=lf" (LF in every checkout)');
const binary = attrRules.map((l) => l.split(/\s+/)).filter(([, ...a]) => a.includes('binary') || a.includes('-text'))
  .map(([p]) => glob('.gitattributes', p)).filter(Boolean);
const ignored = rules('.gitignore').map((p) => glob('.gitignore', p)).filter(Boolean);
let tracked, how;
try {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });
  if (realpathSync(git('rev-parse', '--show-toplevel').trim()) !== realpathSync(ROOT)) throw new Error('not the top of a work tree');
  tracked = git('ls-files', '-z').split('\0').filter(Boolean);
  how = 'git ls-files';
} catch {
  const walk = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => {
    const p = d ? d + '/' + e.name : e.name;
    if (e.name === '.git' || e.isSymbolicLink() || ignored.some((g) => g.re.test(p) && (!g.dir || e.isDirectory()))) return [];
    return e.isDirectory() ? walk(p) : e.isFile() ? [p] : [];
  });
  tracked = walk('');
  how = 'no git work tree, so every file .gitignore keeps';
}
const crFiles = [], untyped = new Map();
let textCount = 0, binCount = 0;
for (const f of tracked) {
  let buf;
  try { if (!lstatSync(join(ROOT, f)).isFile()) continue; buf = readFileSync(join(ROOT, f)); } catch { continue; }   // deleted, or a symlink
  if (binary.some((g) => g.re.test(f))) { binCount++; continue; }
  if (buf.includes(0)) { const t = extname(f) ? '*' + extname(f) : f; if (!untyped.has(t)) untyped.set(t, f); continue; }
  textCount++;
  let n = 0;
  for (let i = buf.indexOf(13); i >= 0; i = buf.indexOf(13, i + 1)) n++;
  if (n) crFiles.push(`${f} (${n})`);
}
if (untyped.size) eolErr.push('binary files whose type .gitattributes does not mark binary: ' + [...untyped].map(([t, f]) => `${t} (${f})`).join(', '));
if (crFiles.length) eolErr.push(`CR in ${crFiles.length} tracked text files; save them with LF (a clone made before .gitattributes: commit your work, then git rm -rq --cached . && git reset --hard): `
  + crFiles.slice(0, 20).join(', ') + (crFiles.length > 20 ? `, … and ${crFiles.length - 20} more` : ''));
eolErr.length ? bad('line endings: ' + eolErr.join('; '))
  : ok(`LF line endings in all ${textCount} tracked text files; ${binCount} binary files, every type marked in .gitattributes (${how})`);

/* 15c — no runtime dependency */
// The site loads no npm package; every package here is a tool for scripts/.
// npm audit --omit=dev (CI's check job) audits runtime dependencies only, so
// on its own it passes whatever is added. This makes the rule a gate: a first
// runtime dependency is the owner's call, and it means changing this block.
const pkg = JSON.parse(read('package.json'));
const runtimeDeps = ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies', 'bundledDependencies']
  .flatMap((k) => (Array.isArray(pkg[k]) ? pkg[k] : Object.keys(pkg[k] || {})).map((n) => `${n} (${k})`));
runtimeDeps.length
  ? bad('package.json declares a runtime dependency; the site has none, tools go in devDependencies: ' + runtimeDeps.join(', '))
  : ok(`no runtime dependency in package.json (${Object.keys(pkg.devDependencies || {}).length} dev tools only)`);

/* 15d — the retired personal Gmail stays retired */
// The studio's contact is hamissemedyasser@numedialab.dev (owner, 2026-12-18).
// Drafts cut before the swap still carry the old Gmail, and a page a draft
// adds (an EN Bible, say) would bring it back on merge. Only the archive (the
// knowledge base's history) and this file may name it; <wbr> and zero-width
// spaces are ignored so a broken-up address is still found.
const OLD_MAIL = 'hamissemohamedyasser@gmail.com';
const oldMail = tracked.filter((f) => !/^knowledge-base\/archive\//.test(f) && f !== 'scripts/check.mjs' && !binary.some((g) => g.re.test(f)))
  .filter((f) => { try { const b = readFileSync(join(ROOT, f)); return !b.includes(0) && b.toString('utf8').replace(/<wbr\s*\/?>|\u200b/gi, '').toLowerCase().includes(OLD_MAIL); } catch { return false; } });
oldMail.length ? bad(`the retired Gmail is back in ${oldMail.length} files; use hamissemedyasser@numedialab.dev: ` + oldMail.slice(0, 12).join(', '))
  : ok('the retired Gmail appears nowhere outside the knowledge-base archive');

/* 16 — content security policy */
// Every page carries the policy scripts/lib/csp.mjs computes for it: one meta
// right after the viewport meta, script-src naming the sha256 of each inline
// script. npm run build writes it (build-csp.mjs last; build-scene and
// build-legal on their own output). A script edited without the build keeps
// its old hash, and the browser refuses it: the page would ship without its
// boot script. So the committed page must equal withCsp(page).
// What withCsp decides is then checked a second way, with this block's own
// scan of the markup: every inline script that is not a known data block has
// its hash in script-src (and script-src names no script that is gone), no
// tag carries an inline handler (onclick=…) or a javascript: URL, which no
// hash can allow, and nothing the policy governs comes before the meta.
// The policy itself is held to its floor, stated apart from csp.mjs in
// scripts/lib/csp-floor.mjs so that loosening csp.mjs cannot pass on its own:
// every directive known and given once, each value on its directive's list
// (script-src only 'self' and hashes, 'unsafe-eval' on the WorkspaceHQ embeds
// alone; no script-src-elem or script-src-attr; default-src 'self';
// object-src 'none'; base-uri 'self'). The fixtures of scripts/csp-test.mjs
// run too. Last, the mirrors' headers: the policy parts a meta cannot carry
// (frame-ancestors) and HSTS, the same on Netlify and Vercel.
{
  const { withCsp, cspKind, cspOf } = await import('./lib/csp.mjs');
  const { directiveMap, policyErrors, headerPolicyErrors } = await import('./lib/csp-floor.mjs');
  const { fixtureErrors } = await import('./csp-test.mjs');
  const { createHash } = await import('node:crypto');
  const cspErr = [];
  // the parser turns CR LF and CR into LF before the browser hashes
  const sha = (t) => `'sha256-${createHash('sha256').update(t.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`;
  // script types the browser never runs; any other inline script must be hashed
  const DATA = new Set(['application/ld+json', 'application/json', 'text/x-dc']);
  // the markup as the tokenizer reads it, left to right: a comment, a script
  // (its attributes and text), a raw-text element (its name and attributes;
  // its content is text, not tags), any other start tag, or the end of an
  // <svg> or <math>. Inside those two (foreign content) the browser decodes
  // "&…;" and CDATA in a script's text before hashing it, so no inline script
  // may sit there (csp.mjs refuses one too)
  const Q = `(?:"[^"]*"|'[^']*'|[^'">])*`;               // a tag's attributes, quoted ">" included
  const TOKEN = new RegExp(`<!--[\\s\\S]*?(?:-->|$)|<script\\b(${Q})>([\\s\\S]*?)</script[\\s/>]`
    + `|<(style|textarea|title|noscript|xmp|iframe|noembed|noframes)\\b(${Q})>[\\s\\S]*?</\\3[\\s/>]|<([a-zA-Z][^\\s/>]*)(${Q})>`
    + `|</(svg|math)(?=[\\s/>])[^>]*>`, 'gi');
  const attrsOf = (s) => Object.fromEntries([...s.matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
    .map((m) => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? '']).reverse());   // the first of a repeated attribute wins
  const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'data', 'xlink:href', 'poster'];
  // a URL attribute as the URL parser sees it: character references decoded,
  // tabs and newlines dropped, leading control characters and spaces trimmed
  const urlOf = (v) => v.replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 0xfffd))
    .replace(/&#(\d+);?/g, (_, n) => String.fromCodePoint(Number(n) || 0xfffd)).replace(/&colon;/gi, ':').replace(/&(?:tab|newline);/gi, '')
    .replace(/[\t\n\r]/g, '').replace(/^[\x00-\x20]+/, '');
  let nScripts = 0, nPages = 0;
  for (const f of [...PAGES, ...EXTRA_PAGES, ...LEGACY_PAGES]) {
    const src = read(f), kind = cspKind(f);
    try { if (withCsp(src, kind) !== src) cspErr.push(`${f}: its CSP meta is stale or missing (run: npm run build)`); }
    catch (e) { cspErr.push(`${f}: ${e.message}`); }
    const policy = cspOf(src);
    if (policy == null) { cspErr.push(`${f}: wants exactly one Content-Security-Policy meta`); continue; }
    nPages++;
    const scriptSrc = directiveMap(policy)['script-src'] || [];   // the first, as the browser enforces it
    const need = new Set(), handlers = [];
    let metaAt = -1, governedAt = -1, metas = 0, foreign = 0;
    for (const t of src.matchAll(TOKEN)) {
      const [whole, sAttrs, sText, raw, rAttrs, tag, tAttrs, foreignEnd] = t;
      if (whole.startsWith('<!--')) continue;
      if (foreignEnd !== undefined) { if (foreign) foreign--; continue; }
      if (foreign && (sAttrs !== undefined || (raw && /<script[\s/>]/i.test(whole))))
        cspErr.push(`${f}: a <script> inside <svg> or <math>, where the browser hashes its text after decoding "&…;" and CDATA: move the code to a script file`);
      // <svg/> closes at once; <svg a=b/> does not (the "/" is the value's)
      if (tag && /^(svg|math)$/i.test(tag) && !/(?:^|[\s"'])\/$/.test(tAttrs)) foreign++;
      const name = (sAttrs !== undefined ? 'script' : raw || tag).toLowerCase();
      const a = attrsOf(sAttrs ?? rAttrs ?? tAttrs);
      // the Google tag comes first by design (scripts/lib/gtag.mjs; 16b holds its exact text)
      const isGtag = name === 'script' && (sText === GTAG_INLINE || (a.src === GTAG_SRC && 'async' in a && sText === ''));
      if (governedAt < 0 && !isGtag && ['script', 'style', 'link', 'base'].includes(name)) governedAt = t.index;
      if (name === 'meta' && (a['http-equiv'] || '').toLowerCase() === 'content-security-policy') { metas++; if (metaAt < 0) metaAt = t.index; }
      for (const [k, v] of Object.entries(a)) {
        // the embeds are Claude Design templates: onClick="{{ goHome }}" is a
        // binding the runtime (support.js) renders as a React listener, not code
        if (/^on/.test(k) && !(kind === 'embed' && /^\s*\{\{[^{}]*\}\}\s*$/.test(v))) handlers.push(`<${name} ${k}>`);
        if (URL_ATTRS.includes(k) && /^javascript:/i.test(urlOf(v))) cspErr.push(`${f}: <${name} ${k}="javascript:…"> runs inline code, which script-src refuses`);
      }
      if (sAttrs === undefined) continue;                  // not a script, or one left unclosed
      const type = (a.type ?? '').trim().toLowerCase();
      if ('src' in a || sText === '' || DATA.has(type)) continue;
      nScripts++;
      const h = sha(sText);
      need.add(h);
      if (!scriptSrc.includes(h)) cspErr.push(`${f}: inline <script${a.type != null ? ` type="${a.type}"` : ''}> "${sText.trim().replace(/\s+/g, ' ').slice(0, 40)}…" is not in script-src (npm run build hashes it; a data block the browser never runs needs its type in check.mjs 16)`);
    }
    if (handlers.length) cspErr.push(`${f}: ${handlers.length} inline handler${handlers.length === 1 ? '' : 's'} (${[...new Set(handlers)].slice(0, 4).join(', ')}), which script-src refuses: attach ${handlers.length === 1 ? 'it' : 'them'} from a script file`);
    if (metas !== 1) cspErr.push(`${f}: ${metas} Content-Security-Policy metas (want 1)`);
    if (governedAt >= 0 && metaAt > governedAt) cspErr.push(`${f}: a script, style, link or base comes before the CSP meta, which then does not govern it`);
    for (const h of scriptSrc.filter((s) => /^'sha256-/.test(s))) if (!need.has(h)) cspErr.push(`${f}: script-src names ${h}, which is no script on the page (npm run build)`);
    // the floor: connect-src may add one https origin on index.html alone,
    // and only while block 8b reads the lead-store switch as on
    for (const e of policyErrors(policy, { kind, connect: f === 'index.html' && supaOn })) cspErr.push(`${f}: ${e}`);
  }
  for (const e of fixtureErrors()) cspErr.push(`withCsp fixtures (node scripts/csp-test.mjs): ${e}`);
  // The hosts' headers. The same security headers on every path, on Netlify
  // and Vercel alike. Then the header policy (scripts/lib/csp-header.mjs): the
  // browser enforces it on top of each page's meta, so it must allow every
  // source of every meta of its kind (a stale hash there blocks a live boot
  // script), it must equal what npm run csp writes, and its fetch part stands
  // on the meta floor. Vercel sends one policy per kind on exclusive paths;
  // Netlify one for both. HSTS: two years, includeSubDomains, preload.
  const { headerPolicy, metaPolicies, VERCEL_SOURCE } = await import('./lib/csp-header.mjs');
  const netlify = {};
  for (const b of read('netlify.toml').split(/^[ \t]*\[\[headers\]\][ \t]*(?:#.*)?$/m).slice(1)) {
    if ((/^\s*for\s*=\s*"([^"]*)"/m.exec(b) || [])[1] !== '/*') continue;
    const values = (b.split(/^[ \t]*\[headers\.values\][ \t]*(?:#.*)?$/m)[1] || '').split(/^[ \t]*\[/m)[0];
    for (const m of values.matchAll(/^[ \t]*([A-Za-z0-9-]+)[ \t]*=[ \t]*"((?:[^"\\]|\\.)*)"[ \t]*(?:#.*)?$/gm)) netlify[m[1]] = m[2].replace(/\\(.)/g, '$1');
  }
  let vercel = {}, vercelCsp = {};
  try {
    const rules = JSON.parse(read('vercel.json')).headers || [];
    const all = rules.find((h) => h.source === '/(.*)');
    vercel = Object.fromEntries(((all && all.headers) || []).map((h) => [h.key, h.value]));
    for (const [kind, source] of Object.entries(VERCEL_SOURCE)) {
      const vals = rules.filter((r) => r.source === source).flatMap((r) => r.headers || []).filter((h) => h.key === 'Content-Security-Policy');
      if (vals.length !== 1) cspErr.push(`vercel.json: ${vals.length} Content-Security-Policy headers on "${source}" (want 1)`);
      else vercelCsp[kind] = vals[0].value;
    }
    const strays = rules.filter((r) => !Object.values(VERCEL_SOURCE).includes(r.source) && (r.headers || []).some((h) => h.key === 'Content-Security-Policy'));
    if (strays.length) cspErr.push(`vercel.json: a Content-Security-Policy on ${strays.map((r) => `"${r.source}"`).join(', ')}, which overlaps the two generated rules (a page would get two header policies)`);
  } catch (e) { cspErr.push(`vercel.json does not parse: ${e.message}`); }
  const shared = (h) => Object.fromEntries(Object.entries(h).filter(([k]) => k !== 'Content-Security-Policy'));
  const nl = shared(netlify), vc = shared(vercel);
  const differ = [...new Set([...Object.keys(nl), ...Object.keys(vc)])].filter((k) => nl[k] !== vc[k]).sort();
  if (differ.length) cspErr.push('netlify.toml ("/*") and vercel.json ("/(.*)") send different headers: '
    + differ.map((k) => `${k} ${JSON.stringify(nl[k] ?? null)} vs ${JSON.stringify(vc[k] ?? null)}`).join(', '));
  for (const [host, h] of [['netlify.toml', netlify], ['vercel.json', vercel]]) {
    for (const k of ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security', 'Cross-Origin-Opener-Policy', 'Cross-Origin-Resource-Policy'])
      if (!h[k]) cspErr.push(`${host}: no ${k} header on every path`);
    const hsts = h['Strict-Transport-Security'] || '';
    const age = Number((/\bmax-age=(\d+)/.exec(hsts) || [])[1] || 0);
    if (hsts && (age < 63072000 || !/;\s*includeSubDomains\b/.test(hsts) || !/;\s*preload\b/.test(hsts))) cspErr.push(`${host}: Strict-Transport-Security "${hsts}" (want max-age of two years or more, includeSubDomains, preload)`);
  }
  if (!netlify['Content-Security-Policy']) cspErr.push('netlify.toml: no Content-Security-Policy header on "/*"');
  // (Vercel sends none of these on /.well-known/: neither "/(.*)" nor a rule of its own applies there, seen on the
  // PR 43 and PR 49 previews. Only its default HSTS goes out. security.txt is plain text, so nothing rides on it.)
  const metas = metaPolicies();
  const hdrs = [['vercel.json', 'page', vercelCsp.page], ['vercel.json', 'embed', vercelCsp.embed], ['netlify.toml', 'any', netlify['Content-Security-Policy']]];
  for (const [host, kind, policy] of hdrs) {
    if (policy == null) continue;
    for (const e of headerPolicyErrors(policy, { kind })) cspErr.push(`${host}: the ${kind} header policy: ${e}`);
    try { if (policy !== headerPolicy(kind, metas)) cspErr.push(`${host}: the ${kind} header policy is stale (run: npm run csp)`); }
    catch (e) { cspErr.push(`${host}: ${e.message}`); }
    // what the browser does with two policies: each meta source must be in the header
    const hd = directiveMap(policy);
    for (const { file, policy: meta } of kind === 'any' ? [...metas.page, ...metas.embed] : metas[kind]) {
      for (const [n, vals] of Object.entries(directiveMap(meta))) {
        const miss = vals.filter((v) => !(hd[n] || hd['default-src'] || []).includes(v) && !(n !== 'default-src' && !hd[n] && v === "'none'"));
        if (miss.length) cspErr.push(`${host}: the ${kind} header policy blocks what ${file} allows: ${n} ${miss.slice(0, 3).join(' ')}${miss.length > 3 ? '…' : ''} (run: npm run csp)`);
      }
    }
  }
  // security.txt (RFC 9116): a Contact, an Expires under a year away and not
  // within 30 days (renew it: a stale file reads as an abandoned site), the
  // canonical URL on the canonical host
  {
    const txt = existsSync(join(ROOT, '.well-known/security.txt')) ? read('.well-known/security.txt') : null;
    if (txt == null) cspErr.push('.well-known/security.txt is missing');
    else {
      const field = (k) => [...txt.matchAll(new RegExp(`^${k}:[ \\t]*(.+)$`, 'gmi'))].map((m) => m[1].trim());
      const exp = field('Expires'), days = exp.length === 1 ? (Date.parse(exp[0]) - Date.now()) / 864e5 : NaN;
      if (!field('Contact').length) cspErr.push('security.txt: no Contact');
      if (!(days >= 30 && days <= 366)) cspErr.push(`security.txt: Expires ${exp.join(', ') || 'missing'} (want one date between 30 days and a year away: bump it)`);
      if (field('Canonical')[0] !== BASE + '.well-known/security.txt') cspErr.push(`security.txt: Canonical "${field('Canonical')[0] || ''}" (want ${BASE}.well-known/security.txt)`);
    }
  }
  cspErr.length ? bad('content security policy: ' + cspErr.join('; '))
    : ok(`content security policy: ${nPages} pages equal withCsp, ${nScripts} inline scripts all hashed, no inline handlers, every policy on its floor (directives known and given once, script-src 'self' and hashes only, object-src 'none', base-uri 'self'); header policies are the union of the metas, on the floor, with frame-ancestors and reporting; HSTS two years + includeSubDomains + preload`);
}

/* 16b — the Google tag */
// Container GTM-NM5R2P76 (GA4 G-9Q71YC80WG). Owner decision 2026-11-14:
// Consent Mode denied, no cookie bar; since 2026-11-27 the consent card
// (assets/consent.js) may grant analytics_storage and nothing else. Each page of PAGES (the legal page once published; its
// preview render stands in for it until then) holds exactly one copy of the
// snippet scripts/lib/gtag.mjs writes, immediately after <head>, and nothing
// on it ever updates consent. The inline script runs in a bare sandbox and
// what it pushes is read: one consent default, every storage and ad signal
// denied but security_storage, then js. The WorkspaceHQ embeds (EXTRA_PAGES:
// iframes inside workspacehq/, a tag there would count a visit twice) carry none.
{
  const errs = [];
  const targets = [...PAGES, ...LEGACY_PAGES].map((f) => [f, read(f)]);
  if (!LEGAL_PUBLISHED) targets.push(['legal (renderLegal preview)', renderLegal(LEGAL, { preview: true })]);
  const count = (h, needle) => h.split(needle).length - 1;
  const WANT = { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', functionality_storage: 'denied', personalization_storage: 'denied', security_storage: 'granted' };
  for (const [f, html] of targets) {
    if (count(html, GTAG_INLINE_TAG) !== 1 || count(html, GTAG_LOADER_TAG) !== 1) { errs.push(`${f}: wants exactly one copy of the Google tag (${count(html, GTAG_INLINE_TAG)} inline, ${count(html, GTAG_LOADER_TAG)} loader)`); continue; }
    const head = /<head(?=[\s>])[^>]*>(\r?\n)?/i.exec(html);
    if (!head || !head[1] || !html.slice(head.index + head[0].length).replace(/\r\n/g, '\n').startsWith(GTAG_INLINE_TAG + '\n' + GTAG_LOADER_TAG + '\n'))
      errs.push(`${f}: the Google tag is not immediately after <head>`);
    const ids = [...html.matchAll(/GTM-[A-Z0-9]+/g)].map((m) => m[0]);
    if (ids.some((i) => i !== GTAG_ID)) errs.push(`${f}: another Tag Manager container than ${GTAG_ID}`);
    // outside the CSP meta, the loader is the only mention of a Google host
    if ((html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '').match(/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/g) || []).length !== 1)
      errs.push(`${f}: a Google host outside the tag and the CSP meta`);
    if (/['"]consent['"]\s*,\s*['"]update['"]|consent\s*:\s*['"]update['"]/.test(html)) errs.push(`${f}: updates Google consent (only assets/consent.js may)`);
  }
  // the inline script, run three ways: no storage, a refusal kept, an acceptance kept (assets/consent.js)
  for (const [kept, want] of [[undefined, WANT], ['denied', WANT], ['granted', { ...WANT, analytics_storage: 'granted' }]]) {
    const win = { Date, Array }; win.window = win;
    if (kept !== undefined) win.localStorage = { getItem: (k) => (k === 'numidea.consent' ? kept : null) };
    try { runInNewContext(GTAG_INLINE, win, { timeout: 200 }); } catch (e) { errs.push(`the Google tag's inline script does not run (${e.message})`); continue; }
    const [first, second, ...rest] = Array.from(win.dataLayer || [], (a) => Array.from(a));
    const got = first && first[0] === 'consent' && first[1] === 'default' ? first[2] : null;
    if (!got || Object.keys(want).some((k) => got[k] !== want[k]) || Object.keys(got).length !== Object.keys(want).length) errs.push(`consent default with "${kept}" kept: not ${JSON.stringify(want)}`);
    if (!second || second[0] !== 'js' || rest.length) errs.push('the Google tag pushes more than the consent default and js');
  }
  // the card is the one place consent changes, and only analytics_storage (the ad signals stay denied)
  {
    const card = read('assets/consent.js');
    const ups = [...card.matchAll(/gtag\(\s*'consent'\s*,\s*'update'\s*,\s*\{([^}]*)\}/g)].map((m) => m[1].trim());
    if (!ups.length || ups.some((u) => u.replace(/\s+/g, '') !== "analytics_storage:'granted'")) errs.push(`assets/consent.js: a consent update other than analytics_storage granted (${ups.join(' | ') || 'none'})`);
    if (!/numidea\.consent/.test(card)) errs.push('assets/consent.js: does not keep the answer under numidea.consent');
    for (const l of ['fr', 'en', 'ar']) if (!new RegExp(`\\b${l}: \\{ k:`).test(card)) errs.push(`assets/consent.js: no ${l} words`);
  }
  for (const f of EXTRA_PAGES) if (read(f).includes(GTAG_ID)) errs.push(`${f}: an embed must not carry the Google tag (an iframe inside workspacehq/: it would count a visit twice)`);
  errs.length ? bad('google tag: ' + errs.join('; '))
    : ok(`google tag: ${targets.length} pages carry exactly one copy of the ${GTAG_ID} snippet right after <head>, consent default denied (security_storage aside; analytics_storage only after the card's yes), no page updates it; the ${EXTRA_PAGES.length} embeds carry none`);
}

/* 17 — asset budgets */
// Regression ceilings in bytes (kB = 1000 bytes), on the files the hosts
// publish (DEPLOY, walked as stage-site.mjs copies it). Each folder's ceiling
// is the largest file it held on the date beside it (2026-10-24 unless
// noted) plus 10%, rounded up to the kB, and no file in it, at any depth, may
// be larger. A file is held to the longest BUDGET folder that holds it and to
// that one alone: workspacehq/'s ceiling is the product page's own files,
// not its embed's audio, and a folder with no ceiling of its own
// (workspacehq/embed/fonts) takes its nearest ancestor's. FILES names single
// files outside any budgeted folder, each under its own ceiling, set the
// same way. Every published share card (og.jpg, and the home page's og-en.jpg
// and og-ar.jpg: build-og.mjs) stays under 300 kB. The
// whole published set stays under its size on the date beside TOTAL plus 10%,
// rounded up to 0.1 MB. A miss fails: make the file smaller (previews:
// scripts/shots.mjs, work: work-capture.mjs, illus: plates.mjs, clients:
// client-logos.mjs, the share cards: build-og.mjs; hub/art:
// build-hub-rig.mjs, which also enforces its own per-file ceiling; hub/fonts:
// subset by hand, as assets/fonts) or raise the number here on purpose.
// The owner can tighten any of them.
// No two published files may hold the same bytes: the hosts would serve the
// same thing under two names and the browser fetch it twice. Geist, Geist
// Mono and Syne are variable fonts, and the Google Fonts API answers every
// weight with one file: saved once per weight, the copies were each
// downloaded again (14 of them until 0629770), and the embed's design-system
// export carried the product page's two fonts a second time (until 590c258).
// One file per family and subset; the @font-face rules give it its weights.
// Only OFL.txt, the fonts' licence, may sit beside each font set it covers:
// those copies are not compared.
{
  const { deployFiles } = await import('./lib/deploy-files.mjs');
  const { createHash } = await import('node:crypto');
  const kB = 1000, MB = 1000 * kB;
  const BUDGET = {
    'assets/previews': 53 * kB,   // 48,016 then (nomara.webp)
    'assets/work': 129 * kB,      // 117,246 (alliance/d1.webp)
    'assets/illus': 95 * kB,      // 86,364 on 2026-11-27 (arch.webp), +10%: the engraving's masks (vista-far/-mid/-near.webp, dunes.webp) left with the engraving; before: 203 kB at 183,670 (vista-near.webp)
    'assets/clients': 22 * kB,    // 19,320 (bordjsteel.svg)
    'classique': 376 * kB,              // 341,186 on 2026-11-28 (assets/styles.css as live at 9c3f0d6, frozen for the legacy theme)
    'classique/assets/illus': 203 * kB, // 183,670 on 2026-11-28 (vista-near.webp, the 9c3f0d6 engraving restored for the legacy theme)
    'assets/cast': 95 * kB,       // 90,954 on 2026-11-28 (yasser.webp, the dock's 13 faces in one strip: scripts/cast-art.py)
    'assets/arcade': 41 * kB,     // 37,252 on 2026-11-29 (rack-boom.webp, the Studio game's blown rack; the arcade's scripts are each under it)
    'hub/bible/art': 98 * kB,           // 89,038 on 2026-11-27 (every-world-720.webp, section 08 from the owner's story book; the animation it replaced is gone)
    'hub/fonts': 46 * kB,         // 45,936 on 2026-11-07 (aref-ruqaa-700-arabic.woff2; the Studio's subsets joined the bible's)
    'hub/img': 741 * kB,          // 672,831 on 2026-11-09 (mercury/mercury-act2.mp4, the 10 s Act 2 clip, +10%); before: 297 kB at 270,032 on 2026-11-07 (alliance/heroes/hero__bali--bg--mobile.webp)
    'hub/img/studio/story': 146 * kB, // 132,418 on 2026-11-27 (p06-1280.webp, the Casbah at dawn): « La dernière page », 24 files
    // La Librairie Lanterne (2026-11-21, measured + 10%): the owner's plates and the act plates (argent-a2.webp 177,876), the
    // keys (bookstall.webp 141,164), the cut-outs (yasser-traveller.webp 53,830), the props (eye-flower.webp 18,954), the pages
    // (cours-du-soir.html 138,430) and their dictionaries (cours-du-soir.ar.js 40,644)
    'hub/img/lanterne/plates': 196 * kB,
    'hub/img/lanterne/keys': 156 * kB,
    'hub/img/lanterne/cast': 60 * kB,
    'hub/img/lanterne/props': 21 * kB,
    'hub/img/lanterne/intro': 754 * kB,  // 684,844 on 2026-12-11: the Librairie's intro, owner's HQ redo, 8 s 1280x720 H.264 CRF 26 tune animation, silent (poster 47,790), +10%
    // the owner's banking-course panels and two owner scenes on their cream mats (2026-11-24, lb2): measured, devis-folders.webp
    // 124,596 (the plan had guessed 64 kB; the owner's binder tower is a dense drawing at 960 px); the reward, the keepsake
    // and the twelve square panels are all under 77 kB
    'hub/img/lanterne/panels': 128 * kB,   // 124,596 on 2026-11-27 (devis-folders.webp, the binder tower at 960 px); was a byte-exact ceiling
    // the atlases and their dictionaries at measured + 10%: web3.html 221,819 and web3.ar.js 81,318 on 2026-11-21, once the
    // two client courses (marque, web3 vol. 1) were in with their fiche markup and its runtime strings (SPEC 3.13 had guessed
    // 160 kB; before: 160 kB at jeu.html 153,760, and 65 kB at route.ar.js 58,764)
    'hub/lanterne': 267 * kB,   // 2026-11-29: raised to the measured 266,472 (banque.html, whole kB), PR #58's site doors on every Librairie masthead and Menu (owner: merge the doors); before: 265 kB at 264,238
    'hub/lanterne/i18n': 96 * kB,   // 2026-12-05: 95,017 (web3.ar.js) with the home hero back, round 35 (owner: raise slightly); before: 95 kB at 93,700
    // the open night cases' own files (2026-11-23, the season plan's per-case budgets: structure 15 kB, fr 51, en 46, ar 59)
    'hub/lanterne/enq': 59 * kB,
    'hub/audio': 1321 * kB,       // 1,200,723 on 2026-11-16 (the workshop radio's tracks: two minutes each, MP3 at 80 kbit/s; +10%)
    'hub/css': 42 * kB,           // 37,653 on 2026-11-07 (the five cases' sheets)
    'assets/fonts': 51 * kB,      // 45,688 on 2026-10-26 (ibm-plex-sans-arabic-600-arabic.woff2)
    // 2026-11-27 (late night, the home restyled as the Studio's sibling, "the machine room"), web fonts a visit fetches at 1440, measured
    // over a full scroll: the home 81,788 -> 99,620 bytes (+17,832: the Studio's Japanese subset, hub/fonts by URL, for the seals and the
    // lockup's kana; Archivo 900 and Archivo Condensed were already fetched); /tarifs/ 65,828 -> 97,208 (+13,548 Archivo 900 for the slab
    // buttons, +17,832 the seal face); /scene/ 67,712 -> 97,208 (Cinzel 700 15,184 left; Archivo Condensed, Archivo 900 and the seal face
    // came). No file was added to assets/fonts: the folder's largest stays the Plex Arabic file below.
    'workspacehq': 64 * kB,       // 57,319 on 2026-10-31 (og.jpg)
    'workspacehq/embed': 299 * kB,               // 271,134 on 2026-10-31 (console.html)
    'workspacehq/embed/vendor': 146 * kB,        // 131,835 on 2026-10-31 (react-dom.production.min.js)
    'workspacehq/embed/assets': 1477 * kB,       // 1,342,480 on 2026-10-31 (computer-icon.obj)
    'workspacehq/embed/assets/audio': 1645 * kB, // 1,494,807 on 2026-10-31 (music2.mp3)
  };
  const FILES = {
    'assets/intro/home.mp4': 1321 * kB,  // 1,200,570 on 2026-12-07: the home intro, 4 s 1920x1080 H.264 CRF 22, silent (owner: full quality), +10%
    'assets/cv_yasser_hamisse_2026.pdf': 378 * kB,   // 343,053 on 2026-10-31
    // the Librairie's shell and kit, its sheet and the radio moved out of hub/app.js (2026-11-21, measured + 10%)
    'hub/lanterne.js': 63 * kB,        // 2026-12-05: 62,269, the Menu's comfort switches (9tf75d; owner: raise the small ones); before: 61 kB at 60,302
    'hub/css/lanterne.css': 98 * kB,   // 2026-12-05: 97,080, the comfort switches' rules (9tf75d; owner: raise the small ones); before: 97 kB at 96,269
    // the Studio's sheet cut in five (2026-11-30, scripts/lib/studio-sheets.mjs): hub/style.css (the shell, under 'hub') and its four pieces
    'hub/css/studio.css': 96 * kB,  // 94,067 on 2026-11-30, cut from hub/style.css
    'hub/css/monde.css': 76 * kB,   // 74,198 on 2026-11-30, cut from hub/style.css
    'hub/css/manuel.css': 54 * kB,  // 52,692 on 2026-11-30, cut from hub/style.css
    'hub/css/web3-labs.css': 88 * kB, // 86,483 on 2026-11-30, cut from hub/style.css
    // « Le web3, sans fumée » vol. 2, the nine modules (2026-11-22, measured + 10%): 33 districts in 9 acts, each with its lab's
    // markup in its resting state (SPEC 3.13 had guessed 420 kB); its two dictionaries and the labs' French lines, fetched with
    // the labs; the labs' script, loaded when an exercise comes near
    'hub/lanterne/web3-modules.html': 880 * kB,   // 799,692
    'hub/lanterne/i18n/web3-modules.ar.js': 225 * kB, // 203,800
    'hub/lanterne/i18n/web3-modules.en.js': 175 * kB, // 158,511
    'hub/lanterne/i18n/web3-modules.fr.js': 87 * kB,  // 78,922
    'hub/web3x.js': 159 * kB,             // 144,192
    // « Ma banque, sans piège », twelfth district « Après l'erreur » (2026-11-29, from the owner's anti-scam guide): its own
    // ceiling so the hub/lanterne row (264 kB) stays tight for the other books
    'hub/lanterne/banque.html': 304 * kB,   // 2026-12-05: 303,236, « Chercher » after the doors and atop the Menu (9tf75d, navbar step 3); before: 303 kB at 302,341
    // « La boîte à outils » (2026-11-22, measured + 10%): the tools page, its sheet and its two dictionaries (within the
    // hub/lanterne, hub/css and hub/lanterne/i18n budgets above; named here so they cannot grow unseen)
    'hub/lanterne/outils.html': 71 * kB,          // 64,226 on 2026-11-22 (review round 3: the free option boxed first, the terms line per card, the two disclosure states; before: 60 kB at 53,661)
    'hub/css/outils.css': 12 * kB,                // 11,221 on 2026-11-24 (L-06 the one-link other way, L-23 the glyph's floor and Arabic gap)
    'hub/lanterne/i18n/outils.ar.js': 16 * kB,    // 15,011 on 2026-11-28 (the site's doors and the text size in the Menu); 13,715 on 2026-11-22
    'hub/lanterne/i18n/outils.en.js': 11 * kB,    // 9,840 on 2026-11-22 (review round 3; before: 10 kB at 8,732)
    // « Les enquêtes de nuit » (2026-11-23, measured + 10%): the night stall as a game. Its engine (the rules and the view),
    // its sheet, its page (the French lines the engine writes ride in it) and its two dictionaries; no new image, font or
    // audio file (within the hub/lanterne, hub/css and hub/lanterne/i18n budgets above; named here so they cannot grow unseen)
    // the season (2026-11-23, the season plan's section 3): thirteen rows, five open; c02 to c05 in their own files under
    // hub/lanterne/enq/ (the structure and one file a language), added when a case opens. Re-measured on 2026-11-24 once
    // case 1 had moved into its own files (c01.*) and the review fixes were in, and set to measured + 10% (the plan's
    // section 3); the page came in at 98 kB, above the plan's 95 kB estimate for five cases (OWNER-CONTENT §47).
    'hub/enquetes.js': 75 * kB,                   // 71,373 on 2026-11-24 after the season's review fixes; 68,572 earlier that day (58,276 before the season: the loader, the per-case progress, tonight's slip, the chart's sheets)
    'hub/css/enquetes.css': 30 * kB,              // 27,186 on 2026-11-24 after the season's review fixes (the slip's line, the Arabic addresses kept whole); 25,141 earlier that day (21,110 and 24 kB before the review fixes of 2026-11-23)
    // Re-measured on 2026-11-24 once c06 to c13 opened (thirteen open cases): the page carries each open case's plain text
    // for readers without scripts (about 9 kB a case, its sources and dated links the most of it, against the plan's 5 kB;
    // the plan had guessed 130 kB at thirteen), and the two dictionaries each case's chart line, sticker, claims and reveals.
    'hub/lanterne/enquetes.html': 209 * kB,       // 189,926 on 2026-11-24, thirteen open (98,170 at five; 156,405 before case 1 moved out)
    'hub/lanterne/i18n/enquetes.ar.js': 54 * kB,  // 2026-12-05: 53,049, round 35 (owner: raise slightly); before: 53 kB at 52,620
    'hub/lanterne/i18n/enquetes.en.js': 40 * kB,  // 2026-11-29: raised to the measured 39,260 (whole kB), PR #58's door names and plain lines (owner: merge the doors); before: 39 kB at 34,822
    // the Lantern objects (2026-11-24, lb2 SPEC §4): their controller, on the atlases that show an object or a panel (the plan
    // had 4,500 bytes; measured with its comments and the language and Mouvement watches), and web3.html, which carries two
    // objects and two panels (246,015 measured, over the hub/lanterne row's 245 kB; that row stays for the other pages)
    'hub/lanterne-objects.js': 7 * kB, // 6,549 on 2026-11-24 (lb2 fix round 1: a toggle's caption per state)
    'hub/lanterne/web3.html': 264 * kB, // 262,253 on 2026-12-04 (the doors' pictures and the phone tabs, scripts/lib/doors.mjs); 252,630 on 2026-11-26 (two objects, two panels, the game card's words); was a byte-exact ceiling
    'hub/radio.js': 9 * kB,          // 8,014
    // la carte's sheet, the Studio's services catalogue (2026-11-21, measured + 10%)
    'hub/css/carte.css': 44 * kB,    // 43,291 on 2026-11-27 (the carte « Mettre dans le sac » link); 43 kB before
  };
  const OG = 300 * kB;            // 105,403 then (hub/og.jpg)
  const TOTAL = 77.7 * MB; // 2026-12-15: 77.8 -> 77.7 MB (measured 77.69), the dead brand exploration page and its sheet rules deleted; 2026-12-14: 76.1 -> 77.8 MB, the banking course page and its games (owner's choice)
  const size = (f) => statSync(join(ROOT, f)).size;
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + ' MB' : (n / kB).toFixed(1) + ' kB');
  const bytes = (n) => n.toLocaleString('en') + ' bytes';
  const files = deployFiles().map((f) => [f, size(f)]);
  const budgetErr = [], largest = [], singles = [];
  // longest key first, so the first folder that holds a file is its own
  const dirs = Object.keys(BUDGET).sort((a, b) => b.length - a.length);
  const own = Object.fromEntries(dirs.map((d) => [d, []]));
  for (const e of files) {
    if (Object.hasOwn(FILES, e[0])) continue;
    const d = dirs.find((d) => e[0].startsWith(d + '/'));
    if (d) own[d].push(e);
  }
  for (const [dir, cap] of Object.entries(BUDGET)) {
    if (!own[dir].length) { budgetErr.push(`${dir} publishes no files of its own (moved? update block 17)`); continue; }
    for (const [f, n] of own[dir]) if (n > cap) budgetErr.push(`${f} is ${bytes(n)}, over the ${dir} ceiling of ${bytes(cap)}`);
    largest.push(`${dir} ${fmt(Math.max(...own[dir].map(([, n]) => n)))}/${fmt(cap)}`);
  }
  for (const [f, cap] of Object.entries(FILES)) {
    const n = (files.find(([p]) => p === f) || [])[1];
    if (n === undefined) { budgetErr.push(`${f} is not published (moved? update block 17)`); continue; }
    if (n > cap) budgetErr.push(`${f} is ${bytes(n)}, over its ceiling of ${bytes(cap)}`);
    singles.push(`${f} ${fmt(n)}/${fmt(cap)}`);
  }
  const LICENCE = /(^|\/)OFL\.txt$/;
  const seen = new Map();
  let nHashed = 0;
  for (const [f] of files) {
    if (LICENCE.test(f)) continue;
    nHashed++;
    const h = createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex');
    if (seen.has(h)) budgetErr.push(`${f} has the same bytes as ${seen.get(h)} (publish one copy and point the other's references at it)`);
    else seen.set(h, f);
  }
  const cards = files.filter(([f]) => /(^|\/)og(-[a-z]{2})?\.jpg$/.test(f));
  if (!cards.length) budgetErr.push('no published og.jpg');
  for (const [f, n] of cards) if (n > OG) budgetErr.push(`${f} is ${bytes(n)}, over the share-card ceiling of ${bytes(OG)}`);
  // TOTAL is held against what ships (owner, 2026-12-05, PR #104): stage-site.mjs strips every stylesheet's and script's
  // comments (scripts/lib/strip-comments.mjs) before upload, so those files count as staged; every other file ships as it
  // sits. The folder and file ceilings above stay on the repository's bytes; repoTotal is reported beside it.
  const { stripComments } = await import('./lib/strip-comments.mjs');
  const shipped = ([f, n]) => (/\.(?:css|m?js)$/i.test(f) ? Buffer.byteLength(stripComments(readFileSync(join(ROOT, f), 'utf8'), f)) : n);
  const repoTotal = files.reduce((a, [, n]) => a + n, 0);
  const total = files.reduce((a, e) => a + shipped(e), 0);
  if (total > TOTAL) {
    const top = [...files].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, n]) => `${f} ${fmt(n)}`).join(', ');
    budgetErr.push(`the published set is ${bytes(total)} in ${files.length} files, as shipped, over its ceiling of ${bytes(TOTAL)} (largest: ${top})`);
  }
  // A budget is a number someone chose, not a measurement copied in: every ceiling is whole kB (TOTAL tenths of an MB), and its
  // note is one line. Byte-exact ceilings (zero headroom, so every edit raised them) and notes that merges concatenated
  // (TOTAL's had grown to 7 MB, two thirds of this file) made block 17 a ledger instead of a budget.
  for (const [k, v] of [...Object.entries(BUDGET), ...Object.entries(FILES)]) if (v % kB) budgetErr.push(`${k}: the ceiling ${bytes(v)} is not whole kB (set a budget, not a measurement)`);
  if (TOTAL % (MB / 10)) budgetErr.push(`TOTAL ${bytes(TOTAL)} is not a tenth of an MB`);
  {
    const src = readFileSync(join(ROOT, 'scripts/check.mjs'), 'utf8');
    const block = src.slice(src.indexOf('/* 17 — asset' + ' budgets */'), src.indexOf('/* 17c — first-load' + ' weight per page */'));
    const long = block.split('\n').filter((l) => l.includes('//') && l.length > 240).length;
    if (long) budgetErr.push(`${long} line(s) of block 17 run past 240 characters: a ceiling's note is one line (its history is in git)`);
  }
  budgetErr.length ? bad('asset budgets: ' + budgetErr.join('; '))
    : ok(`asset budgets: largest file per folder ${largest.join(', ')}; single files ${singles.join(', ')}; ${nHashed} files hashed, no two alike (OFL.txt aside); ${cards.length} share cards ≤ ${fmt(OG)}; published ${fmt(total)} of ${fmt(TOTAL)} as shipped (CSS and JS without comments; ${fmt(repoTotal)} in the repository)`);
}

/* 17c — first-load weight per page */
// What a visitor pays before a page can paint and run: the page itself, its stylesheets, its scripts and what it
// preloads, gzipped as the hosts serve text (fonts and images count as stored). Block 17 holds each file; this holds
// the sum, which grows when a shared sheet, a script or a preloaded face grows on every page at once, and which no
// single-file ceiling sees. Budgets are by page kind, in whole kB, set on 2026-11-27 at about 10% over the heaviest page
// of each kind; lower them as pages get lighter. The first that matches a page is its own.
{
  const { gzipSync } = await import('node:zlib');
  const kB = 1000;
  const WEIGHT = [
    [/^(classique\/)?(en\/|ar\/)?index\.html$/, 238 * kB, 'home'],            // 237.3 kB (fr) on 2026-12-06, the home intro (hub/intro.js + hub/css/intro.css, owner's call on PR); 233 kB before; 232.4 kB (fr) on 2026-12-05, the home hero (round 35; owner: raise slightly); 232 kB before
    [/^(classique\/)?(en\/|ar\/)?tarifs\//, 213 * kB, 'price guide'],          // 212.6 kB (ar) on 2026-12-05, comfort switches (owner: raise the small ones); 212 kB before
    [/^404\.html$/, 125 * kB, '404'],                            // 124.2 kB on 2026-12-05: the comfort rules in styles.css (9tf75d); the chat stays off this page (owner, 2026-12-05); 123,800 B before
    [/^((en|ar)\/)?hub\/(index|monde|fabrique|histoire|banque)\.html$|^((en|ar)\/)?hub\/lanterne\//, 345 * kB, 'Studio and Librairie'], // 333 kB (ar web3-modules) on 2026-11-30 after the Studio sheet's split (scripts/lib/studio-sheets.mjs); 380 before, at 372 (ar hub/index.html)
    [/./, 170 * kB, 'other pages'],                                // 152 kB (hub/bible)
  ];
  const cache = new Map();
  const cost = (f) => {
    if (!cache.has(f)) { const b = readFileSync(f); cache.set(f, /\.(woff2|webp|png|jpe?g|avif|mp[34])$/i.test(f) ? b.length : gzipSync(b, { level: 9 }).length); }
    return cache.get(f);
  };
  const errs = [], heaviest = new Map();
  for (const page of [...PAGES, ...LEGACY_PAGES]) {
    const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
    const refs = new Set();
    for (const [t] of html.matchAll(/<link\b[^>]*>/g)) if (/\brel="(stylesheet|preload|modulepreload)"/.test(t)) { const h = /\bhref="([^"]+)"/.exec(t); if (h) refs.add(h[1]); }
    for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) refs.add(m[1]);
    let n = cost(join(ROOT, page));
    for (const r of refs) {
      if (/^(https?:)?\/\//.test(r) || r.startsWith('data:')) continue;   // third-party (the Google tag) and inline: not ours to weigh here
      const f = r.startsWith('/') ? join(ROOT, r.split(/[?#]/)[0]) : join(ROOT, dirname(page), r.split(/[?#]/)[0]);
      if (existsSync(f)) n += cost(f);   // a missing reference is block 3's failure
    }
    const [, cap, kind] = WEIGHT.find(([re]) => re.test(page));
    if (n > cap) errs.push(`${page} loads ${(n / kB).toFixed(1)} kB first (gzip), over the ${kind} budget of ${cap / kB} kB`);
    if (!heaviest.has(kind) || heaviest.get(kind)[1] < n) heaviest.set(kind, [page, n, cap]);
  }
  errs.length ? bad('first-load weight: ' + errs.join('; '))
    : ok(`first-load weight (page + sheets + scripts + preloads, gzip): ${[...heaviest].map(([k, [p, n, cap]]) => `${k} ${(n / kB).toFixed(0)}/${cap / kB} kB (${p})`).join(', ')}`);
}

/* 17b — hub art and motion */
// hub/ is built on the owner's illustrations (scripts/build-hub-rig.mjs cuts
// them into hub/art), and block 3 reads only src= and href=.
// So here, for hub/index.html and hub/style.css: every file named by a
// srcset, a data-full, a data-anim or a CSS url() exists. Every <img> has an
// alt attribute (empty on decoration) and width and height, except the
// viewer's #lbImg, which app.js sizes from the piece's data-w/data-h before
// it sets the source. An image's width × height is the pixel size of its
// widest candidate (its src and srcset files), so the box the browser
// reserves is the picture's own; a <source> with width/height is held to
// its own widest file, one without them takes its <img>'s box. Each NNNw
// descriptor is the width of the file it names, and every candidate of one
// <img> or <source> has the same aspect ratio, to the pixel (heights are
// rounded at export). data-w/data-h are the data-full file's size, and that
// file has the thumbnail's ratio. Nothing in hub/art goes unreferenced (the
// deploy would publish it for nothing; hub/loops went with 56f29c1, and the
// rig's frames waiting in its <template> count as named).
// Motion: hub/style.css has no `infinite` (comments aside) and the page no
// <video loop>. An animated WebP (an ANIM chunk) plays a finite number of
// times, at most MOTION_MS in all (scripts/hub-art-data.mjs: auto-starting
// motion over 5 s needs a pause control, WCAG 2.2.2, and the loops have
// none): loop count ≥ 1 (0 is forever) and loop count × the sum of its
// frame durations ≤ MOTION_MS, a frame of 10 ms or less counting as 100 ms,
// as browsers play it. It is named only by a data-anim, never as a src,
// srcset or link, so it starts only when app.js swaps it in: on view, and
// never with reduced motion. That <img>'s <picture> holds a
// (prefers-reduced-motion: reduce) <source> naming a still, the <img>'s src
// is a still, and the animation is the size of the <img>'s box.
// the Studio's pieces a page loads after hub/style.css (scripts/lib/studio-sheets.mjs), as files
const studioPieces = (page) => (piecesFor(page.replace(/^hub\//, '')) || []).map((k) => `hub/${PIECES[k]}`);
// the Studio (hub/) and the character bible (hub/bible/), each against its own page, sheet and folders
for (const spec of [
  { page: 'hub/index.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], extra: [...studioPieces('hub/index.html'), 'hub/css/carte.css'], name: 'the Studio' },
  { page: 'hub/manuel.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], name: 'the old manual (a forwarding stub since 2026-11-21)' },
  // La Librairie Lanterne (2026-11-21): the shelf and each published atlas, a level down, the Studio's sheet and its own
  ...LANTERNE_PAGES.map((page) => ({ page, sheet: 'hub/style.css', base: 'hub/lanterne', DIRS: [], extra: [...studioPieces(page), 'hub/css/lanterne.css', ...(page === 'hub/lanterne/enquetes.html' ? ['hub/css/enquetes.css'] : [])], name: page === 'hub/lanterne/index.html' ? 'the Librairie (shelf)' : `the Librairie (${page.slice(13, -5)})` })),
  { page: 'hub/monde.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], extra: studioPieces('hub/monde.html'), name: 'the world' },
  { page: 'hub/fabrique.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], extra: studioPieces('hub/fabrique.html'), name: 'the making page' },
  { page: 'hub/histoire.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], extra: [...studioPieces('hub/histoire.html'), 'hub/css/histoire.css'], name: 'the story (La dernière page)' },
  { page: 'hub/banque.html', sheet: 'hub/style.css', base: 'hub', DIRS: [], extra: [...studioPieces('hub/banque.html'), 'hub/css/banque.css', 'hub/css/banque-run.css'], name: 'the banking course' },
  { page: 'hub/bible/index.html', sheet: 'hub/bible/style.css', base: 'hub/bible', DIRS: ['hub/bible/art'], name: 'the bible' },
  // the three brand books (R09): one sheet, each page's own img folder
  { page: 'hub/brand/almaflow/index.html', sheet: 'hub/brand/style.css', base: 'hub/brand/almaflow', DIRS: ['hub/brand/almaflow/img'], extra: ['hub/brand/almaflow/social.css'], name: 'the AlmaFlow brand book' },
  { page: 'hub/brand/alliance/index.html', sheet: 'hub/brand/style.css', base: 'hub/brand/alliance', DIRS: ['hub/brand/alliance/img'], extra: ['hub/brand/alliance/alliance.css'], name: 'the Alliance Travel brand book' },
  { page: 'hub/brand/traveler/index.html', sheet: 'hub/brand/style.css', base: 'hub/brand/traveler', DIRS: ['hub/brand/traveler/img'], extra: ['hub/brand/traveler/social.css'], name: 'the Traveler codex' },
  { page: 'hub/brand/numidea/index.html', sheet: 'hub/brand/style.css', base: 'hub/brand/numidea', DIRS: [], extra: ['hub/brand/numidea/social.css'], name: 'the Numidea brand identity' },
]) {
  const { MOTION_MS } = await import('./hub-art-data.mjs');
  const hubErr = [];
  const { page, sheet, DIRS } = spec;
  const src = read(page).replace(/<!--[\s\S]*?-->/g, '');
  const cssSrc = [sheet, ...(spec.extra || [])].map((f) => read(f)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const at = (tag, k) => (new RegExp(`\\s${k}="([^"]*)"`).exec(tag) || [])[1];
  const local = (u) => u && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u);
  const path = (u) => normalize(join(spec.base, u.split(/[?#]/)[0])).replace(/\\/g, '/');
  // how each file is named (src, srcset, data-full, data-anim, href, url): an
  // animated file may only be a data-anim
  const named = new Map();
  const name = (u, how) => { if (!local(u)) return null; const f = path(u); (named.get(f) || named.set(f, new Set()).get(f)).add(how); return f; };
  const missingFiles = new Set();
  const exists = (f) => { if (existsSync(join(ROOT, f))) return true; missingFiles.add(f); return false; };
  // pixel size: WebP and SVG (fileSize, top of the file), PNG from its IHDR, AVIF from its ispe box (2026-11-28: the
  // game menu's figure, ../assets/menu/yasser-full*.avif, came to the Studio with the menu)
  const px = (f) => {
    const b = readFileSync(join(ROOT, f));
    if (/\.avif$/.test(f)) { const i = b.indexOf('ispe', 0, 'latin1'); return i < 0 ? [NaN, NaN] : [b.readUInt32BE(i + 8), b.readUInt32BE(i + 12)]; }
    return b.toString('latin1', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : fileSize(f).map(Math.round);
  };
  // an animated WebP's loop count and play time, from its RIFF chunks (ANIM:
  // background colour, then the loop count, 16 bits; each ANMF: x, y, width-1,
  // height-1, then the frame's duration, 24 bits); null when it is not animated
  const anim = (f) => {
    const b = readFileSync(join(ROOT, f));
    if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
    let loop = null, frames = 0, ms = 0;
    for (let i = 12; i + 8 <= b.length;) {
      const id = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4);
      if (id === 'ANIM') loop = b.readUInt16LE(i + 8 + 4);
      if (id === 'ANMF') { const d = b.readUIntLE(i + 8 + 12, 3); frames++; ms += d <= 10 ? 100 : d; }
      i += 8 + n + (n & 1);
    }
    return loop === null ? null : { loop, frames, ms };
  };
  const ratioOk = ([w, h], [W, H]) => Math.abs(h - (w * H) / W) <= 1;
  // one <img> or <source>: its candidates exist, NNNw = file width, one ratio;
  // returns the widest candidate's size (or null when a file is missing)
  const candidates = (label, tag, extra = []) => {
    const list = [...srcset(at(tag, 'srcset')).map((c) => ({ ...c, how: 'srcset' })), ...extra];
    const sized = [];
    for (const c of list) {
      const f = name(c.u, c.how);
      if (!f || !exists(f)) continue;
      if (/\.svg$/.test(f)) continue;   // a drawing has a viewBox, not a pixel size: build-hub writes its box from it
      const wh = px(f);
      if (!wh.every(Number.isFinite)) { hubErr.push(`${label}: cannot read the size of ${f}`); continue; }
      if (c.d && /^\d+w$/.test(c.d) && parseInt(c.d) !== wh[0]) hubErr.push(`${label}: ${c.u} ${c.d}, but the file is ${wh[0]} px wide`);
      sized.push([c.u, wh]);
    }
    if (!sized.length || sized.length < list.filter((c) => local(c.u)).length) return null;
    const widest = sized.reduce((a, c) => (c[1][0] > a[1][0] ? c : a))[1];
    for (const [u, wh] of sized) if (!ratioOk(wh, widest)) hubErr.push(`${label}: ${u} is ${wh.join('×')}, not the ${widest.join('×')} ratio of the others`);
    return widest;
  };
  let nImg = 0, nSource = 0;
  const animRefs = [];
  // <img> and <source>, each with the <picture> it is in (if any)
  const pictures = [...src.matchAll(/<picture\b[\s\S]*?<\/picture>/g)].map((m) => [m.index, m.index + m[0].length, m[0]]);
  const pictureOf = (i) => (pictures.find(([a, z]) => i > a && i < z) || [])[2];
  for (const m of src.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0], id = at(tag, 'id'), label = `<img ${id ? '#' + id : at(tag, 'src')}>`;
    nImg++;
    if (at(tag, 'alt') === undefined) hubErr.push(`${label} has no alt (alt="" on decoration)`);
    const w = Number(at(tag, 'width')), h = Number(at(tag, 'height'));
    if (id !== 'lbImg' && !(w > 0 && h > 0)) hubErr.push(`${label} has no width and height (its box is not reserved)`);
    const widest = candidates(label, tag, local(at(tag, 'src')) ? [{ u: at(tag, 'src'), how: 'src' }] : []);
    if (widest && w && h && (widest[0] !== w || widest[1] !== h)) hubErr.push(`${label}: width/height ${w}×${h}, but its widest file is ${widest.join('×')}`);
    const pic = pictureOf(m.index);
    for (const s of pic ? pic.match(/<source\b[^>]*>/g) || [] : []) {
      nSource++;
      const sw = Number(at(s, 'width')), sh = Number(at(s, 'height')), sl = `${label} <source media="${at(s, 'media') || ''}">`;
      const top = candidates(sl, s);
      if (!top) continue;
      if (sw || sh) { if (top[0] !== sw || top[1] !== sh) hubErr.push(`${sl}: width/height ${sw}×${sh}, but its widest file is ${top.join('×')}`); }
      else if (w && h && !ratioOk([w, h], top)) hubErr.push(`${sl}: no width/height, and its ${top.join('×')} files do not have the <img>'s ${w}×${h} ratio`);
    }
    const a = at(tag, 'data-anim');
    if (a !== undefined) {
      const f = name(a, 'data-anim');
      if (!f || !exists(f)) continue;
      animRefs.push(f);
      const still = (pic || '').match(/<source\b[^>]*media="\(prefers-reduced-motion: ?reduce\)"[^>]*>/);
      const stillFile = still && local(srcset(at(still[0], 'srcset'))[0]?.u) && path(srcset(at(still[0], 'srcset'))[0].u);
      if (!stillFile) hubErr.push(`${label}: data-anim without a (prefers-reduced-motion: reduce) <source> in its <picture> naming the still`);
      else if (existsSync(join(ROOT, stillFile)) && anim(stillFile)) hubErr.push(`${label}: its reduced-motion <source> ${stillFile} is animated`);
      if (local(at(tag, 'src')) && existsSync(join(ROOT, path(at(tag, 'src')))) && anim(path(at(tag, 'src')))) hubErr.push(`${label}: its src is animated (the still goes there; the animation in data-anim)`);
      const wh = px(f);
      if (w && h && (wh[0] !== w || wh[1] !== h)) hubErr.push(`${label}: data-anim ${f} is ${wh.join('×')}, not the <img>'s ${w}×${h}`);
      if (!anim(f)) hubErr.push(`${label}: data-anim ${f} is not an animation`);
    }
  }
  // data-full (the viewer's large file) and its data-w/data-h; the thumbnail inside has its ratio
  let nFull = 0;
  for (const m of src.matchAll(/<(\w+)\b[^>]*\sdata-full="[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) {
    const tag = /^<[^>]*>/.exec(m[0])[0], full = at(tag, 'data-full'), label = `data-full="${full}"`;
    nFull++;
    const f = name(full, 'data-full');
    if (!f || !exists(f)) continue;
    const wh = px(f), dw = Number(at(tag, 'data-w')), dh = Number(at(tag, 'data-h'));
    if (dw !== wh[0] || dh !== wh[1]) hubErr.push(`${label}: data-w/data-h ${at(tag, 'data-w')}×${at(tag, 'data-h')}, but the file is ${wh.join('×')}`);
    const thumb = /<img\b[^>]*>/.exec(m[2]);
    const tw = thumb && Number(at(thumb[0], 'width')), th = thumb && Number(at(thumb[0], 'height'));
    if (tw && th && !ratioOk([tw, th], wh)) hubErr.push(`${label}: ${wh.join('×')} is not the ratio of its thumbnail (${tw}×${th})`);
  }
  // the other names a file can go by: links (the viewer's no-script fallback) and the stylesheet's url()s
  for (const m of src.matchAll(/\shref="([^"]+)"/g)) if (local(m[1]) && new RegExp('^' + spec.base + '/(?:art|loops)/').test(path(m[1]))) name(m[1], 'href');
  let nUrl = 0;
  // (a url() is read from its own sheet's folder: the night cases' sheet is in hub/css, a level under the Studio's)
  for (const [own, m] of [sheet, ...(spec.extra || [])].flatMap((f) => [...read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => [f, m]))) {
    if (!local(m[2])) continue;
    nUrl++;
    const f = normalize(join(dirname(own), m[2].split(/[?#]/)[0])).replace(/\\/g, '/');
    (named.get(f) || named.set(f, new Set()).get(f)).add('url()');
    exists(f);
  }
  if (missingFiles.size) hubErr.push('missing files: ' + [...missingFiles].join(', '));
  // nothing unreferenced; every animation finite, at most MOTION_MS, and only a data-anim
  const published = DIRS.flatMap((d) => (existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).map((e) => d + '/' + e) : []));
  const idle = published.filter((f) => !named.has(f));
  if (idle.length) hubErr.push(`files nothing on the page names (published for nothing): ${idle.join(', ')}`);
  const loops = [];
  for (const f of new Set([...published, ...named.keys()].filter((f) => /\.webp$/i.test(f) && existsSync(join(ROOT, f))))) {
    const a = anim(f);
    if (!a) continue;
    const total = a.loop * a.ms;
    if (a.loop < 1) hubErr.push(`${f} plays forever (loop count 0)`);
    else if (total > MOTION_MS) hubErr.push(`${f} moves for ${a.loop} × ${a.ms} ms = ${total} ms, over ${MOTION_MS} ms`);
    const other = [...(named.get(f) || [])].filter((h) => h !== 'data-anim');
    if (other.length) hubErr.push(`${f} is animated and named as ${other.join(', ')}: only a data-anim may name an animation`);
    loops.push(`${basename(f, '.webp')} ${a.loop} × ${a.ms} ms`);
  }
  if (/\binfinite\b/i.test(cssSrc)) hubErr.push(`${sheet} has an infinite animation (nothing on the hub moves forever)`);
  // braces balance, and never close more than was opened: a block that loses its closing brace swallows every rule after it into its own @media (on 2026-11-16 a moved block did, and the phone viewer's rules applied under 360px only)
  {
    let depth = 0, low = 0;
    for (const ch of cssSrc.replace(/"[^"\n]*"|'[^'\n]*'/g, '')) { if (ch === '{') depth++; else if (ch === '}' && --depth < low) low = depth; }
    if (depth !== 0 || low < 0) hubErr.push(`${sheet}: its braces do not balance (${depth > 0 ? depth + ' left open' : low < 0 ? 'a closing brace with nothing open' : 'unbalanced'})`);
  }
  if (/<video\b[^>]*\sloop\b/i.test(src)) hubErr.push(`${page} has a <video loop>`);
  hubErr.length ? bad(`hub art and motion (${spec.name}): ` + hubErr.join('; '))
    : ok(`hub art and motion (${spec.name}): ${nImg} images and ${nSource} sources, each with alt, its box = its widest file, w descriptors and ratios true; ${nFull} viewer files sized; ${nUrl} CSS url()s; ${published.length} files in ${DIRS.join(" and ") || "no art folder"}, all named; ${animRefs.length} animations, each a data-anim with a reduced-motion still, finite and ≤ ${MOTION_MS} ms (${loops.join(', ')}); no infinite, no <video loop>`);
}

/* 17c — the Studio's sheets, page by page */
// hub/style.css is the shell; the pieces in hub/css (studio, monde, manuel,
// web3-labs) load only on the pages scripts/lib/studio-sheets.mjs gives them,
// right after style.css (2026-11-30, the split). Every built page that links
// style.css (hub/, en/hub/, ar/hub/) links exactly its map's pieces, in order,
// as the links straight after it; the map names no page that is not built; and
// no page shows a class (class="…" in its markup) that only a piece it does not
// load styles, the drift a page change or a moved rule would bring.
{
  const errs = [];
  const SHEET_RE = new RegExp(`^hub/(?:style\\.css|${Object.values(PIECES).map((f) => f.replace(/[.]/g, '\\.')).join('|')})$`);
  const walk = (d) => existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.html') ? [`${d}/${e.name}`] : []) : [];
  // each piece's selectors, with the classes each needs (what sits in :is(), :not(), :has() or an attribute is left out: looser)
  const selectorsOf = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@[a-z-]*keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/(?:^|[{};])\s*([^{}@;]+)\{/g)]
    .flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((text) => text.trim()).filter(Boolean)
    .map((text) => { let x = text.replace(/\[[^\]]*\]/g, ''); for (let i = 0; i < 4; i++) x = x.replace(/:[a-z-]+\([^()]*\)/g, ''); return { text, cls: [...x.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((t) => t[1]) }; });
  const selectors = new Map();
  for (const [k, f] of Object.entries(PIECES)) {
    if (!existsSync(join(ROOT, 'hub', f)) || !read(`hub/${f}`).trim()) { errs.push(`hub/${f} (the ${k} piece) is missing or empty`); continue; }
    selectors.set(f, selectorsOf(read(`hub/${f}`)));
  }
  const seen = new Set();
  let nPages = 0, nLinks = 0;
  for (const file of [...walk('hub'), ...walk('en/hub'), ...walk('ar/hub')]) {
    const html = read(file).replace(/<!--[\s\S]*?-->/g, '');
    const links = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map((m) => ({ tag: m[0], at: m.index, end: m.index + m[0].length, f: (/\shref="([^"?#]+)/.exec(m[0]) || [])[1] }))
      .map((l) => ({ ...l, path: l.f && posix.normalize(posix.join(posix.dirname(file), l.f)) }));
    const ours = links.filter((l) => l.path && SHEET_RE.test(l.path));
    if (!ours.length || ours[0].path !== 'hub/style.css') { if (ours.length) errs.push(`${file} links ${ours[0].path} without hub/style.css first`); continue; }
    const page = file.replace(/^(?:en|ar)\//, '').replace(/^hub\//, '');
    const want = piecesFor(page);
    if (!want) { errs.push(`${file} links hub/style.css but scripts/lib/studio-sheets.mjs has no entry for hub/${page}`); continue; }
    seen.add(page); nPages++; nLinks += ours.length;
    const got = ours.map((l) => l.path), exp = ['hub/style.css', ...want.map((k) => `hub/${PIECES[k]}`)];
    if (got.join() !== exp.join()) errs.push(`${file} links ${got.join(', ')}; the map gives ${exp.join(', ')}`);
    else for (let i = 1; i < ours.length; i++) if (!/^\s*$/.test(html.slice(ours[i - 1].end, ours[i].at))) errs.push(`${file}: ${ours[i].path} does not follow ${ours[i - 1].path} straight away (the cascade's order)`);
    if (file.startsWith('hub/')) {
      // a selector all of whose classes the page's markup shows, in a piece the page does not load
      const shown = new Set([...html.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean));
      const lost = [];
      for (const [k, f] of Object.entries(PIECES)) if (!want.includes(k)) for (const sel of selectors.get(f) || [])
        if (sel.cls.length && sel.cls.every((c) => shown.has(c))) lost.push(`${sel.text} (${f})`);
      if (lost.length) errs.push(`hub/${page} shows what only a piece it does not load styles: ${lost.slice(0, 6).join('; ')}${lost.length > 6 ? ` and ${lost.length - 6} more` : ''}`);
    }
  }
  for (const k of Object.keys(SHEET_PAGES)) if (!k.includes('*') && !seen.has(k)) errs.push(`scripts/lib/studio-sheets.mjs names hub/${k}, which no built page is`);
  errs.length ? bad('the Studio\'s sheets: ' + errs.join('; '))
    : ok(`the Studio's sheets: ${nPages} pages link style.css and exactly their pieces (${nLinks} links, scripts/lib/studio-sheets.mjs), in order; no page shows a class only an unloaded piece styles`);
}

/* 18 — SEO and structured data */
// What a search engine and a link preview read, page by page (PAGES).
// 404.html is served for every missing URL, so it must be noindex and stay
// out of the sitemap, as do the WorkspaceHQ embeds (EXTRA_PAGES), which
// robots.txt must leave crawlable so the noindex is read; noindex counts in
// any robots meta (robots, googlebot, bingbot…); every other page is
// indexable and carries one <title>,
// one meta description of 50-160 characters (in the page's own language for
// index.html, en/ and ar/: that language's I18N meta.desc; in every language
// a generated page switches to: its inline ui.desc), og:title,
// og:description, og:image, og:url (the page's own URL),
// og:type, twitter:card and twitter:image, with og:image:width/height equal
// to the image file's own size (read from its header). Every page has
// exactly one <h1>; legal/, which carries its three languages in the body,
// one per language block. legal/ is checked from its template
// (renderLegal) while it is unpublished, so publishing it cannot turn this
// red. robots.txt names BASE/sitemap.xml and disallows none of the
// sitemap's URLs (?lang= versions included) for a search engine ('*',
// Googlebot, Bingbot), whether served at the host root (the mirrors) or
// under PAGES_BASE's path (the Pages mirror). The hreflang alternates in a page's head equal its
// sitemap entry's. The studio's ProfessionalService JSON-LD states name,
// url, locality, country and telephone, and index.html describes the site
// itself in a WebSite object (name = og:site_name, url, the three languages).
{
  const seoErr = [];
  const err = (f, msg) => seoErr.push(`${f}: ${msg}`);
  const attrs = (tag) => Object.fromEntries([...tag.matchAll(/\s([a-zA-Z:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1].toLowerCase(), norm(m[2])]));
  const metasOf = (head) => {
    const out = {};
    for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
      const a = attrs(m[0]), k = a.name || a.property;
      if (k && a.content != null) (out[k.toLowerCase()] ||= []).push(a.content);
    }
    return out;
  };
  const altsOf = (head) => [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]))
    .filter((a) => /\balternate\b/i.test(a.rel || '') && a.hreflang).map((a) => `${a.hreflang} ${a.href}`).sort().join(' | ');
  const len = (s) => [...norm(s)].length;
  const descOk = (s) => typeof s === 'string' && len(s) >= 50 && len(s) <= 160;
  // width × height from the file's header: JPEG (the first SOFn segment),
  // PNG (IHDR), WebP and SVG (fileSize, top of the file)
  const imgSize = (file) => {
    const b = readFileSync(join(ROOT, file));
    if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) break;
        const mk = b[i + 1];
        if (mk === 0xff) { i++; continue; }                                   // fill byte
        if (mk === 0x01 || (mk >= 0xd0 && mk <= 0xd8)) { i += 2; continue; }  // no length
        if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + b.readUInt16BE(i + 2);
      }
      return [NaN, NaN];
    }
    if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    return fileSize(file);
  };
  // a sitemap's entries: loc → its alternates, in altsOf's form
  const unXml = (s) => s.replace(/&amp;/g, '&');
  const sitemapOf = (xml) => new Map([...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => [
    unXml((/<loc>([^<]+)<\/loc>/.exec(m[1]) || [])[1] || ''),
    [...m[1].matchAll(/<xhtml:link\b[^>]*>/g)].map((x) => attrs(x[0])).map((a) => `${a.hreflang} ${unXml(a.href)}`).sort().join(' | '),
  ]));
  const smap = sitemapOf(read('sitemap.xml'));
  // noindex in any robots directive meta: robots, or one crawler's
  // (googlebot, bingbot, googlebot-news…), which removes the page as surely
  const NOINDEX = /\b(noindex|none)\b/i;
  const noindexOf = (meta) => Object.entries(meta).some(([k, v]) => /^robots$|bot/i.test(k) && v.some((r) => NOINDEX.test(r)));
  // <h1>: one per page. A page that carries every language in its body (one
  // <div lang> block per language, html[lang] shows one: legal/) has one per
  // block and none outside them; the last block runs to </main>.
  const h1Gaps = (body) => {
    const n = (s) => (s.match(/<h1\b/gi) || []).length;
    const at = [...body.matchAll(/<div\b[^>]*\slang="([a-z]{2})"[^>]*>/gi)];
    if (at.length !== LANGS.length || !LANGS.every((l) => at.some((m) => m[1] === l))) return n(body) === 1 ? [] : [`${n(body)} <h1> (want exactly one)`];
    const stop = body.search(/<\/main>/i), last = stop < 0 ? body.length : stop;
    const out = at.map((m, i) => [m[1], n(body.slice(m.index, i + 1 < at.length ? at[i + 1].index : last))])
      .filter(([, c]) => c !== 1).map(([l, c]) => `${c} <h1> in its [lang="${l}"] block (want exactly one per language)`);
    const outside = n(body.slice(0, at[0].index)) + n(body.slice(last));
    return outside ? out.concat(`${outside} <h1> outside its language blocks`) : out;
  };
  const indexable = [];
  // f: the page's path (its URL, its sitemap entry); label: how errors name it
  const seoPage = (f, raw, map, label = f) => {
    const err = (_, msg) => seoErr.push(`${label}: ${msg}`);
    const src = raw.replace(/<!--[\s\S]*?-->/g, '');
    const end = src.search(/<\/head>/i), head = end < 0 ? '' : src.slice(0, end);
    const meta = metasOf(head), url = BASE + f.replace(/index\.html$/, '');
    const titles = [...head.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
    if (titles.length !== 1 || !norm(titles[0][1])) err(f, `${titles.length} <title> in the head (want one, not empty)`);
    for (const g of h1Gaps(src.replace(/<script\b[\s\S]*?<\/script>/gi, ''))) err(f, g);
    const noindex = noindexOf(meta);
    if (NOINDEX_PAGES.includes(f)) {
      if (!noindex) err(f, f === 'hub/brand/numidea/index.html' ? 'is the Numidea brand book, a draft unlinked until the owner signs it off (Q-04): it needs <meta name="robots" content="noindex">' : f === '404.html' ? 'is served for every missing URL: it needs <meta name="robots" content="noindex">' : 'forwards the old manual\'s addresses (2026-11-21): it needs <meta name="robots" content="noindex">');
      if (map.has(url)) err(f, 'is noindex but listed in sitemap.xml');
      return;
    }
    if (noindex) { err(f, 'is noindex, yet it is published and in the sitemap'); return; }
    indexable.push(f);
    const desc = meta.description || [];
    if (desc.length !== 1 || !descOk(desc[0])) err(f, `meta description ${desc.length === 1 ? len(desc[0]) + ' characters' : '×' + desc.length} (want one, 50-160 characters)`);
    // the descriptions the page's dictionary puts in its place: a language
    // page's own (the one baked into it: the home's meta.desc and title, the
    // price guide's tarifs.desc and tarifs.title), a switching page's three
    const lang = STATIC_LANG[f] || TARIFS_LANG[f];
    const own = lang ? { [lang]: DICT[lang] } : (() => {
      const m = /<script type="application\/json" id="i18n">([\s\S]*?)<\/script>/.exec(src);
      try { return m ? JSON.parse(m[1]) : null; } catch { return null; }        // block 7 reports bad JSON
    })();
    const dkey = STATIC_LANG[f] ? 'meta.desc' : TARIFS_LANG[f] ? 'tarifs.desc' : 'ui.desc';
    const tkey = STATIC_LANG[f] ? 'title' : TARIFS_LANG[f] ? 'tarifs.title' : 'ui.title';
    if (own) for (const l of LANGS) {
      const d = own[l]?.[dkey], t = own[l]?.[tkey];
      if (d != null && !descOk(d)) err(f, `${dkey} (${l}) is ${len(d)} characters (want 50-160)`);
      if (t != null && !norm(t)) err(f, `${tkey} (${l}) is empty`);
    }
    for (const k of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'twitter:card', 'twitter:image']) {
      const v = meta[k] || [];
      if (v.length !== 1 || !v[0]) err(f, `${k} ${v.length ? '×' + v.length : 'missing'} (want one, not empty)`);
    }
    if (meta['og:url']?.[0] && meta['og:url'][0] !== url) err(f, `og:url ${meta['og:url'][0]} is not the page's own URL ${url}`);
    for (const k of ['og:image', 'twitter:image']) {
      const v = meta[k]?.[0];
      if (!v) continue;
      if (!v.startsWith(BASE) || !existsSync(join(ROOT, v.slice(BASE.length).split(/[?#]/)[0]))) { err(f, `${k} ${v} is not a published file under ${BASE}`); continue; }
      if (k !== 'og:image') continue;
      const [w, h] = imgSize(v.slice(BASE.length).split(/[?#]/)[0]);
      const [mw, mh] = [meta['og:image:width']?.[0], meta['og:image:height']?.[0]];
      if (Number(mw) !== w || Number(mh) !== h) err(f, `og:image:width/height ${mw ?? 'missing'}×${mh ?? 'missing'} ≠ the file's ${w}×${h}`);
    }
    // hreflang: the head and the page's sitemap entry name the same set (the
    // entries of its ?lang= versions repeat it: renderSitemap, check 6)
    const alts = altsOf(head);
    if (!map.has(url)) err(f, `not in sitemap.xml (${url})`);
    else if (map.get(url) !== alts) err(f, `hreflang in the head [${alts || 'none'}] ≠ sitemap.xml [${map.get(url) || 'none'}]`);
  };
  for (const f of PAGES) seoPage(f, read(f), smap);
  // legal/ is held back until the owner's fields are in (LEGAL_PUBLISHED), so
  // its template is checked now: the preview render without the preview's
  // noindex, against the sitemap the published set would have
  if (!LEGAL_PUBLISHED) {
    const tpl = renderLegal(LEGAL, { preview: true });
    const live = tpl.replace(/<meta name="robots" content="noindex">\n/, '');
    if (live === tpl) seoErr.push('legal template: the preview no longer adds <meta name="robots" content="noindex"> as this check expects');
    seoPage('legal/index.html', live, sitemapOf(renderSitemap([...PAGES, 'legal/index.html'])), 'legal template (scripts/build-legal.mjs)');
  }
  // the WorkspaceHQ embeds (EXTRA_PAGES) are published but only framed by
  // its page: each keeps its noindex and stays out of the sitemap (and
  // crawlable, below, or a crawler never reads that noindex)
  for (const f of EXTRA_PAGES) {
    const src = read(f).replace(/<!--[\s\S]*?-->/g, ''), end = src.search(/<\/head>/i);
    if (!noindexOf(metasOf(end < 0 ? '' : src.slice(0, end)))) seoErr.push(`${f}: is only framed by workspacehq/, so it needs <meta name="robots" content="noindex">`);
    if ([BASE + f, BASE + f.replace(/\.html$/, '')].some((u) => smap.has(u))) seoErr.push(`${f}: is noindex but listed in sitemap.xml`);
  }
  // robots.txt: the sitemap line, and no published URL disallowed for a
  // search engine. Every sitemap <loc>, its ?lang= versions included (and
  // legal/'s while it is held back), is tested as the mirrors serve it (at the
  // host root) and as the Pages mirror serves it (under PAGES_BASE's path). A crawler obeys
  // the groups that name it, else the '*' group; '*' (every engine without a
  // group of its own), Googlebot and Bingbot are evaluated, so a group for
  // another crawler (User-agent: GPTBot / Disallow: /) is the owner's call.
  // The longest matching rule wins, Allow on a tie, as Google reads it.
  const robots = read('robots.txt');
  if (![...robots.matchAll(/^\s*sitemap\s*:\s*(\S+)\s*$/gim)].some((m) => m[1] === BASE + 'sitemap.xml')) seoErr.push(`robots.txt: no "Sitemap: ${BASE}sitemap.xml" line`);
  const groups = [];
  let group = null, agentLine = false;
  for (const raw of robots.split(/\r?\n/)) {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(raw.replace(/#.*/, ''));
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'user-agent') {
      if (!agentLine) groups.push(group = { agents: [], tokens: [], rules: [] });
      group.agents.push(m[2]); group.tokens.push((/^[\w*-]+/.exec(m[2]) || [''])[0].toLowerCase()); agentLine = true; continue;
    }
    agentLine = false;
    if ((k === 'allow' || k === 'disallow') && group && m[2]) group.rules.push({ allow: k === 'allow', path: m[2], agents: group.agents });
  }
  const rulesOf = (bot) => {
    const named = groups.filter((g) => g.tokens.includes(bot));
    return (named.length ? named : groups.filter((g) => g.tokens.includes('*'))).flatMap((g) => g.rules);
  };
  const robotsRe = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
  const sub = new URL(PAGES_BASE).pathname;
  const locs = [...(LEGAL_PUBLISHED ? smap : sitemapOf(renderSitemap([...PAGES, 'legal/index.html']))).keys()].map((u) => [u, 'published URLs'])
    .concat(EXTRA_PAGES.map((f) => [BASE + f, 'noindex embeds (a blocked page\'s noindex is never read)']));
  const blocked = new Map();
  for (const [loc, kind] of locs) {
    const u = new URL(loc), full = u.pathname + u.search;
    for (const path of new Set([full, full.startsWith(sub) ? '/' + full.slice(sub.length) : full, sub + full.replace(/^\//, '')])) for (const bot of ['*', 'googlebot', 'bingbot']) {
      const hit = rulesOf(bot).filter((r) => robotsRe(r.path).test(path)).sort((a, b) => b.path.length - a.path.length || b.allow - a.allow)[0];
      if (!hit || hit.allow) continue;
      const k = `"Disallow: ${hit.path}" (User-agent: ${hit.agents.join(', ')})\u0000${kind}`;
      if (!blocked.has(k)) blocked.set(k, { paths: new Set(), bots: new Set() });
      blocked.get(k).paths.add(path); blocked.get(k).bots.add(bot === '*' ? 'any engine without its own group' : bot);
    }
  }
  for (const [key, { paths, bots }] of blocked) {
    const [k, kind] = key.split('\u0000'), p = [...paths];
    seoErr.push(`robots.txt: ${k} blocks ${p.length} ${kind}: ${p.slice(0, 4).join(', ')}${p.length > 4 ? ' …' : ''} for ${[...bots].join(', ')}`);
  }
  // JSON-LD: the studio's required properties; the WebSite object on index.html
  const ldOf = (f) => [...read(f).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*\btype=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap((m) => { try { const d = JSON.parse(m[1]); return [].concat(d['@graph'] || d); } catch { return []; } });   // parse errors: the check above
  const isType = (o, t) => [].concat(o?.['@type']).includes(t);
  const filled = (v) => typeof v === 'string' && v.trim() !== '';
  for (const f of PAGES) for (const o of ldOf(f).filter((x) => isType(x, 'ProfessionalService'))) {
    const need = { name: o.name, url: o.url, 'address.addressLocality': o.address?.addressLocality, 'address.addressCountry': o.address?.addressCountry, telephone: o.telephone };
    const gaps = Object.entries(need).filter(([, v]) => !filled(v)).map(([k]) => k);
    if (gaps.length) err(f, 'ProfessionalService JSON-LD lacks ' + gaps.join(', '));
    if (filled(o.url) && o.url !== BASE) err(f, `ProfessionalService url ${o.url} is not ${BASE}`);
  }
  const home = ldOf('index.html');
  if (home.filter((x) => isType(x, 'ProfessionalService')).length !== 1) err('index.html', 'needs one ProfessionalService JSON-LD object');
  const site = home.filter((x) => isType(x, 'WebSite'));
  const siteName = metasOf(read('index.html'))['og:site_name']?.[0];
  if (site.length !== 1) err('index.html', `${site.length} WebSite JSON-LD objects (want one)`);
  else {
    const s = site[0], langs = [].concat(s.inLanguage || []);
    if (!filled(s.name) || s.name !== siteName) err('index.html', `WebSite name "${s.name ?? ''}" ≠ og:site_name "${siteName ?? ''}"`);
    if (s.url !== BASE) err('index.html', `WebSite url ${s.url ?? 'missing'} is not ${BASE}`);
    if ([...langs].sort().join() !== [...LANGS].sort().join()) err('index.html', `WebSite inLanguage [${langs}] ≠ the site's languages [${LANGS}]`);
  }
  // Every site URL in any page's JSON-LD (url, image, logo, the
  // BreadcrumbList items…) is under BASE, so that after a BASE change this
  // names each one still pointing at the old address. Other hosts stay where
  // they belong (sameAs, @context), which these keys never hold.
  const SITE_KEYS = new Set(['url', 'image', 'logo', 'item', '@id', 'mainEntityOfPage', 'contentUrl', 'thumbnailUrl']);
  let ldUrls = 0;
  const walk = (f, v, k) => {
    if (Array.isArray(v)) v.forEach((x) => walk(f, x, k));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, x]) => walk(f, x, kk));
    else if (typeof v === 'string' && SITE_KEYS.has(k) && /^https?:\/\//i.test(v)) { ldUrls++; if (!v.startsWith(BASE)) err(f, `JSON-LD ${k} ${v} is not under ${BASE}`); }
  };
  for (const f of PAGES) for (const o of ldOf(f)) walk(f, o, '');
  // The studio's offers (hasOfferCatalog) are the home's price cards, in
  // order: each Offer's name is the card's <h3> and its min and max are the
  // card's range, so a price changed on the page cannot leave a stale one in
  // the structured data an answer engine quotes.
  for (const f of ['index.html', 'en/index.html', 'ar/index.html']) {
    const studio = ldOf(f).find((x) => isType(x, 'ProfessionalService'));
    const offers = studio?.hasOfferCatalog?.itemListElement || [];
    const cards = [...read(f).matchAll(/<article class="tier\b[^>]*>(?:(?!<\/article>)[\s\S])*?<h3[^>]*>([^<]*)<\/h3>[\s\S]*?<p class="t-range"[^>]*><b>([^<]*)<\/b>/g)]
      .map((m) => ({ name: norm(m[1]), range: m[2].split(/[–-]/).map((x) => Number(x.replace(/\D/g, ''))) }));
    if (!cards.length) { err(f, 'no price cards (article.tier) to hold the offers against'); continue; }
    if (offers.length !== cards.length) { err(f, `${offers.length} JSON-LD offers for ${cards.length} price cards`); continue; }
    offers.forEach((o, i) => {
      const c = cards[i], ps = o.priceSpecification || {};
      if (o.name !== c.name || o.itemOffered?.name !== c.name) err(f, `offer ${i + 1} is named "${o.name}" / "${o.itemOffered?.name}", its card "${c.name}"`);
      if (ps.minPrice !== c.range[0] || ps.maxPrice !== c.range[1] || ps.priceCurrency !== 'DZD') err(f, `offer ${i + 1} (${c.name}) is ${ps.minPrice}–${ps.maxPrice} ${ps.priceCurrency}, its card ${c.range.join('–')} DZD`);
    });
  }
  seoErr.length ? bad('SEO: ' + seoErr.join('; '))
    : ok(`SEO: ${indexable.length} indexable pages${LEGAL_PUBLISHED ? '' : ' (legal/ from its template, until it is published)'} with title, 50-160 character descriptions, og/twitter tags, image sizes and one h1 (per language block on legal/); 404 noindex; robots.txt, hreflang and JSON-LD hold (${ldUrls} JSON-LD site URLs, all under BASE)`);
}

// Kūro's voice (BRAND.md "The world's voice", amended 2026-11-30): a kana or kanji stamp, or a kaomoji, may stand
// only in the game and world keys below. Everything a buyer or a search engine reads (the home, prices, titles,
// descriptions, buttons, the privacy lines) stays in the plain register, so this fails on a stamp anywhere else.
{
  const STAMP = /[々぀-ヿ㐀-鿿ｦ-ﾟ]|\(¬_¬\)|ω/;
  const VOICE = [/^lant\.ui\.game\./, /^lant\.ui\.done$/, /^lant\.enq\.v\.kuro\./, /^lant\.enq\.ring\.kuro\./, /^lant\.cast\./, /^start\.codex\.e\./];
  const flatOf = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) (v && typeof v === 'object' && !Array.isArray(v)) ? flatOf(v, p + k + '.', out) : (out[p + k] = v); return out; };
  const off = [];
  for (const l of ['fr', 'en', 'ar']) {
    for (const [k, v] of Object.entries(flatOf(JSON.parse(read(`hub/src/i18n/${l}.json`)))))
      if (STAMP.test(JSON.stringify(v)) && !VOICE.some((r) => r.test(k))) off.push(`hub ${l} ${k}`);
    for (const [k, v] of Object.entries(DICT[l] || {})) if (STAMP.test(JSON.stringify(v))) off.push(`home ${l} ${k}`);
  }
  for (const f of PAGES) {
    const h = read(f), head = [/<title>([^<]*)<\/title>/.exec(h)?.[1], /<meta name="description" content="([^"]*)"/.exec(h)?.[1]].join(' ');
    if (STAMP.test(head)) off.push(`${f} title or description`);
  }
  off.length ? bad(`Kūro's voice: a stamp or kaomoji outside the game and world keys: ${off.slice(0, 8).join('; ')}${off.length > 8 ? ` and ${off.length - 8} more` : ''}`)
    : ok("Kūro's voice: stamps and kaomoji only in the game and world keys; home, prices, titles and descriptions plain");
}

// NL Brush coverage (2026-12-04, Japanese audit): the "wrong kanji" were glyphs no shipped subset held, so the
// browser drew them from a system font, often in its Chinese form. Every kana or kanji a page can draw must sit in
// the unicode-range of an NL Brush rule: the Studio's sheet (core + world cuts) for the hub, the world, the games and
// their sources; the main sheet (core cut only) for the pages that load assets/fonts.css. The Traveler volume keeps
// its own Noto Serif JP cut. To add a glyph: recut the subset (pyftsubset, see hub/fonts/fonts.css) and its range.
{
  const JA = /[ぁ-ヾ一-鿾]/gu;
  const rangeOf = (css) => {
    const set = new Set();
    for (const m of css.matchAll(/@font-face\s*\{[^}]*font-family:\s*["']NL Brush["'][^}]*\}/g))
      for (const part of (/unicode-range:\s*([^;}]+)/.exec(m[0])?.[1] || '').split(',')) {
        const [a, b] = part.trim().replace(/^U\+/i, '').split('-').map((h) => parseInt(h, 16));
        for (let c = a; c <= (b || a); c++) set.add(c);
      }
    return set;
  };
  const studio = rangeOf(read('hub/fonts/fonts.css')), main = rangeOf(read('assets/fonts.css'));
  const files = (d) => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'traveler' ? [] : files(d + '/' + e.name)) : [d + '/' + e.name]));
  const SRC = [...files('hub'), ...files('assets/arcade'), ...files('carte'), ...files('scene'), ...files('comptoir')]
    .filter((f) => /\.(html|js|json)$/.test(f));
  const MAIN = ['index.html', 'en/index.html', 'ar/index.html', '404.html', 'scene/index.html', 'tarifs/index.html', 'en/tarifs/index.html', 'ar/tarifs/index.html'];
  const miss = [];
  const scan = (f, set) => { const out = [...new Set(read(f).match(JA) || [])].filter((c) => !set.has(c.codePointAt(0))); if (out.length) miss.push(`${f}: ${out.join(' ')}`); };
  SRC.forEach((f) => scan(f, studio));
  MAIN.filter((f) => existsSync(join(ROOT, f))).forEach((f) => scan(f, main));
  miss.length ? bad(`NL Brush coverage: kana or kanji no subset holds (they would fall back to a system font): ${miss.slice(0, 8).join('; ')}`)
    : ok(`NL Brush coverage: every kana and kanji in ${SRC.length} sources sits in the Studio cuts (${studio.size} glyphs), and the ${MAIN.length} main pages use only the core cut (${main.size})`);
}

process.exit(fail);
