#!/usr/bin/env node
/**
 * The motion presets' gate — `npm run motion:check`, part of `npm run check` (2026-12-18).
 *
 * 1. Every preset in assets/motion/presets/ passes tools/motion-lab/validate.js (the editor's
 *    own rules: paint-only properties, rest at both ends, at most 5 s, a named guard) and is
 *    saved in the editor's byte order (so an export round-trips without a diff).
 * 2. No editor code ships: tools/ is outside the deploy list, and no published page, script or
 *    stylesheet loads anything from tools/ or calls the lab's /__motion/ routes.
 * 3. Every preset a script names exists, and every preset is named by a script.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, DEPLOY, NOT_DEPLOYED, isDeploySkipped, isDeployPathSkipped } from './site.mjs';
import { validate, serialize } from '../tools/motion-lab/validate.js';
import { stripComments } from './lib/strip-comments.mjs';

const bad = [];
const DIR = join(ROOT, 'assets/motion/presets');
const ids = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
for (const id of ids) {
  const file = join(DIR, id + '.json'), text = readFileSync(file, 'utf8');
  let p; try { p = JSON.parse(text); } catch (e) { bad.push(`${id}.json: not JSON (${e.message})`); continue; }
  const v = validate(p);
  v.errors.forEach((e) => bad.push(`${id}.json ${e}`));
  if (v.ok && p.id !== id) bad.push(`${id}.json: its id is "${p.id}"; the file is named after the id`);
  if (v.ok && serialize(p) !== text) bad.push(`${id}.json: not in the editor's byte order (save it from npm run motion:lab, or run its serialize())`);
}

if (DEPLOY.includes('tools') || !NOT_DEPLOYED.includes('tools')) bad.push('scripts/site.mjs: tools/ (the motion lab) must be in NOT_DEPLOYED, never in DEPLOY');
// a same-site path into tools/ (an outside URL that merely contains /tools/ is not ours), the lab's routes, or its files by name
const LOADS_EDITOR = /["'`(](?:\.{1,2}\/|\/)*tools\/|\/__motion\/|motion-lab\/(?:lab|validate)\.js/;
const named = new Set();
const walk = (p) => {
  const rel = relative(ROOT, p);
  if (isDeploySkipped(p.split(/[\\/]/).pop()) || isDeployPathSkipped(rel)) return;
  const st = statSync(p);
  if (st.isDirectory()) { for (const e of readdirSync(p)) walk(join(p, e)); return; }
  if (!/\.(?:html?|m?js|css)$/i.test(p) || st.size > 3e6) return;
  const raw = readFileSync(p, 'utf8'), s = /\.(?:m?js|css)$/i.test(p) ? stripComments(raw, p) : raw;   // as published: stage-site strips comments
  if (LOADS_EDITOR.test(s)) bad.push(`${rel}: loads editor code (tools/ or the lab's routes); the editor is dev-only`);
  for (const m of s.matchAll(/motion\/presets\/([a-z0-9-]+)\.json/g)) named.add(m[1]);
};
for (const d of DEPLOY) if (existsSync(join(ROOT, d))) walk(join(ROOT, d));
for (const n of named) if (!ids.includes(n)) bad.push(`a published script plays motion/presets/${n}.json, which does not exist`);
for (const id of ids) if (!named.has(id)) bad.push(`assets/motion/presets/${id}.json is played by no published script`);

if (bad.length) { console.error('✗ motion presets:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`✓ motion: ${ids.length} preset${ids.length > 1 ? 's' : ''} valid and played (${ids.join(', ')}); no editor code in the published set`);
