/**
 * Shared harness for the browser gates (audit, sweep, vbugs, keys): a static
 * server over the repository root on a free port, and a browser launcher
 * (Chromium; WebKit with PW_BROWSER=webkit or --webkit, see launch()).
 *
 * serve(root, { compress, fallback404 }): compress gzips text as the hosts
 * do; fallback404 answers a missing file the way GitHub Pages, Netlify and
 * Vercel do, with the root's 404.html and status 404 (off by default: then a
 * missing file is an empty 404).
 *
 * Chromium: CHROMIUM_PATH if set; else the newest of this environment's
 * pre-installed builds if there is one; else Playwright's own (CI, a
 * contributor's machine).
 * Every context also stubs the Google tag's hosts (isStubbed below).
 * Always with --font-render-hinting=none. Without it, the binary decides
 * where text wraps: Playwright's default headless shell (what CI gets)
 * forces full hinting, which rounds glyph advances to whole pixels, while the
 * full build follows fontconfig (slight, so fractional advances, as on
 * phones and Macs). Arcanum's French hero at 360px ends a line 0.6px inside
 * its box in one and wraps it in the other, so the audit's fallback-type
 * runs passed here and fail on CI's binary (reproduced with it). With hinting
 * off, the full build and the headless shell, both 141 and 149, give the
 * same 12 results.
 */
import { chromium, webkit } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join, extname, resolve, sep } from 'node:path';
import { ROOT } from '../site.mjs';

const TYPES = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml',
};

// gzip like the hosts do (GitHub Pages gzips every text type): the audit's
// throttled phone profile measures transfer time, and uncompressed text would
// take about 3.5 times as long to arrive as it does in production
const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.xml']);

export async function serve(root = ROOT, { compress = false, fallback404 = false } = {}) {
  const top = resolve(root);
  const send = (q, r, status, file, b) => {
    const head = { 'content-type': TYPES[extname(file)] || 'application/octet-stream' };
    if (compress && TEXT.has(extname(file)) && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) {
      r.writeHead(status, { ...head, 'content-encoding': 'gzip', vary: 'accept-encoding' });
      r.end(gzipSync(b));
      return;
    }
    r.writeHead(status, head);
    r.end(b);
  };
  const srv = createServer(async (q, r) => {
    // only files under root: join() resolves ../ (sent raw or as %2e%2e/%2f),
    // so the resolved path is what gets tested; a malformed %-escape is a 400
    let file;
    try {
      let p = decodeURIComponent(q.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      file = join(top, p);
    } catch { r.writeHead(400); r.end(); return; }
    if (!file.startsWith(top + sep)) { r.writeHead(403); r.end(); return; }
    let b;
    // as the hosts do (vercel.json rewrites, netlify.toml): a file under /en/ or /ar/ that only the French tree holds is
    // served from it (the English and Arabic Studio pages name the French tree's art, sheets and scripts)
    try { b = await readFile(file); } catch {
      const fr = /^\/(?:en|ar)(\/.*)$/.exec(decodeURIComponent(q.url.split('?')[0]));
      if (fr) { try { const f2 = join(top, fr[1].endsWith('/') ? fr[1] + 'index.html' : fr[1]); if (f2.startsWith(top + sep)) { send(q, r, 200, f2, await readFile(f2)); return; } } catch { /* not in the French tree either */ } }
      const page = fallback404 && join(top, '404.html');
      try { if (page) { send(q, r, 404, page, await readFile(page)); return; } } catch { /* no 404.html */ }
      r.writeHead(404); r.end(); return;
    }
    send(q, r, 200, file, b);
  }).listen(0, '127.0.0.1');
  await new Promise((res) => srv.on('listening', res));
  return { base: 'http://127.0.0.1:' + srv.address().port, close: () => srv.close() };
}

// The pre-installed builds live in Playwright's own layout, one folder per
// build number; the newest that has a binary wins (chrome-linux64/ in the
// current builds, chrome-linux/ in older ones), so a new image needs no edit
// here. The number the locked Playwright wants may be absent: then
// CHROMIUM_PATH names the build to use, as the plan's setup facts say.
const PW_BROWSERS = '/opt/pw-browsers';
function localChrome() {
  let builds;
  try { builds = readdirSync(PW_BROWSERS).filter((d) => /^chromium-\d+$/.test(d)); } catch { return undefined; }
  builds.sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)));
  for (const d of builds) {
    for (const bin of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      if (existsSync(join(PW_BROWSERS, d, bin))) return join(PW_BROWSERS, d, bin);
    }
  }
  return undefined;
}
/* The gates paint Arcanum, the default look, unless a run asks otherwise: a
   visitor with nothing stored gets Daylight when the OS prefers light, and
   Playwright's contexts prefer light unless told. So every context and page
   opened through launch() starts with the dark scheme; a run that wants the
   other (keys.mjs's first-visit tests) passes colorScheme itself, and a
   stored theme beats either. */
/* The Google tag (scripts/lib/gtag.mjs) is the one runtime third-party request
   the pages make, and its hosts are the only ones the CSP lets through. The
   gates must not depend on the network, so every context opened through
   launch() answers those hosts with an empty 204 before the request leaves
   the machine: runs stay deterministic and offline, the tag's own script never
   runs, and a page that reached any other host would still be a failed
   request or a third-party request to the audit. isStubbed() says which
   requests were answered that way, so the audit's third-party counter can
   allow exactly these hosts and nothing broader. */
export const STUBBED_HOSTS = ['googletagmanager.com', 'google-analytics.com', 'analytics.google.com'];
export const isStubbed = (url) => {
  try {
    const h = new URL(url).hostname;
    return STUBBED_HOSTS.some((d) => h === d || h.endsWith('.' + d));
  } catch { return false; }
};
const stub = (ctx) => ctx.route((u) => isStubbed(u.href), (r) => r.fulfill({ status: 204, body: '' }));

/* WebKit, Safari's engine (2026-11-27): PW_BROWSER=webkit, or --webkit on a gate's command line, launches
   Playwright's WebKit instead (`npx playwright install --with-deps webkit` first). The Chromium flags (hinting, a
   caller's args, ignoreDefaultArgs) do not apply and are dropped. Gates that drive Chromium's DevTools protocol (CDP:
   the audit's throttled phone, keys, sweep's touch switch, design, hub-mobile) stay on Chromium; vbugs and
   stage-check run on both (check.yml's nightly webkit job). */
export const BROWSER = process.env.PW_BROWSER === 'webkit' || process.argv.includes('--webkit') ? 'webkit' : 'chromium';
export async function launch(opts = {}) {
  let b;
  if (BROWSER === 'webkit') {
    const { args, ignoreDefaultArgs, ...rest } = opts;
    b = await webkit.launch(rest);
  } else {
    const executablePath = process.env.CHROMIUM_PATH || localChrome();
    b = await chromium.launch({ executablePath, ...opts, args: ['--font-render-hinting=none', ...(opts.args || [])] });
  }
  for (const m of ['newContext', 'newPage']) {
    const orig = b[m].bind(b);
    b[m] = async (o = {}) => {
      const made = await orig({ colorScheme: 'dark', ...o });
      await stub(m === 'newPage' ? made.context() : made);
      return made;
    };
  }
  return b;
}
