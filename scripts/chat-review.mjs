#!/usr/bin/env node
/**
 * The chat's weekly review (`npm run chat:review -- <export> [more exports]`, 2026-12-14, owner's « Full architect
 * rebuild »). api/yasser.js writes one line per chat event to the platform's logs, each starting « chat {json} »
 * (api/_chatflow.js logTurn): a turn with its job, sure/unsure, signal, outcome, handoff reason, speed and tokens; a
 * rating; a tap on the handoff card. This reads exports of those logs and prints the review the blueprint promised:
 *   · how many conversations the chat handled alone, how many went to the real Yasser and why;
 *   · what visitors did with the handoff card (WhatsApp, the form, kept talking);
 *   · unsure answers, ratings by job, guard replacements, errors, speed and cost;
 *   · the questions it could not answer (already scrubbed by the route), grouped, most asked first: the knowledge
 *     pack's gaps (scripts/build-chat-kb.mjs reads the site's pages, so a gap is fixed on the page, not in the pack).
 *
 * Where the exports come from:
 *   Cloudflare (the live site): dashboard → Workers → numidea-tech → Observability → Events, filter « chat { », export
 *   JSON. Workers Logs keeps a few days, so export weekly.
 *   Vercel (previews): the deployment's Logs tab, filter « chat { », download.
 * Any text or JSON file works: every string that contains « chat {…} » is read, wherever it sits in the export.
 * --json prints the numbers as JSON instead of the text review.
 */
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2), asJson = args.includes('--json'), files = args.filter((a) => a !== '--json');
if (!files.length) { console.error('usage: npm run chat:review -- <log export> [more] [--json]'); process.exit(2); }

// every « chat {…} » in a file, from plain lines or from strings anywhere inside a JSON export
const events = [];
const take = (str) => {
  let i = str.indexOf('chat {');
  while (i >= 0) {
    const start = i + 5; let depth = 0, end = -1, inStr = false;
    for (let k = start; k < str.length; k++) {
      const c = str[k];
      if (inStr) { if (c === '\\') k++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) { end = k + 1; break; } }
    }
    if (end < 0) break;
    try { const o = JSON.parse(str.slice(start, end)); if (o && o.v === 1 && o.ev) events.push(o); } catch { /* not ours */ }
    i = str.indexOf('chat {', end);
  }
};
const walk = (v) => { if (typeof v === 'string') take(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { /* NDJSON or plain text */ }
  if (parsed) walk(parsed);
  else text.split('\n').forEach((line) => { const t = line.trim(); if (!t) return; try { walk(JSON.parse(t)); } catch { take(t); } });
}
// an event may sit in an export twice (a log line and its message field): one per timestamp and content
const seen = new Set();
const ev = events.filter((e) => { const k = JSON.stringify(e); if (seen.has(k)) return false; seen.add(k); return true; });
if (!ev.length) { console.error('no « chat { » lines found in ' + files.join(', ')); process.exit(1); }

const count = (list, key) => list.reduce((m, x) => { const k = typeof key === 'function' ? key(x) : x[key]; m[k] = (m[k] || 0) + 1; return m; }, {});
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0) + ' %';
const turns = ev.filter((e) => e.ev === 'turn'), model = turns.filter((t) => t.out !== 'offline' && t.out !== 'error' && t.out !== 'guard' && !t.free);
const handoffs = turns.filter((t) => t.out === 'handoff');
const taps = count(ev.filter((e) => /^handoff_/.test(e.ev)), 'ev');
const rates = ev.filter((e) => e.ev === 'rate');
const dates = ev.map((e) => e.at).filter(Boolean).sort();
// the chat model's list price, as api/yasser.js states it: $0.10 / $0.50 per million tokens; cache reads at a tenth
const cost = model.reduce((s, t) => s + ((t.tin || 0) * 0.10 + (t.tcache || 0) * 0.01 + (t.tout || 0) * 0.50) / 1e6, 0);
const ms = model.map((t) => t.ms || 0).sort((a, b) => a - b), med = ms.length ? ms[Math.floor(ms.length / 2)] : 0, p90 = ms.length ? ms[Math.floor(ms.length * 0.9)] : 0;
const gaps = Object.entries(count(turns.filter((t) => t.gap), (t) => t.gap.toLowerCase().replace(/[?!.…]+$/, '').trim())).sort((a, b) => b[1] - a[1]);

const out = {
  from: dates[0], to: dates[dates.length - 1],
  turns: turns.length, alone: turns.length - handoffs.length, handoffs: handoffs.length,
  handoffWhy: count(handoffs, 'why'), taps,
  unsure: model.filter((t) => t.sure === false).length, clarify: turns.filter((t) => t.out === 'clarify').length,
  jobs: count(model, 'job'), pages: count(turns, 'page'), langs: count(turns, 'lang'),
  ratings: Object.fromEntries(Object.entries(count(rates, (r) => r.job || 'other')).map(([j]) => [j, { up: rates.filter((r) => (r.job || 'other') === j && r.val === 'up').length, down: rates.filter((r) => (r.job || 'other') === j && r.val === 'down').length }])),
  guard: turns.filter((t) => t.guard).length, inject: turns.filter((t) => t.why === 'inject').length,
  offline: turns.filter((t) => t.out === 'offline').length, errors: turns.filter((t) => t.out === 'error').length,
  msMedian: med, msP90: p90, costUsd: Math.round(cost * 10000) / 10000, gaps
};
if (asJson) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }

const rows = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k.padEnd(14)} ${String(v).padStart(5)}`).join('\n') || '  (none)';
console.log(`Chat review, ${out.from || '?'} → ${out.to || '?'}

Turns: ${out.turns}
  handled by the AI alone  ${out.alone} (${pct(out.alone, out.turns)})
  handed to the real Yasser ${out.handoffs} (${pct(out.handoffs, out.turns)})
Why it handed off:
${rows(out.handoffWhy)}
What visitors did with the card:
${rows(out.taps)}
Unsure answers: ${out.unsure} of ${model.length} model turns (${pct(out.unsure, model.length)}); clarifying questions: ${out.clarify}
Jobs:
${rows(out.jobs)}
Ratings by job (up / down):
${Object.entries(out.ratings).map(([j, r]) => `  ${j.padEnd(14)} ${r.up} / ${r.down}`).join('\n') || '  (none)'}
Guard replaced a reply: ${out.guard}; rule-rewriting attempts: ${out.inject}
Chat paused (no key or day limit): ${out.offline}; errors: ${out.errors}
Speed: median ${out.msMedian} ms, 90 % under ${out.msP90} ms
Model cost: about $${out.costUsd}
Pages:
${rows(out.pages)}
Languages:
${rows(out.langs)}

Questions it could not answer (fix the page they are about, then npm run build refreshes the pack):
${out.gaps.slice(0, 25).map(([q, n]) => `  ×${n}  ${q}`).join('\n') || '  (none)'}`);
