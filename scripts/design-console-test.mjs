#!/usr/bin/env node
/**
 * The design console, end to end — `npm run console:test` (2026-12-22). Drives the console as a person does and
 * proves that each edit reaches the source file and a page loaded fresh without the console:
 *   pages     every page opens, and all its stylesheet rules are paired with a line of source
 *   style     a field, a dragged handle, one width only, one element only, a removed value, a whole rule
 *   token     one token moves the page, its copies follow
 *   words     French, Arabic, a Studio string; typed on the page itself
 *   markup    a section moved, in the template, on the three languages
 *   code      a file edited by another program shows on the canvas
 *   undo      every step back to the first byte
 *   refusals  bad values, built files, a request from another site: nothing written
 * Works on the checkout itself; every tracked file it touches is put back, then compared.
 *   -- --pages a.html,b.html   fewer pages for the first step;  --pages-only   that step alone
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium } from 'playwright';
import { ROOT, PAGES } from './site.mjs';
import { rules, decls, patchDecls, specificity } from '../tools/design-console/css-edit.js';
import { tags, move } from '../tools/design-console/html-edit.js';

const fails = []; let passed = 0;
const row = (name, ok, info) => { ok ? passed++ : fails.push(name); console.log(`${ok ? '✓' : '✗'} ${name}${info !== undefined && !ok ? '  ' + JSON.stringify(info) : ''}`); };
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

/* the writers alone */
const pd = (b, p) => patchDecls(b, p);
row('writer: a value replaced, the rest untouched', pd('color:red;padding:4px 8px', { padding: '1px' }) === 'color:red;padding:1px');
row('writer: a longhand under a later shorthand moves after it', pd('padding-top:1px;padding:4px', { 'padding-top': '9px' }) === 'padding:4px;padding-top:9px');
row('writer: !important and url() with ; survive', pd('background:url("a;b.png") red!important;x:1', { background: 'blue' }) === 'background:blue!important;x:1');
row('writer: multi-line rules stay multi-line', pd('\n  color: red;\n  top: 0;\n', { left: '1px' }) === '\n  color: red;\n  top: 0;\n  left: 1px;\n', pd('\n  color: red;\n  top: 0;\n', { left: '1px' }));
row('writer: null removes a value', pd('a:1;b:2;c:3', { b: null }) === 'a:1;c:3' && pd('color:red', { color: null }) === '');
row('writer: specificity', String(specificity(':is(.a,#b) :where(.c) a:not(.d)::before')) === '1,1,2', specificity(':is(.a,#b) :where(.c) a:not(.d)::before'));
{ const t = '<ul>\n  <li id="a">1</li>\n  <li id="b">2</li>\n</ul>\n', l = tags(t); row('writer: an element moves with its line', move(t, l[1], l[2], 'after') === '<ul>\n  <li id="b">2</li>\n  <li id="a">1</li>\n</ul>\n'); }

/* every text file the console could write, kept to put back */
const TOUCH = execSync('git ls-files "*.css" "*.html" "*.js" "*.json" "*.mjs"', { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter((f) => f && !/^(audit|knowledge-base|lanterne-later|node_modules)\//.test(f));
const backup = Object.fromEntries(TOUCH.map((f) => [f, readFileSync(join(ROOT, f))]));
const differing = () => TOUCH.filter((f) => !readFileSync(join(ROOT, f)).equals(backup[f]));
let server; const restore = () => { server?.kill(); differing().forEach((f) => writeFileSync(join(ROOT, f), backup[f])); };
process.on('exit', restore); process.on('SIGINT', () => process.exit(130));

const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
server = spawn(process.execPath, [join(ROOT, 'scripts/design-console.mjs'), '--port', String(port)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => server.stdout.once('data', ok));
const BASE = `http://localhost:${port}`, b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const p = await b.newPage({ viewport: { width: 1600, height: 950 } }), errs = [];
p.on('pageerror', (e) => errs.push(e.message));
const ready = (page) => p.waitForFunction((x) => document.body.dataset.ready === x, page, { timeout: 60000 });
const status = (re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#status').textContent), re.source, { timeout: 40000 }).then(() => p.textContent('#status')).catch(async () => 'STILL: ' + (await p.textContent('#status')));
const opened = async (page) => { await p.goto(`${BASE}/tools/design-console/?${Math.random()}#${page}`); await ready(page); };
const fresh = async (page, fn, a, width = 1440) => { const c = await b.newContext({ viewport: { width, height: 900 } }), q = await c.newPage(); await q.route(/google/, (r) => r.abort()); await q.goto(`${BASE}/${page}`); const v = await q.evaluate(fn, a); await c.close(); return v; };
const css = (page, sel, prop, w) => fresh(page, ([s, x]) => getComputedStyle(document.querySelector(s)).getPropertyValue(x), [sel, prop], w);
/* select through Layers, as a person looking for a class does */
const pick = async (find, i = 0) => { await p.click('[data-tab=layers]'); await p.fill('#layerFind', find); await p.locator('#tree .nm').nth(i).click(); await p.waitForFunction((f) => (document.querySelector('#inspector').dataset.for || '').toLowerCase().includes(f), find.replace(/^[a-z0-9]+(?=\.)/, ''), { timeout: 20000 }); };
const set = async (prop, v) => { const f = p.locator(`#inspector [data-p="${prop}"]`).first(); if (await f.evaluate((e) => e.tagName === 'SELECT')) await f.selectOption(v); else { await f.fill(v); await f.press('Enter'); } };
const undo = async () => { await p.click('#undo'); return status(/^Undone/); };

try {
  /* 1. every page */
  const only = process.argv.includes('--pages') ? process.argv[process.argv.indexOf('--pages') + 1].split(',') : PAGES.filter((x) => x !== 'hub/manuel.html');
  for (const page of only) {
    await opened(page);
    const r = await p.evaluate(async () => {
      const W = document.querySelector('.board iframe').contentWindow; let n = 0;
      const walk = (l) => { for (const x of l) { if (x instanceof W.CSSStyleRule) n++; else if (x.cssRules && /^@(media|supports|container|layer)/i.test(x.cssText)) walk(x.cssRules); } };
      for (const s of W.document.styleSheets) if (s.href) walk(s.cssRules);
      return { n, ...window.__console.paired() };
    });
    row(`pages: ${page}, ${r.n} rules paired with their source`, r.n > 0 && r.lost.length === 0, r);
  }

  if (process.argv.includes('--pages-only')) throw null;

  /* 2. styles, on the Studio */
  await opened('hub/index.html');
  await pick('st-hero__copy');
  await set('row-gap', '33px'); let s = await status(/^Written|^Already/);
  row('style: a field writes the rule it comes from', /hub\/css\/studio\.css/.test(s) && (await css('hub/index.html', '.st-hero__copy', 'row-gap')) === '33px', s);
  await set('padding-left', '21px'); await status(/^Written/); await p.waitForTimeout(100);
  row('style: a padding side', (await css('hub/index.html', '.st-hero__copy', 'padding-left')) === '21px');
  await p.locator('#inspector select').nth(1).selectOption('(max-width:599px)'); await p.waitForTimeout(300);
  await set('row-gap', '5px'); s = await status(/new rule|shows on/);
  row('style: phone only leaves the desktop alone', (await css('hub/index.html', '.st-hero__copy', 'row-gap', 390)) === '5px' && (await css('hub/index.html', '.st-hero__copy', 'row-gap')) === '33px', s);
  await p.locator('#inspector select').nth(1).selectOption(''); await p.locator('#inspector select').nth(0).selectOption('new'); await p.waitForTimeout(300);
  await set('opacity', '0.9'); s = await status(/new rule/);
  row('style: this element only', (await css('hub/index.html', '.st-hero__copy', 'opacity')) === '0.9', s);
  for (let i = 0; i < 4; i++) await undo();
  row('undo: four styles back to the first byte', differing().length === 0, differing());
  // a side set by its logical name (padding-block) shows as written, and an edit of one side leaves the other
  await p.evaluate(() => window.__console.select('#doors')); await p.waitForFunction(() => document.querySelector('#inspector').dataset.for === 'section#doors');
  const was = await p.locator('[data-p="padding-top"]').inputValue(), foot = await css('hub/index.html', '#doors', 'padding-bottom'); await set('padding-top', '11px'); s = await status(/^Written/);
  row('style: padding-block, one side changed', /clamp|var|px/.test(was) && (await css('hub/index.html', '#doors', 'padding-top')) === '11px' && (await css('hub/index.html', '#doors', 'padding-bottom')) === foot, { was, s }); await undo();
  // a handle: 40 screen pixels down on the bottom margin or the top padding
  await pick('st-hero__copy');
  const h = await p.locator('.h[data-k=padding][data-s=top]').first().boundingBox(), z = await p.evaluate(() => parseFloat(document.querySelector('#zoomNow').textContent) / 100);
  await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await p.mouse.down(); await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2 + 32 * z, { steps: 5 }); await p.mouse.up(); s = await status(/^Written/);
  row('style: a dragged handle snaps to the scale', /padding-top:var\(--s-6\)/.test(read('hub/css/studio.css')) && (await css('hub/index.html', '.st-hero__copy', 'padding-top')) === '32px', s);
  await undo();
  // a whole rule, typed
  await pick('st-hero__copy'); await p.locator('#inspector details summary').click();
  const ta = p.locator('.rule textarea').first(); await ta.fill((await ta.inputValue()) + ';\noutline: 3px solid red'); await ta.press('Control+Enter'); s = await status(/^Written/);
  row('style: a rule typed by hand', (await css('hub/index.html', '.st-hero__copy', 'outline-width')) === '3px', s); await undo();

  /* 3. a token, and the kit */
  await p.click('[data-tab=tokens]'); const tk = p.locator('input[data-token="--s-6"]'); await tk.fill('40px'); await tk.press('Enter'); s = await status(/--s-6: 40px/);
  const t3 = await Promise.all(['index.html', 'hub/index.html', 'comptoir/index.html', 'scene/index.html'].map((x) => css(x, 'html', '--s-6')));
  row('token: one edit, every page, its copies included', t3.every((v) => v.trim() === '40px'), { s, t3 }); await undo();
  await opened('hub/index.html'); await pick('st-btn'); await set('letter-spacing', '3px'); s = await status(/^Written/);
  row('kit: a button’s rule goes to its source', /assets\/kit\.css|studio\.css|hub\/style\.css/.test(s), s); await undo();
  row('undo: tokens and kit back to the first byte', differing().length === 0, differing());

  /* 4. words */
  await opened('index.html');
  const key = await p.evaluate(() => { const d = document.querySelector('.board iframe').contentDocument; return [...d.querySelectorAll('main h2[data-i18n]')].find((e) => !e.children.length)?.dataset.i18n || d.querySelector('main [data-i18n]').dataset.i18n; });
  const say = async (page, v) => {
    await opened(page); await p.evaluate(([k]) => window.__console.select(`[data-i18n="${k}"]`), [key]);
    const w = p.locator('#inspector textarea[data-words]').first(); await w.fill(v); await w.press('Control+Enter'); return status(/^Written/);
  };
  s = await say('index.html', 'Essai d’un « titre » & l\'autre');
  const words = (page) => fresh(page, (k) => document.querySelector(`[data-i18n="${k}"]`).textContent, key);
  row('words: French, in the dictionary and on the page', (await words('index.html')) === 'Essai d’un « titre » & l\'autre' && (await words('en/index.html')) !== (await words('index.html')), s);
  s = await say('ar/index.html', 'تجربة عنوان');
  row('words: Arabic alone', (await words('ar/index.html')) === 'تجربة عنوان' && /ar\.js/.test(s), s);
  await undo(); await undo(); row('undo: words back to the first byte', differing().length === 0, differing());

  /* 5. markup: two blocks of the home change places, in three languages */
  const order = (page) => fresh(page, () => [...document.querySelectorAll('main > *')].map((e) => e.id || e.classList[0])), before = await order('index.html');
  await opened('index.html'); await p.evaluate(() => window.__console.select('main > section:nth-of-type(2)'));
  await p.locator('.tag button').nth(1).click(); s = await status(/^Written/);
  const now = await order('index.html'), ar = await order('ar/index.html');
  row('markup: a section moves in the template and its three pages', now.join() !== before.join() && [...now].sort().join() === [...before].sort().join() && now.join() === ar.join(), { s, before, now }); await undo();
  row('undo: markup back to the first byte', differing().length === 0, differing());
  await opened('hub/index.html'); await p.evaluate(() => window.__console.select('main > section:nth-of-type(3)')); await p.locator('.tag button').nth(1).click(); s = await status(/^Written/);
  row('markup: a Studio section moves in hub/src', /hub\/src\/page\.html/.test(s), s); await undo();

  /* 6. another editor */
  await opened('comptoir/index.html'); const cf = 'comptoir/comptoir.css'; writeFileSync(join(ROOT, cf), read(cf) + '\nbody{outline:7px solid lime}\n');
  s = await status(/comptoir\.css changed in the code/);
  row('code: an edit made elsewhere shows on the canvas', (await p.evaluate(() => getComputedStyle(document.querySelector('.board iframe').contentDocument.body).outlineWidth)) === '7px', s);
  writeFileSync(join(ROOT, cf), backup[cf]); await p.waitForTimeout(800);

  /* 7. refusals */
  const post = (path, body, head = { 'x-console': '1' }) => fetch(`${BASE}/__console/${path}`, { method: 'POST', headers: head, body: JSON.stringify(body) }).then((r) => r.status);
  row('refusals: a value that closes the rule', (await post('token', { name: '--s-4', value: '1px}body{display:none' })) === 422);
  row('refusals: a built file, a file outside the site', (await post('file', { file: 'en/index.html', text: '', base: '' })) === 422 && (await post('file', { file: '../x.css', text: '', base: '' })) === 422);
  row('refusals: words that break the page', (await post('text', { page: 'index.html', key, value: '<b>open' })) === 422);
  row('refusals: another site', (await post('undo', {}, {})) === 403);
  row('refusals: nothing was written', differing().length === 0, differing());
  row('the console threw no error', !errs.length, errs);
} catch (e) { if (e) { row('the run finished', false, e.message.slice(0, 600) + ' | status: ' + (await p.textContent('#status').catch(() => ''))); await p.screenshot({ path: '/tmp/console-fail.png' }).catch(() => {}); } }
await b.close();
console.log(fails.length ? `\n✗ ${fails.length} failed, ${passed} passed` : `\n✓ design console: ${passed} checks`);
process.exit(fails.length ? 1 : 0);
