#!/usr/bin/env node
/**
 * The motion player's proof — `npm run motion:test` (2026-12-18). Runs every preset's acceptance
 * list against the real page, in Chromium, on the repository served as it is:
 *
 *   validator    good presets pass; each class of bad preset is refused with a reason
 *   determinism  seek(t) twice, in two page loads, in any order → the same styles at every t;
 *                and what an autoplaying run painted at its own frame times equals seek() to those times
 *   layout       no element of the root moves its layout box at any t, and the page records no
 *                layout shift while the sequence plays
 *   cta          at every t the guard (the call to action) is fully opaque, on top at its centre,
 *                and a click on it mid-sequence works; a track aimed at its ancestor is dropped
 *   keyboard     Tab reaches the call to action mid-sequence, focus visible
 *   reduced      under prefers-reduced-motion the player writes no style at all
 *   no-js        JavaScript off, or the player's script failing to load: the hero is whole (last frame)
 *   bundle       the staged site (npm run stage) holds the player and no editor file
 *   midrange     an emulated midrange Android (412×823, DPR 1.75, CPU ×4 slower): frame times and long
 *                tasks during the sequence, reported (an emulation, not the real phone)
 *
 *   npm run motion:test                       all presets, desktop 1440, phone 390, Arabic
 *   npm run motion:test -- --skip-stage       without the bundle step (it rebuilds _site/)
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './site.mjs';
import { serve, launch } from './lib/serve.mjs';
import { validate } from '../tools/motion-lab/validate.js';

const out = [];
let fails = 0;
const row = (name, pass, info) => { if (!pass) fails++; out.push(`${pass ? '✓' : '✗'} ${name}${info !== undefined ? '  ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''}`); console.log(out.at(-1)); };

/* ---------- 1. the validator ---------- */
const DIR = join(ROOT, 'assets/motion/presets');
const presets = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')));
for (const p of presets) row(`validator: ${p.id} passes`, validate(p).ok, validate(p).errors.join('; ') || undefined);
{
  const base = presets[0];
  const mut = (f) => { const p = JSON.parse(JSON.stringify(base)); f(p); return validate(p); };
  const cases = {
    'a layout property (width)': (p) => { p.tracks[0].prop = 'width'; },
    'longer than 5 s': (p) => { p.duration = 6000; },
    'no guard': (p) => { p.guard = []; },
    'the guard as a target': (p) => { p.tracks[0].target = p.guard[0]; },
    'ending away from rest': (p) => { p.tracks.find((t) => !t.enter).keys.at(-1).v = 1.5; },
    'starting away from rest without enter': (p) => { const t = p.tracks.find((t) => !t.enter); t.keys[0].v = t.prop === 'y' || t.prop === 'x' || t.prop === 'rotate' ? 5 : 0.5; },
    'keys out of order': (p) => { const k = p.tracks[0].keys; [k[0].t, k[1].t] = [k[1].t || 1, 0]; k[0].t = 500; k[1].t = 100; },
    'an unknown ease': (p) => { p.tracks[0].keys[1].ease = 'bouncy'; },
    'a bezier with x out of 0..1': (p) => { p.tracks[0].keys[1].ease = [1.4, 0, 0.2, 1]; },
    'an unknown field (typo)': (p) => { p.tracks[0].targt = '.x'; },
    'a key after the end': (p) => { p.tracks[0].keys.at(-1).t = p.duration + 1; },
    'opacity out of range': (p) => { const t = p.tracks.find((t) => t.prop === 'opacity'); t.keys[1].v = 1.4; },
    'the wrong format': (p) => { p.format = 'nl-motion/0'; }
  };
  for (const [name, f] of Object.entries(cases)) { const v = mut(f); row(`validator refuses ${name}`, !v.ok, v.errors[0]); }
}

/* ---------- 2. the browser ---------- */
const srv = await serve(undefined, { fallback404: true });
const BASE = srv.base.replace(/\/?$/, '/');
const b = await launch();
const NOINTRO = () => { try { sessionStorage.setItem('numidea-intro-home', '1'); } catch {} };
const ctxFor = (o = {}) => b.newContext({ viewport: { width: 1440, height: 900 }, ...o });
async function open(ctx, path, init) {
  await ctx.addInitScript(NOINTRO);
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(new URL(path, BASE).href, { waitUntil: 'load' });
  p.errs = errs;
  return p;
}
const waitPlayer = (p, id) => p.waitForFunction((id) => window.NLMotion && window.NLMotion.players[id], id, { timeout: 15000 });

// every target's inline styles and every root element's layout box, at the player's current time
const SNAP = (id) => {
  const pl = window.NLMotion.players[id], root = document.querySelector('.nh');
  const st = {}, box = [];
  root.querySelectorAll('*').forEach((el, i) => {
    if (el.style && el.style.length) st[i] = el.getAttribute('style');
    if (el instanceof HTMLElement) box.push(el.offsetLeft + ',' + el.offsetTop + ',' + el.offsetWidth + ',' + el.offsetHeight);
  });
  return { t: pl.time, st, box: box.join('|') };
};

for (const p0 of presets) {
  const pages = p0.id === 'hero-arrival'
    ? [['desktop fr', 'index.html', {}], ['phone fr', 'index.html', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['desktop ar', 'ar/', {}]]
    : [];
  const id = p0.id, D = p0.duration, TS = []; for (let t = 0; t <= D; t += 50) TS.push(t); if (TS.at(-1) !== D) TS.push(D);

  for (const [label, path, opts] of pages) {
    const tag = `${id} · ${label}`;

    /* determinism, layout and the CTA, by seeking (the lab's mode: the player waits for a clock) */
    const runSeek = async (order) => {
      const c = await ctxFor(opts), p = await open(c, path + '?motionlab');
      await waitPlayer(p, id);
      const snaps = {};
      for (const t of order) snaps[t] = await p.evaluate(({ id, t, SNAP }) => { window.NLMotion.players[id].seek(t); return new Function('id', 'return (' + SNAP + ')(id)')(id); }, { id, t, SNAP: SNAP.toString() });
      return { c, p, snaps };
    };
    const A = await runSeek(TS);
    const shuffled = TS.slice().sort((a, b) => ((a * 7919) % 101) - ((b * 7919) % 101));
    const B = await runSeek(shuffled);
    let same = 0; const diff = [];
    for (const t of TS) { if (JSON.stringify(A.snaps[t].st) === JSON.stringify(B.snaps[t].st)) same++; else diff.push(t); }
    row(`${tag}: seek is deterministic (2 loads, in and out of order, ${TS.length} times)`, !diff.length, diff.length ? 'differs at ' + diff.slice(0, 5).join(', ') : undefined);
    const moved = TS.filter((t) => A.snaps[t].box !== A.snaps[0].box);
    row(`${tag}: no layout box moves at any time`, !moved.length, moved.length ? 'moved at ' + moved.slice(0, 5).join(', ') : `${A.snaps[0].box.split('|').length} boxes`);
    const touched = Object.keys(A.snaps[Math.round(D / 2 / 50) * 50] ? A.snaps[TS[Math.floor(TS.length / 2)]].st : {}).length;
    row(`${tag}: the sequence does move something`, TS.some((t) => Object.keys(A.snaps[t].st).length > 0), `${touched} styled elements mid-way`);

    // the CTA at every time: opaque all the way up, visible, on top at its centre
    const ctaBad = [];
    for (const t of TS) {
      const r = await A.p.evaluate(({ id, t, guard }) => {
        window.NLMotion.players[id].seek(t);
        const res = [];
        document.querySelectorAll(guard.join(',')).forEach((g) => {
          let o = 1, el = g; while (el && el.nodeType === 1) { const cs = getComputedStyle(el); o *= parseFloat(cs.opacity); if (cs.visibility !== 'visible' && el === g) o = 0; el = el.parentElement; }
          const rc = g.getBoundingClientRect(); const x = rc.left + rc.width / 2, y = rc.top + rc.height / 2;
          if (y < 0 || y > innerHeight) { res.push({ g: g.className, o, top: null }); return; }
          const hit = document.elementFromPoint(x, y);
          res.push({ g: g.className, o, top: !!hit && (hit === g || g.contains(hit)), hit: hit && hit.className });
        });
        return res;
      }, { id, t, guard: p0.guard });
      for (const g of r) if (g.o < 0.99 || g.top === false) ctaBad.push({ t, ...g });
    }
    row(`${tag}: the call to action is opaque and on top at every time`, !ctaBad.length, ctaBad.length ? ctaBad.slice(0, 3) : undefined);

    // a track aimed at the CTA's ancestor is dropped, and nothing it names is styled
    const drop = await A.p.evaluate(({ id }) => {
      const pl = window.NLMotion.players[id], warn = []; const w = console.warn; console.warn = (m) => warn.push(String(m));
      const preset = JSON.parse(JSON.stringify(window.__p || null));
      return fetch('/assets/motion/presets/' + id + '.json').then((r) => r.json()).then((p) => {
        p.tracks.push({ target: '.offer-body', prop: 'opacity', enter: true, keys: [{ t: 0, v: 0 }, { t: 100, v: 1 }] });
        pl.setPreset(p); pl.seek(0);
        const ob = document.querySelector('.offer-body'); const st = ob.getAttribute('style');
        console.warn = w;
        return { warned: warn.some((m) => /call to action/.test(m)), styled: !!(st && /opacity/.test(st)), op: getComputedStyle(ob).opacity, preset };
      });
    }, { id });
    row(`${tag}: a track on the CTA's ancestor is dropped`, drop.warned && !drop.styled && drop.op === '1', drop);
    await A.c.close(); await B.c.close();

    /* autoplay: the frames a real run painted equal seek() to the same times; no layout shift; click and Tab mid-sequence */
    const REC = (id) => {
      window.__rec = []; window.__cls = []; window.__fr = []; window.__lt = [];
      try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__cls.push({ v: e.value, at: e.startTime, input: e.hadRecentInput }))).observe({ type: 'layout-shift', buffered: true }); } catch {}
      try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ d: e.duration, at: e.startTime }))).observe({ type: 'longtask', buffered: true }); } catch {}
      document.addEventListener('nlmotion:ready', () => {
        const N = window.NLMotion, c = N.create;
        N.create = function () {
          const pl = c.apply(this, arguments);
          if (pl.id !== id) return pl;
          pl.on('play', () => { window.__start = performance.now(); const f = (n) => { window.__fr.push(n); if (pl.playing) requestAnimationFrame(f); }; requestAnimationFrame(f); });
          pl.on('frame', (t) => { if (window.__rec.length < 400) { const st = {}; document.querySelector('.nh').querySelectorAll('*').forEach((el, i) => { if (el.style && el.style.length) st[i] = el.getAttribute('style'); }); window.__rec.push({ t, st }); } });
          pl.on('end', () => { window.__end = performance.now(); });
          return pl;
        };
      });
    };
    {
      const c = await ctxFor(opts);
      const p = await open(c, path, `(${REC})(${JSON.stringify(id)})`);
      await p.waitForFunction(() => window.__start, null, { timeout: 15000 });
      await p.waitForFunction(() => window.__end, null, { timeout: D + 15000 });
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => ({ rec: window.__rec, cls: window.__cls, start: window.__start, end: window.__end, left: [...document.querySelector('.nh').querySelectorAll('*')].filter((el) => /translate|rotate|scale|clip-path|opacity|filter/.test(el.getAttribute('style') || '')).length }));
      const during = r.cls.filter((e) => e.at >= r.start && e.at <= r.end + 100);
      row(`${tag}: no layout shift while it plays (${Math.round(r.end - r.start)} ms)`, during.reduce((s, e) => s + e.v, 0) === 0, { shifts: during.length, sum: during.reduce((s, e) => s + e.v, 0) });
      row(`${tag}: after the last frame the player leaves no style behind`, r.left === 0, { left: r.left });
      await c.close();
      // replay: seek a lab page to the run's own frame times
      const c2 = await ctxFor(opts), p2 = await open(c2, path + '?motionlab');
      await waitPlayer(p2, id);
      const pick = r.rec.filter((_, i) => i % Math.max(1, Math.floor(r.rec.length / 40)) === 0);
      const mism = [];
      for (const f of pick) {
        const st = await p2.evaluate(({ id, t }) => { window.NLMotion.players[id].seek(t); const st = {}; document.querySelector('.nh').querySelectorAll('*').forEach((el, i) => { if (el.style && el.style.length) st[i] = el.getAttribute('style'); }); return st; }, { id, t: f.t });
        if (JSON.stringify(st) !== JSON.stringify(f.st)) mism.push(Math.round(f.t));
      }
      row(`${tag}: replay matches the live run frame for frame (${pick.length} of its ${r.rec.length} frames)`, !mism.length, mism.length ? 'differs at ' + mism.slice(0, 5).join(', ') : undefined);
      await c2.close();
    }
    {
      // a second run, for the keyboard and the pointer (a pointer over the desktop hero drives hero.js's own parallax, which the
      // replay comparison above must not see)
      const c = await ctxFor(opts);
      const p = await open(c, path, `(${REC})(${JSON.stringify(id)})`);
      await p.waitForFunction(() => window.__start, null, { timeout: 15000 });
      // mid-sequence: Tab to the CTA, then click it
      await p.waitForTimeout(Math.min(900, D / 3));
      let tabs = 0, onCta = false, ring = false;
      for (; tabs < 40 && !onCta; tabs++) {
        await p.keyboard.press('Tab');
        onCta = await p.evaluate((g) => !!document.activeElement && document.activeElement.matches(g.join(',')), p0.guard);
      }
      if (onCta) ring = await p.evaluate(() => { const cs = getComputedStyle(document.activeElement); return cs.outlineStyle !== 'none' || cs.boxShadow !== 'none'; });
      const tFocus = await p.evaluate((id) => window.NLMotion.players[id].time, id);
      row(`${tag}: Tab reaches the call to action mid-sequence (t ${Math.round(tFocus)} ms)`, onCta && ring, { tabs, focusRing: ring });
      const href = await p.getAttribute(p0.guard[0], 'href');
      const tClick = await p.evaluate((id) => window.NLMotion.players[id].time, id);
      await p.locator(p0.guard[0]).first().click({ trial: true, timeout: 2000 }).then(() => true, () => false).then((ok) => row(`${tag}: the call to action takes a click mid-sequence (t ${Math.round(tClick)} ms, ${href})`, ok));
      await c.close();
    }

    if (label !== 'desktop fr') continue;

    /* reduced motion: no style is ever written */
    {
      const c = await ctxFor({ ...opts, reducedMotion: 'reduce' });
      const p = await open(c, path, () => {
        window.__writes = 0;
        new MutationObserver((ms) => ms.forEach((m) => { if (m.target.closest && m.target.closest('.nh')) window.__writes++; })).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] });
      });
      await p.waitForTimeout(D + 1500);
      const r = await p.evaluate(() => ({ writes: window.__writes, player: !!(window.NLMotion && Object.keys(window.NLMotion.players).length), greet: getComputedStyle(document.querySelector('.nh-lg')).clipPath, seal: getComputedStyle(document.querySelector('.nh-seal')).opacity }));
      // hero.js does not even load the player under reduced motion
      row(`${tag}: reduced motion: the player never writes a style`, r.greet === 'none' && r.seal === '1' && !r.player, r);
      await c.close();
    }

    /* JavaScript off, and the player's script failing: the hero is whole */
    for (const [name, o, route] of [['JavaScript off', { javaScriptEnabled: false }, null], ['the player failing to load', {}, '**/assets/motion/**']]) {
      const c = await ctxFor({ ...opts, ...o });
      if (route) await c.route(route, (r) => r.abort());
      const p = await open(c, path);
      await p.waitForTimeout(2500 + (route ? D : 0));
      const r = await p.evaluate((g) => {
        const vis = (s) => { const el = document.querySelector(s); if (!el) return 'missing'; const cs = getComputedStyle(el); return cs.opacity === '1' && cs.clipPath === 'none' && cs.visibility === 'visible' && (cs.scale === 'none' || cs.scale === '1'); };
        const cta = document.querySelector(g); const rc = cta.getBoundingClientRect(); const hit = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2);
        return { greet: vis('.nh-lg'), seal: vis('.nh-seal'), boot: vis('.nt-boot'), cta: !!hit && cta.contains(hit) };
      }, p0.guard[0]);
      row(`${tag}: ${name}: the hero shows its last frame, the CTA on top`, Object.values(r).every((v) => v === true), r);
      if (route) row(`${tag}: ${name}: no script error`, !p.errs.length, p.errs.slice(0, 2));
      await c.close();
    }

    /* midrange Android (emulated): Moto G Power class, Lighthouse's mobile profile */
    {
      const c = await b.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
      await c.addInitScript(NOINTRO); await c.addInitScript(`(${REC})(${JSON.stringify(id)})`);
      const p = await c.newPage();
      const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.goto(new URL(path, BASE).href, { waitUntil: 'load' });
      await p.waitForFunction(() => window.__end, null, { timeout: D + 30000 }).catch(() => {});
      const r = await p.evaluate(() => {
        const f = window.__fr, d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]); d.sort((a, b) => a - b);
        const q = (x) => d.length ? Math.round(d[Math.min(d.length - 1, Math.floor(d.length * x))] * 10) / 10 : null;
        const lt = window.__lt.filter((e) => e.at >= window.__start && e.at <= window.__end);
        return { frames: f.length, median: q(0.5), p95: q(0.95), worst: q(0.999), over50ms: d.filter((x) => x > 50).length, longTasks: lt.length, longestTask: lt.length ? Math.round(Math.max(...lt.map((e) => e.d))) : 0, ran: Math.round((window.__end || 0) - (window.__start || 0)) };
      });
      out.push(`· ${id} · phone fr: emulated midrange Android (CPU ×4, 412×823 @1.75), report only: ${JSON.stringify(r)}`); console.log(out.at(-1));
      await c.close();
    }
  }
}
await b.close(); srv.close && srv.close();

/* ---------- 3. the published set ---------- */
if (!process.argv.includes('--skip-stage')) {
  execFileSync(process.execPath, [join(ROOT, 'scripts/stage-site.mjs')], { cwd: ROOT, stdio: 'ignore' });
  const S = join(ROOT, '_site');
  const has = (p) => existsSync(join(S, p));
  const walk = (d, acc = []) => { for (const e of readdirSync(d)) { const f = join(d, e); if (statSync(f).isDirectory()) walk(f, acc); else acc.push(f.slice(S.length + 1)); } return acc; };
  const files = walk(S), editor = files.filter((f) => /(^|\/)tools\/|motion-lab|(^|\/)lab\.js$|validate\.js$/.test(f));
  const kb = (f) => (statSync(join(S, f)).size / 1000).toFixed(1);
  row(`bundle: the staged site has the player (${kb('assets/motion/motion.js')} kB) and its presets, and no editor file`, has('assets/motion/motion.js') && presets.every((p) => has(`assets/motion/presets/${p.id}.json`)) && !editor.length, editor.length ? editor : undefined);
}

console.log(`\n${fails ? '✗' : '✓'} motion: ${out.filter((l) => l.startsWith('✓')).length} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
