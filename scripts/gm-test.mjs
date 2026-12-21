#!/usr/bin/env node
/**
 * The game master and La Carte's community counter, in Node — `npm run gm:test` (2026-12-21, plan steps 13 and 14).
 * Exits non-zero on a failure. No network: the model call is a stub that records what api/yasser.js would send.
 *
 *  1. api/_player.js: the card it writes for a new player, a reader mid-book, a failed mission, a passeport wallet.
 *  2. api/yasser.js: the chat turn carries the PLAYER block from a passeport (read from a real SQLite database behind a
 *     D1-shaped wrapper, as scripts/passeport-test.mjs does) or from the device's keys; a code that opens nothing adds
 *     nothing; preferences never reach it.
 *  3. api/community.js: ready, sums per week, the cap per report, the brake, the origin.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { readPlayer } from '../api/_player.js';
import { QUESTS } from '../api/_kb.js';
import { SYNC_KEY, _resetGame } from '../api/_passeport.js';
import passeport from '../api/passeport.js';
import yasser from '../api/yasser.js';
import community, { weekOf, MAX_REPORT } from '../api/community.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const D = JSON.parse(readFileSync(join(ROOT, 'assets/nav/game.json'), 'utf8'));
let bad = 0;
const ok = (c, msg) => { if (c) console.log('  ✓ ' + msg); else { bad++; console.log('  ✗ ' + msg); } };

function d1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(join(ROOT, 'migrations')).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(join(ROOT, 'migrations', f), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    _run: () => db.prepare(sql).run(...args),
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => { db.exec('BEGIN'); try { const o = list.map((s) => s._run()); db.exec('COMMIT'); return o; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
async function call(handler, { method = 'POST', body, env, ip = '1.2.3.4', origin = 'https://www.numedialab.dev' }) {
  let status = 200, json = null;
  const res = { statusCode: 200, setHeader() { return res; }, status(n) { status = n; return res; }, json(o) { json = o; return res; }, end() { status = res.statusCode === 200 ? status : res.statusCode; return res; }, write() { return true; } };
  await handler({ method, url: '/api/x', env, body, headers: { origin, 'x-real-ip': ip, 'x-forwarded-for': ip } }, res);
  return { status, json };
}
const atlas = (book, ids, extra = {}) => ({ [book.store]: JSON.stringify({ v: 1, d: Object.fromEntries(ids.map((id) => [id, { a: 1, x: 1 }])), ...extra }) });
const banque = D.books.find((b) => b.slug === 'banque'), marque = D.books.find((b) => b.slug === 'marque');

console.log('1. The player card');
{
  const fresh = readPlayer(D, QUESTS, {});
  ok(fresh.next.kind === 'start' && fresh.next.book === 'banque', 'a new player is sent to the anti-scam book first');
  ok(fresh.lines.some((l) => l.startsWith('Source: this device only')), 'no passeport: the card says the progress lives in one browser');

  const mid = readPlayer(D, QUESTS, { ...atlas(marque, ['b1', 'b2']), 'numidea-save': JSON.stringify({ v: 1, rank: 1, last: 'marque' }) });
  ok(mid.next.kind === 'continue' && mid.next.book === 'marque' && mid.next.id === 'b3', 'mid-book: the next quest is the first district not done (marque b3)');
  ok(mid.lines.some((l) => /NEXT QUEST.*Le logo vient après/.test(l)), 'the quest names the book by its French title');
  ok(mid.encre === 200, 'two districts = 200 Encre, from the server sum');

  const failed = readPlayer(D, QUESTS, { ...atlas(banque, ['porte']), [banque.store + '-ms']: JSON.stringify({ b2: { tr: { s: 1, n: 6 } } }) });
  ok(failed.next.kind === 'retry' && failed.next.id === 'b2', 'a failed mission (1/6) comes first, to be explained');
  ok(failed.lines.some((l) => /Missions failed.*Trier un message suspect/.test(l)), 'the failed mission is named');

  const rich = readPlayer(D, QUESTS, atlas(banque, banque.acts.flatMap((a) => a.d)), { saved: true, wallet: 950 });
  ok(rich.lines.some((l) => /wallet.*950.*enough to spend at the Comptoir/.test(l)), 'a passeport wallet over the minimum: the card says the Comptoir can be paid');
  ok(rich.next.book !== 'banque', 'a finished book is not handed out again');
}

console.log('2. The chat turn carries the player');
{
  _resetGame();
  const DB = d1(), env = { DB, GAME_DATA: D };
  let sent = null;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    sent = JSON.parse(init.body);
    const reply = { line: 'Salut.', emotion: 'neutral', act: 'none', kuro: 'none', memo: '', next: [], go: ['banque'], job: 'game', sure: true, signal: 'none' };
    return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(reply) }], usage: {} }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  process.env.ANTHROPIC_API_KEY = 'test';
  const turn = (extra, ip) => call(yasser, { env, ip, body: { history: [{ role: 'user', content: 'Je fais quoi maintenant ?' }], page: 'lanterne', lang: 'fr', chat: true, ...extra } });
  const block = () => (sent && sent.system[sent.system.length - 1].text) || '';
  try {
    const made = await call(passeport, { env, body: { op: 'new', keys: atlas(marque, ['b1']) } });
    const r1 = await turn({ passeport: made.json.code }, '5.5.5.1');
    ok(r1.status === 200 && /PLAYER/.test(block()) && /Source: their passeport/.test(block()), 'a passeport code: the save is read from D1 and goes in the page block');
    ok(/wallet/.test(block()), 'the passeport adds the Encre wallet');
    ok(!/PLAYER \(their/.test(sent.system[1].text), 'the cached blocks stay byte-identical (the player is in the uncached one)');

    await turn({ passeport: 'ZZZZZ-ZZZZZ' }, '5.5.5.2');
    ok(!/PLAYER/.test(block()), 'a code that opens nothing: no player');

    await turn({ play: { ...atlas(banque, ['porte', 'acces']), 'numidea-lang': 'en', 'numidea-chat': '{"m":[]}' } }, '5.5.5.3');
    if (process.env.GM_DEBUG) console.log(block());
    ok(/Source: this device only/.test(block()) && /Ma banque, sans piège » 2\/12/.test(block()), 'no passeport: the device keys give the card (banque 2/12)');
    ok(!/numidea-lang|numidea-chat/.test(JSON.stringify(sent)), 'preferences and the chat memory never travel');

    await turn({}, '5.5.5.4');
    ok(!/PLAYER/.test(block()), 'nothing played: no player block');
    ok(sent.system[1].text.includes('Game master:'), 'the chat rules carry the game master job');
  } finally { globalThis.fetch = realFetch; delete process.env.ANTHROPIC_API_KEY; }
  ok(SYNC_KEY.test('numidea-counted'), 'numidea-counted travels with a passeport (a restored phone does not count twice)');
}

console.log('3. The community counter');
{
  const DB = d1(), env = { DB };
  ok((await call(community, { method: 'GET', env: {} })).json.ready === false, 'no database: ready:false');
  ok((await call(community, { body: { lessons: 3 }, env, origin: 'https://evil.example' })).status === 403, 'another origin: 403');
  ok((await call(community, { body: { scams: 2, lessons: 5 }, env })).status === 204, 'a report: 204');
  await call(community, { body: { scams: 999, lessons: -4 }, env, ip: '9.9.9.9' });
  const g = (await call(community, { method: 'GET', env })).json;
  ok(g.ready && g.week === weekOf() && g.scams === 2 + MAX_REPORT && g.lessons === 5, `the week sums, each report capped at ${MAX_REPORT}, negatives dropped`);
  let st = 0; for (let i = 0; i < 25; i++) st = (await call(community, { body: { lessons: 1 }, env, ip: '7.7.7.7' })).status;
  ok(st === 429, 'the brake: 20 reports an hour per address');
  ok(weekOf(Date.UTC(2026, 11, 27, 23)) === '2026-12-21' && weekOf(Date.UTC(2026, 11, 28)) === '2026-12-28', 'weeks start on Monday (UTC)');
}

if (bad) { console.log(`\n${bad} failed`); process.exit(1); }
console.log('\nall good');
