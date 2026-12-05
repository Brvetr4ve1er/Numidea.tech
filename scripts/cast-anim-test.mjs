#!/usr/bin/env node
/**
 * The dock's limited animation, checked in a browser (`npm run cast:anim [outdir]`, 2026-12). It fires the chat's
 * events at the dock (listen, think, reply, talk, done) and samples the face every 10 ms:
 * - the mouth track maps letters to the three mouths (unit cases: vowel opens, consonant half, full stop closes);
 * - while talking, only base / talk-a / talk-b show, and no drawing is held shorter than one talk tick (8 fps, 125 ms);
 * - listen nods (is-listen) and idle stops it; a reply's expression cuts in through one blink drawing (react, 12 fps);
 * - done hands the face back to the reply's expression; no page errors.
 * With an outdir it saves a strip of every face change while talking (the timing proof).
 */
import { serve, launch } from './lib/serve.mjs';
import { mkdirSync } from 'node:fs';

const OUT = process.argv[2]; if (OUT) mkdirSync(OUT, { recursive: true });
const { base, close } = await serve(undefined, { fallback404: true });
const b = await launch();
const fails = [];
const ok = (c, w) => { if (!c) fails.push(w); console.log((c ? '✓ ' : '✗ ') + w); };
const Y = ['base', 'blink', 'talk-a', 'talk-b', 'glance', 'glance-r', 'smirk', 'laugh', 'yawn', 'half', 'up', 'sip', 'glasses'];

const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(base + '/tarifs/', { waitUntil: 'load' });
await p.evaluate(() => scrollTo(0, innerHeight * 1.5));
await p.waitForFunction(() => window.__castMouth && document.querySelector('.cast-y'), null, { timeout: 15000 });
await p.waitForTimeout(1500);
// the dock may be greeting on arrival (talking: listen does not cut a line he is saying); wait until he is quiet
await p.waitForFunction(() => {
  const y = document.querySelector('.cast-y'), i = Math.round(-(parseFloat(getComputedStyle(y).backgroundPositionX) || 0) / 84);
  const w = window.__q || (window.__q = { t: performance.now() });
  if (i === 2 || i === 3) w.t = performance.now();
  return performance.now() - w.t > 1500;
}, null, { timeout: 20000, polling: 50 });

// 1. the mouth track, unit cases (msPerChar 125 = one letter a tick)
const tr = await p.evaluate(() => ({ a: window.__castMouth('ba.', 125), b: window.__castMouth('aa', 125), c: window.__castMouth('مرحبا', 125), e: window.__castMouth('', 45) }));
ok(tr.a.join() === 'talk-a,talk-b,base,base,base', `track "ba." = half, open, stop held two ticks, closed (${tr.a.join()})`);
ok(tr.b.join() === 'talk-b,talk-a,base', `two opens in a row become open, half (${tr.b.join()})`);
ok(tr.c.includes('talk-b') && tr.c.includes('talk-a'), `Arabic opens on its long vowels (${tr.c.join()})`);
ok(tr.e.join() === 'base', 'an empty line just closes');

// sampler: the face index every 10 ms
await p.evaluate((Y) => {
  const y = document.querySelector('.cast-y'); window.__log = [];
  const t0 = performance.now(); let last = '';
  window.__samp = setInterval(() => {
    const x = parseFloat(getComputedStyle(y).backgroundPositionX) || 0, f = Y[Math.round(-x / 84)] || '?';
    if (f !== last) { window.__log.push([Math.round(performance.now() - t0), f, document.querySelector('.cast-dock').classList.contains('is-listen')]); last = f; }
  }, 10);
}, Y);
const fire = (d) => p.evaluate((d) => window.dispatchEvent(new CustomEvent('numidea:chat', { detail: d })), d);

// 2. listen, then idle
await fire({ state: 'listen' }); await p.waitForTimeout(300);
ok(await p.evaluate(() => document.querySelector('.cast-dock').classList.contains('is-listen')), 'listen: he nods (is-listen)');
await fire({ state: 'idle' }); await p.waitForTimeout(100);
ok(!(await p.evaluate(() => document.querySelector('.cast-dock').classList.contains('is-listen'))), 'idle: the nod stops');

// 3. think, reply (joy), talk, done
await fire({ state: 'think' }); await p.waitForTimeout(500);
const LINE = 'Oui, une page claire avec la carte et WhatsApp. On commence quand vous voulez.';
await p.evaluate(() => { window.__mark = window.__log.length; });
await fire({ state: 'reply', emotion: 'joy', act: 'none', kuro: 'none' }); await p.waitForTimeout(250);
const rep = await p.evaluate(() => window.__log.slice(window.__mark).map((x) => x[1]));
ok(rep[0] === 'blink' && rep.includes('laugh'), `reply cuts in through a blink, then the joy face (${rep.join(' → ')})`);
await p.evaluate(() => { window.__mark = window.__log.length; });
await fire({ state: 'talk', text: LINE });
const dur = Math.min(9000, 400 + 45 * LINE.length);
const frames = [];
const t0 = Date.now();
while (Date.now() - t0 < dur - 400) {
  const f = await p.evaluate(() => { const l = window.__log; return l.length ? l[l.length - 1][1] : ''; });
  if (OUT && f !== (frames[frames.length - 1] || {}).f && frames.length < 40) frames.push({ f, png: await p.locator('.cast-y').screenshot() });
  await p.waitForTimeout(30);
}
const talk = await p.evaluate(() => window.__log.slice(window.__mark));
await fire({ state: 'done' }); await p.waitForTimeout(200);
const names = talk.map((x) => x[1]);
ok(names.every((n) => ['base', 'talk-a', 'talk-b'].includes(n)), `while talking only the three mouths show (${[...new Set(names)].join(', ')})`);
ok(names.includes('talk-a') && names.includes('talk-b'), 'both half and open mouths are used');
const gaps = talk.slice(1).map((x, i) => x[0] - talk[i][0]);
const minGap = Math.min(...gaps.slice(0, -1));
ok(minGap >= 110, `no drawing held shorter than one talk tick (shortest ${minGap} ms, tick 125)`);
ok(talk.length >= 12, `the mouth moves through the line (${talk.length} changes over ${dur} ms)`);
const after = await p.evaluate((Y) => Y[Math.round(-(parseFloat(getComputedStyle(document.querySelector('.cast-y')).backgroundPositionX) || 0) / 84)], Y);
ok(after === 'laugh', `done hands the face back to the reply's expression (${after})`);
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));

if (OUT) {
  const { default: fs } = await import('node:fs');
  for (const [i, fr] of frames.entries()) fs.writeFileSync(`${OUT}/talk-${String(i).padStart(2, '0')}-${fr.f}.png`, fr.png);
  fs.writeFileSync(`${OUT}/talk-log.json`, JSON.stringify(talk));
}
await b.close(); await close();
if (fails.length) { console.log(`\n${fails.length} failed`); process.exit(1); }
console.log('\nall passed');
