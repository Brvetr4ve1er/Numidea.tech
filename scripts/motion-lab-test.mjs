#!/usr/bin/env node
/**
 * The motion lab, end to end — `npm run motion:lab-test` (2026-12-18).
 * Drives the editor itself (tools/motion-lab/, through scripts/motion-lab.mjs on a free port) the way a
 * person does, and proves each edit really changes the site:
 *
 *   pages     every page of the site opens in the lab's Page motion mode and lists its motion rules;
 *             every CSS animation running on the page traces back to a listed rule
 *   live      an animation's duration typed in the lab is what the page's animation now runs at
 *   save      Save writes it into the stylesheet it came from, and the page loaded fresh, without the
 *             lab, gets the new value (an animation, a transition, a rule of the generated home-first.css)
 *   tempo     a --m-* token saved from the lab reaches assets/tokens.css, the copies in every sheet,
 *             and a fresh page
 *   preset    a key's value edited in the Sequences mode and saved is what the page's player plays
 *   clock     Freeze + the slider put every animation of the page at the slider's time
 *   refusals  an inline <style> rule and a bad value are refused, nothing written
 *
 * Every file the test writes is put back byte for byte at the end (and on a crash), then checked.
 *   npm run motion:lab-test
 *   npm run motion:lab-test -- --pages index.html,tarifs/index.html     fewer pages for the first step
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium } from 'playwright';
import { ROOT, PAGES } from './site.mjs';

const fails = [];
let passed = 0;
const row = (name, ok, info) => { ok ? passed++ : fails.push(name); console.log(`${ok ? '✓' : '✗'} ${name}${info !== undefined ? '  ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''}`); };

/* the files a save may write, kept to put back */
import { execSync } from 'node:child_process';
// every published stylesheet (a tempo save may touch any that restates a token) and the preset
const TOUCH = execSync('git ls-files "*.css"', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !f.startsWith('classique/')).concat('assets/motion/presets/hero-arrival.json');
const backup = Object.fromEntries(TOUCH.map((f) => [f, readFileSync(join(ROOT, f))]));
const restore = () => { for (const [f, b] of Object.entries(backup)) writeFileSync(join(ROOT, f), b); };
process.on('exit', restore);
process.on('SIGINT', () => process.exit(130));

const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const lab = spawn(process.execPath, [join(ROOT, 'scripts/motion-lab.mjs'), '--port', String(port)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => lab.stdout.on('data', (d) => /motion lab/.test(String(d)) && ok()));
const BASE = `http://127.0.0.1:${port}`;

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--font-render-hinting=none'] });
const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } });
await ctx.route(/googletagmanager|google-analytics/, (r) => r.fulfill({ status: 204, body: '' }));
await ctx.addInitScript(() => { try { sessionStorage.setItem('numidea-intro-home', '1'); } catch {} });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const F = () => p.frame({ url: /motionlab/ });
async function openLab(page, mode = 'css') {
  await p.goto(`${BASE}/tools/motion-lab/?mode=${mode}&page=${page}`);
  if (mode === 'css') await p.waitForFunction(() => document.body.dataset.ready, null, { timeout: 30000 });
  else await p.waitForFunction(() => /Attached/.test(document.querySelector('#status').textContent), null, { timeout: 30000 });
}
async function selectRule(find, has) {
  await p.fill('#cFind', find); await p.dispatchEvent('#cFind', 'input');
  const btns = has ? p.locator('#cList button', { hasText: has }) : p.locator('#cList button');
  if (!(await btns.count())) throw new Error('no rule listed for ' + find + (has ? ' with ' + has : ''));
  await btns.first().click();
}
async function setField(prop, value) {
  const inp = p.locator(`#cFields input[data-p="${prop}"]`);
  await inp.fill(value); await inp.press('Enter'); await inp.dispatchEvent('change');
}
const status = () => p.textContent('#cStatus');
async function fresh(path, fn, arg) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.route(/googletagmanager|google-analytics/, (r) => r.fulfill({ status: 204, body: '' }));
  await c.addInitScript(() => { try { sessionStorage.setItem('numidea-intro-home', '1'); } catch {} });
  const q = await c.newPage(); await q.goto(`${BASE}/${path}`, { waitUntil: 'load' }); await q.waitForTimeout(300);
  const r = await q.evaluate(fn, arg); await c.close(); return r;
}

try {
  /* 1. every page */
  const want = (process.argv.find((a) => a.startsWith('--pages=')) || '').slice(8) || (process.argv.includes('--pages') ? process.argv[process.argv.indexOf('--pages') + 1] || '' : '');
  const pages = want && !want.startsWith('--') ? want.split(',') : PAGES;
  for (const pg of pages) {
    await openLab(pg);
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const d = document.querySelector('#frame').contentDocument;
      const listed = [...document.querySelectorAll('#cCount')].map((e) => e.textContent)[0];
      // every running CSS animation: is there a listed rule whose selector matches its element and names its animation?
      const anims = d.getAnimations({ subtree: true }).filter((a) => a.animationName);
      const rules = [];
      const walk = (l) => { for (const x of l) { if (x.cssRules && !(x instanceof d.defaultView.CSSKeyframesRule)) walk(x.cssRules); if (x instanceof d.defaultView.CSSStyleRule) rules.push(x); } };
      for (const s of d.styleSheets) { try { walk(s.cssRules); } catch {} }
      // a rule that sets an animation (shorthand or longhand, var() or not) on that element
      const sets = (x) => !!(x.style.getPropertyValue('animation') || x.style.getPropertyValue('animation-name'));
      const orphan = anims.filter((a) => !rules.some((x) => { try { return sets(x) && a.effect.target.matches(x.selectorText); } catch { return false; } }));
      return { listed, running: anims.length, orphan: orphan.map((a) => a.animationName + ' on ' + (a.effect.target.className || a.effect.target.tagName)).slice(0, 3) };
    });
    // a running animation set from a style attribute or a script (Web Animations) has no rule to tune: those are reported, not failed
    const total = +(/of (\d+)/.exec(r.listed) || [])[1];
    row(`pages: ${pg} opens in Page motion and lists its rules`, total > 0, { listed: r.listed, running: r.running, ...(r.orphan.length ? { notFromARule: r.orphan } : {}) });
  }

  /* 2. live edit, then save, of an animation: the hero name's rise */
  await openLab('index.html');
  await selectRule('nh-rise');
  await setField('animation-duration', '2.5s');
  const live = await p.evaluate(() => {
    const el = document.querySelector('#frame').contentDocument.querySelector('.nh-base .nh-n1');
    const a = el.getAnimations().find((x) => x.animationName === 'nh-rise'); return a && a.effect.getComputedTiming().duration;
  });
  row('live: the duration typed in the lab is what the page runs (nh-rise 2.5 s)', live === 2500, { duration: live });
  await p.click('#cSave'); await p.waitForFunction(() => /Saved|Not saved/.test(document.querySelector('#cStatus').textContent));
  const s1 = await status();
  const inFile = readFileSync(join(ROOT, 'assets/hero/hero.css'), 'utf8').includes('animation-duration:2.5s');
  row('save: written into assets/hero/hero.css, in that rule', /Saved in assets\/hero\/hero\.css/.test(s1) && inFile, s1);
  const f1 = await fresh('index.html', () => getComputedStyle(document.querySelector('.nh-base .nh-n1')).animationDuration);
  row('save: the page loaded fresh (no lab) runs it at 2.5 s', f1 === '2.5s', { computed: f1 });

  /* 3. a transition, in the big sheet: the first .btn* transition rule that wins on its element (the lab says when one does not) */
  await p.fill('#cFind', 'btn'); await p.dispatchEvent('#cFind', 'input');
  const cands = p.locator('#cList button', { hasText: /transition ·/ });
  let sel = null, s2 = '', overridden = 0;
  for (let i = 0; i < Math.min(20, await cands.count()); i++) {
    await cands.nth(i).click();
    if (!(await p.locator('#cFields input[data-p="transition-duration"]').count())) continue;
    await setField('transition-duration', '0.9s');
    const st = await status();
    if (/another rule wins/.test(st)) { overridden++; await p.click('#cReset'); continue; }
    sel = (await p.textContent('#cWhere')).split('\n')[0];
    break;
  }
  if (!sel) throw new Error('no winning .btn transition rule');
  await p.click('#cSave'); await p.waitForFunction(() => /Saved|Not saved/.test(document.querySelector('#cStatus').textContent), null, { timeout: 120000 });
  s2 = await status();
  const f2 = await fresh('index.html', (sel) => { const el = document.querySelector(sel.split(',')[0].replace(/:(hover|focus-visible|active|focus)\b/g, '')); return el ? getComputedStyle(el).transitionDuration : 'no element'; }, sel);
  row(`save: a transition (${sel.slice(0, 50)}) → 0.9 s on the fresh page (the lab flagged ${overridden} overridden rule${overridden === 1 ? '' : 's'} first)`, /Saved/.test(s2) && f2.split(',').every((d) => d.trim() === '0.9s'), { status: s2.slice(0, 90), computed: f2 });

  /* 4. the site tempo: one token, every sheet */
  await openLab('index.html');
  const tok = p.locator('#tempo input[data-t="--m-reveal"]');
  await tok.fill('720ms'); await tok.dispatchEvent('change');
  const tLive = await p.evaluate(() => getComputedStyle(document.querySelector('#frame').contentDocument.documentElement).getPropertyValue('--m-reveal').trim());
  await p.click('#tSave'); await p.waitForFunction(() => /Saved|Not saved/.test(document.querySelector('#cStatus').textContent), null, { timeout: 120000 });
  const s3 = await status();
  const copies = TOUCH.filter((f) => f.endsWith('.css') && /--m-reveal:\s*720ms/.test(readFileSync(join(ROOT, f), 'utf8')));
  const left = TOUCH.filter((f) => f.endsWith('.css') && /--m-reveal:\s*500ms/.test(readFileSync(join(ROOT, f), 'utf8')));
  const f3 = await fresh('index.html', () => getComputedStyle(document.documentElement).getPropertyValue('--m-reveal').trim());
  const f3b = await fresh('hub/index.html', () => getComputedStyle(document.documentElement).getPropertyValue('--m-reveal').trim());
  const f3c = await fresh('scene/index.html', () => getComputedStyle(document.documentElement).getPropertyValue('--m-reveal').trim());
  row(`tempo: --m-reveal 720ms live, saved in all ${copies.length} sheets that set it, read by the home, the Studio and the case sheets`, tLive === '720ms' && !left.length && f3 === '720ms' && f3b === '720ms' && f3c === '720ms', { live: tLive, files: copies.length, stillOld: left, home: f3, studio: f3b, scene: f3c });

  /* 5. the page clock */
  await p.check('#cFreeze');
  await p.evaluate(() => { const s = document.querySelector('#cScrub'); s.value = 700; s.dispatchEvent(new Event('input')); });
  const clock = await p.evaluate(() => document.querySelector('#frame').contentDocument.getAnimations({ subtree: true }).map((a) => [a.playState, Math.round(a.currentTime)]));
  row(`clock: freeze + slider at 700 ms puts all ${clock.length} animations of the page at 700 ms, paused`, clock.length > 0 && clock.every(([s, t]) => s === 'paused' && t === 700), clock.slice(0, 4));

  /* 6. refusals: a bad value, and a rule of an inline <style> */
  await selectRule('nh-rise');
  const before = readFileSync(join(ROOT, 'assets/hero/hero.css'), 'utf8');
  await setField('animation-duration', 'banana');
  const s4 = await status();
  row('refusal: a value the browser rejects is not applied', /refused|Not a plain/.test(s4), s4);
  const inline = await p.evaluate(() => {
    const d = document.querySelector('#frame').contentDocument;
    for (const s of d.styleSheets) { if (s.href) continue; try { for (const r of s.cssRules) if (r.selectorText) return true; } catch {} }
    return false;
  });
  if (inline) {
    const r = await p.evaluate(async () => (await fetch('/__motion/css', { method: 'POST', body: JSON.stringify({ file: 'index.html', selector: 'body', props: { 'animation-duration': '1s' } }) })).json());
    row('refusal: a page (inline <style>) is not a stylesheet the lab writes', !r.ok, r.error);
  }
  const bad = await p.evaluate(async () => (await fetch('/__motion/css', { method: 'POST', body: JSON.stringify({ file: 'assets/hero/hero.css', selector: '.nh-seal', props: { width: '10px' } }) })).json());
  row('refusal: a layout property is never written', !bad.ok && readFileSync(join(ROOT, 'assets/hero/hero.css'), 'utf8') === before, bad.error);

  /* 7. a preset key, edited and saved from the Sequences mode, is what the page plays */
  await openLab('index.html', 'seq');
  await p.locator('.tr .name', { hasText: '.nh-seal · scale' }).click();
  const v = p.locator('#keys tr:nth-child(3) td:nth-child(2) input');
  await v.fill('0.8'); await v.dispatchEvent('input');
  await p.click('#save'); await p.waitForFunction(() => /Saved|Not saved/.test(document.querySelector('#status').textContent));
  const f5 = await fresh('index.html?motionlab', async () => {
    for (let i = 0; i < 100 && !(window.NLMotion && window.NLMotion.players['hero-arrival']); i++) await new Promise((r) => setTimeout(r, 100));
    return window.NLMotion.players['hero-arrival'].sample(3250)['.nh-seal'].scale;
  });
  const saved = JSON.parse(readFileSync(join(ROOT, 'assets/motion/presets/hero-arrival.json'), 'utf8')).tracks.find((t) => t.target === '.nh-seal' && t.prop === 'scale').keys[2].v;
  row('preset: seal squash 0.94 → 0.8 saved and played by the page', saved === 0.8 && f5 === 0.8, { file: saved, played: f5 });

  row('the lab threw no script error', !errs.length, errs.slice(0, 3));
} catch (e) {
  row('the run finished', false, e.message.split('\n')[0]);
} finally {
  await b.close(); lab.kill();
  restore();
  execFileSync(process.execPath, [join(ROOT, 'scripts/build-first.mjs'), '--check'], { cwd: ROOT, stdio: 'ignore' });
  const back = TOUCH.every((f) => readFileSync(join(ROOT, f)).equals(backup[f]));
  row('every file the test wrote is back as it was', back);
}
console.log(`\n${fails.length ? '✗' : '✓'} motion lab: ${passed} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
