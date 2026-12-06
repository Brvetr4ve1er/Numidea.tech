#!/usr/bin/env node
/**
 * The chat's round face follows the chat (`npm run chat:face [outdir]`, 2026-12): it fires numidea:chat events and reads
 * which head-rig drawing the panel's face shows (chat.js __chatFace and the --f index on .nc-face--head):
 * listen = glance, think = glasses, an embarrassed reply = blink then glasses, talk = only the three mouths (on 8 fps
 * ticks), done = back to the reply's face. Also: every .nc-face draws the dock's yasser.webp (the dock's own Yasser).
 */
import { serve, launch } from './lib/serve.mjs';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2]; if (OUT) mkdirSync(OUT, { recursive: true });
const { base, close } = await serve(undefined, { fallback404: true });
const b = await launch();
const fails = [];
const ok = (c, w) => { if (!c) fails.push(w); console.log((c ? '✓ ' : '✗ ') + w); };
for (const vp of [{ n: 'desktop', width: 1440, height: 900 }, { n: 'phone', width: 390, height: 844 }]) {
  const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height } });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '/tarifs/', { waitUntil: 'load' });
  await p.waitForFunction(() => window.NumideaChat && window.__chatFace && document.querySelector('.nc-face--head'), null, { timeout: 15000 });
  await p.evaluate(() => window.NumideaChat.open());
  await p.waitForTimeout(400);
  const bg = await p.evaluate(() => [...document.querySelectorAll('.nc-face')].map((f) => getComputedStyle(f).backgroundImage));
  ok(bg.length >= 2 && bg.every((u) => u.includes('cast/yasser.webp')), `${vp.n}: every chat face draws the rig head (${bg.length})`);
  const fire = (d) => p.evaluate((d) => window.dispatchEvent(new CustomEvent('numidea:chat', { detail: d })), d);
  const f = () => p.evaluate(() => [window.__chatFace(), getComputedStyle(document.querySelector('.nc-face--head')).getPropertyValue('--f').trim()]);
  await fire({ state: 'listen' }); ok((await f())[0] === 'glance', `${vp.n}: listen = glance`);
  await fire({ state: 'think' }); const th = await f(); ok(th[0] === 'glasses' && th[1] === '12', `${vp.n}: think = glasses (--f ${th[1]})`);
  await fire({ state: 'reply', emotion: 'embarrassed', act: 'none' }); ok((await f())[0] === 'glasses', `${vp.n}: embarrassed reply = glasses (already on, no blink)`);
  await fire({ state: 'reply', emotion: 'joy', act: 'none' }); const r0 = (await f())[0]; await p.waitForTimeout(150); const r1 = (await f())[0];
  ok(r0 === 'blink' && r1 === 'laugh', `${vp.n}: joy reply cuts through a blink (${r0} → ${r1})`);
  await p.evaluate(() => { window.__fl = []; const t0 = performance.now(); let l = ''; window.__fs = setInterval(() => { const x = window.__chatFace(); if (x !== l) { window.__fl.push([Math.round(performance.now() - t0), x]); l = x; } }, 10); });
  const LINE = 'Oui, une page claire avec la carte et WhatsApp. On commence quand vous voulez.';
  await fire({ state: 'talk', text: LINE }); await p.waitForTimeout(2500);
  const log = await p.evaluate(() => window.__fl);
  const set = new Set(log.map((x) => x[1])); const gaps = log.slice(1).map((x, i) => x[0] - log[i][0]);
  ok([...set].every((x) => ['base', 'talk-a', 'talk-b'].includes(x)) && set.has('talk-a') && set.has('talk-b'), `${vp.n}: talking shows only the three mouths (${[...set].join(', ')})`);
  ok(Math.min(...gaps) >= 110, `${vp.n}: no mouth held under one 8 fps tick (shortest ${Math.min(...gaps)} ms)`);
  if (OUT && vp.n === 'desktop') await p.locator('.nc-head').screenshot({ path: `${OUT}/chat-head-talk.png` });
  await fire({ state: 'done' }); ok((await f())[0] === 'laugh', `${vp.n}: done hands back the reply's face`);
  ok(!errs.length, `${vp.n}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
// one Yasser everywhere: the menu NPC portrait and the arcade draw the same rig sprite, and the old face sheet is gone
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base + '/hub/', { waitUntil: 'load' });
  await p.waitForSelector('.npc-hit', { timeout: 15000 }); await p.locator('.npc-hit').first().click({ force: true }); await p.waitForTimeout(600);
  const nb = await p.evaluate(() => getComputedStyle(document.querySelector('.npc-face')).backgroundImage);
  ok(/cast\/yasser\.webp/.test(nb), 'menu NPC portrait draws the rig sprite');
  const seen = new Set(); for (let i = 0; i < 12; i++) { seen.add(await p.evaluate(() => getComputedStyle(document.querySelector('.npc-face')).getPropertyValue('--x').trim())); await p.waitForTimeout(120); }
  ok([...seen].some((x) => x === '2' || x === '3'), `menu NPC portrait talks with the real mouth frames (--x seen: ${[...seen].join(',')})`);
  await p.goto(base + '/no-such-page/', { waitUntil: 'load' });
  await p.waitForFunction(() => window.NumideaArcade, null, { timeout: 15000 }); await p.evaluate(() => window.NumideaArcade.open('runner')); await p.waitForTimeout(1200);
  await p.locator('.arc-go').first().click(); await p.waitForTimeout(2000);
  const af = await p.evaluate(() => { const f = document.querySelector('.arc-k-face[data-who="y"]'); return f && f.style.backgroundImage; });
  ok(af && /cast\/yasser\.webp/.test(af), 'arcade portrait draws the rig sprite');
  const gone = await p.evaluate(() => fetch('/assets/cast/yasser-faces.webp').then((r) => r.status));
  ok(gone === 404, `the old face sheet is retired (${gone})`);
  ok(!errs.length, `menu + arcade: no page errors ${errs.join(' | ')}`);
  await ctx.close();
}
await b.close(); close();
console.log(fails.length ? `\n${fails.length} failed` : '\nall passed');
process.exit(fails.length ? 1 : 0);
