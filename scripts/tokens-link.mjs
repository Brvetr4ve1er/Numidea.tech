#!/usr/bin/env node
/**
 * `npm run tokens:link` — every spacing, corner and colour typed by hand that equals a token becomes that token
 * (8px → var(--s-2)), so moving the token moves it (2026-12-22). The pages look the same after it: only values
 * equal to the token's own are touched, in sheets whose every page loads the tokens (scripts/lib/design-values.mjs).
 *   --dry            say what would change, write nothing
 *   <file> …         these stylesheets only
 * Run it again whenever new hand-typed values pile up; then npm run first.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './site.mjs';
import { linkAll } from './lib/design-values.mjs';

const only = process.argv.slice(2).filter((a) => !a.startsWith('--')), dry = process.argv.includes('--dry');
const { files, counts } = linkAll();
const list = Object.entries(files).filter(([f]) => !only.length || only.includes(f));
if (!dry) for (const [f, t] of list) writeFileSync(join(ROOT, f), t);
console.log(`${dry ? 'would link' : 'linked'} in ${list.length} stylesheets${only.length ? '' : ': ' + Object.entries(counts).map(([g, n]) => `${n} ${g}`).join(', ')}`);
