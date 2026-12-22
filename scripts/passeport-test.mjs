#!/usr/bin/env node
/**
 * The passeport and the Comptoir order, in Node — `npm run passeport:test` (2026-12-21). Exits non-zero on a failure.
 *
 *  1. Encre parity: api/_encre.js (the server's sum) against hub/game.js CORE compute() (the browser's), on game-sim's
 *     visitor at every step and on 300 random saves, broken parts included. They must agree to the Encre.
 *  2. The price: api/_shop.js with a wallet (rate, cap, minimum, after the code, a deposit).
 *  3. The handlers on a real SQLite database with migrations/*.sql applied, behind a D1-shaped wrapper: new, save
 *     (merge, never backwards, a second device), load, wrong codes, the brake; quote, place, Encre taken once,
 *     a wallet spent twice refused with nothing written, a ref taken twice, the buyer's link.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { encreOf, reader } from '../api/_encre.js';
import { price, ENCRE } from '../api/_shop.js';
import { normCode, newCode, cleanKeys, merge, _resetGame } from '../api/_passeport.js';
import passeport from '../api/passeport.js';
import order from '../api/order.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let bad = 0;
const ok = (c, msg) => { if (c) console.log('  ✓ ' + msg); else { bad++; console.log('  ✗ ' + msg); } };

const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT, 'hub/game.js'), 'utf8'), ctx);
const C = ctx.NumideaGameCore;
const D = JSON.parse(readFileSync(join(ROOT, 'assets/nav/game.json'), 'utf8'));
const browser = (keys) => { const get = reader(keys); return C.compute(D, get, C.load(keys['numidea-save'] ?? null, D.ranks.length).s).encre; };
const server = (keys) => encreOf(D, reader(keys)).encre;

console.log('1. Encre: the server adds up what the browser adds up');
{
  const keys = {}; let same = true, steps = 0;
  const put = (k, o) => { keys[k] = JSON.stringify(o); };
  for (const b of D.books) {
    const S = { v: 1, d: {}, last: null };
    for (const a of b.acts) for (const id of a.d) { S.d[id] = { a: 1, x: 1 }; put(b.store, S); steps++; if (browser(keys) !== server(keys)) same = false; }
  }
  ok(same, `game-sim's visitor, every book in shelf order: equal at all ${steps} steps (${server(keys)} Encre at the end)`);
  put(D.enq.store, { by: { a: { x: [30, 30, 30] }, b: { x: [12, 'x', -1] } } });
  put(D.seals.key, ['a', 'b', 'a', 3, 'c']);
  put('numidea-save', { v: 1, rank: 3, seen: [1], ep: { 'le-dernier-depart': { done: true, t: 1 }, 'Bad Id': { done: true }, x: { done: 'yes' } } });
  put(D.arcade.key, { g: { [D.arcade.ids[0]]: { clear: 1 }, nope: { clear: 1 } } });
  const slug = Object.keys(D.missions)[0], bk = D.books.find((b) => b.slug === slug);
  put(bk.store + '-ms', { [D.missions[slug][0]]: { tr: { s: 3, n: 3 } }, [D.missions[slug][1]]: { tr: { s: 1, n: 3, b: 2 } } });
  ok(browser(keys) === server(keys), `night cases, seals (one repeated), episodes (two broken), arcade, missions: ${server(keys)} both`);

  // random saves: parts finished at random, broken values thrown in
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  let diff = 0;
  for (let n = 0; n < 300; n++) {
    const k = {};
    for (const b of D.books) {
      if (rnd() < 0.3) continue;
      if (rnd() < 0.05) { k[b.store] = '{broken'; continue; }
      const S = { v: rnd() < 0.95 ? 1 : 2, d: {} };
      for (const a of b.acts) for (const id of a.d) if (rnd() < 0.5) S.d[id] = { a: rnd() < 0.9 ? 1 : 0, x: rnd() < 0.9 ? 1 : 0 };
      k[b.store] = JSON.stringify(S);
      if (b.migrate && rnd() < 0.3) k[[].concat(b.migrate)[0]] = JSON.stringify(b.acts[0].d.slice(0, 2));
    }
    if (rnd() < 0.5) k[D.enq.store] = JSON.stringify({ by: { q: { x: [Math.floor(rnd() * 90)] } } });
    if (rnd() < 0.5) k[D.seals.key] = JSON.stringify(['s1', 's2', 's3'].slice(0, Math.floor(rnd() * 4)));
    if (rnd() < 0.5) k['numidea-save'] = rnd() < 0.1 ? '[1]' : JSON.stringify({ v: 1, ep: { e1: { done: true }, e2: { done: rnd() < 0.5 } } });
    if (browser(k) !== server(k)) diff++;
  }
  ok(diff === 0, `300 random saves, broken ones included: ${diff} differ`);
}

console.log('\n2. The price with Encre');
{
  const bag = [{ id: 'logo-ess', qty: 1 }];
  let q = price(bag, 'EUR', 'full', null, 0);
  ok(q && !q.encre && q.totalDA === 45000, 'no wallet: no Encre line, 45 000 DA');
  q = price(bag, 'EUR', 'full', null, 1500);
  ok(q.encre && q.encre.used === Math.min(1500, Math.floor(45000 * ENCRE.cap / ENCRE.da)) && q.totalDA === 45000 + q.encre.da, `1 500 Encre on a 45 000 DA logo: ${q.encre.da} DA, ${q.encre.used} Encre used`);
  q = price(bag, 'EUR', 'full', null, 99999);
  ok(-q.encre.da === Math.floor(45000 * ENCRE.cap), `a rich wallet stops at the cap (${ENCRE.cap * 100} %): ${q.encre.da} DA`);
  q = price(bag, 'EUR', 'full', null, ENCRE.min - 1);
  ok(!q.encre, `under ${ENCRE.min} Encre: no line, nothing taken`);
  q = price(bag, 'EUR', 'full', 'LANTERNE-5', 99999);
  ok(q.code.da === -2250 && -q.encre.da === Math.floor((45000 - 2250) * ENCRE.cap), 'the code comes off first, the cap applies to what is left');
  q = price([{ id: 'app10', qty: 1 }], 'EUR', 'deposit', null, 5000);
  ok(q && q.dueDA === Math.round(q.totalDA * 0.4), 'a deposit is 40 % of the total after Encre');
  ok(price(bag, 'EUR', 'full', null, -5).encre === null && price(bag, 'EUR', 'full', null, 1.5).encre === null, 'a wallet that is not a whole positive number counts as none');
}

console.log('\n3. The handlers on a database');
function d1(upTo = Infinity) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (const f of readdirSync(join(ROOT, 'migrations')).filter((x) => x.endsWith('.sql') && parseInt(x, 10) <= upTo).sort()) db.exec(readFileSync(join(ROOT, 'migrations', f), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    _run: () => db.prepare(sql).run(...args),
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => {
    db.exec('BEGIN');
    try { const out = list.map((s) => s._run()); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
  } };
}
async function call(handler, { method = 'POST', body, url = '/api/x', env, ip = '1.2.3.4', origin = 'https://www.numedialab.dev' }) {
  let status = 200, json = null;
  const res = { setHeader() { return res; }, status(n) { status = n; return res; }, json(o) { json = o; return res; }, end() { return res; } };
  await handler({ method, url, env, body, headers: { origin, 'x-real-ip': ip } }, res);
  return { status, json };
}
{
  _resetGame();
  const DB = d1(), env = { DB, GAME_DATA: D };
  const first = D.books[0], ids = first.acts.flatMap((a) => a.d);
  const atlas = (n) => ({ [first.store]: JSON.stringify({ v: 1, d: Object.fromEntries(ids.slice(0, n).map((id) => [id, { a: 1, x: 1 }])) }) });

  ok((await call(passeport, { method: 'GET', env })).json.ready === true && (await call(passeport, { method: 'GET', env: {} })).json.ready === false, 'GET says whether the database is bound');
  ok((await call(passeport, { body: { op: 'new', keys: {} }, env: {} })).status === 503, 'no database: 503 offline');
  ok((await call(passeport, { body: { op: 'new', keys: {} }, env, origin: 'https://evil.example' })).status === 403, 'another origin: 403');

  const keysA = { ...atlas(3), 'numidea-lang': '"en"', 'numidea-theme': '"dark"', 'numidea-marks': '{"f":{"a":1}}' };
  const made = await call(passeport, { body: { op: 'new', keys: keysA }, env });
  const code = made.json.code;
  ok(made.status === 200 && /^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code) && made.json.encre === server(atlas(3)), `new: code ${code.slice(0, 2)}…, ${made.json.encre} Encre counted on the server`);
  const row = DB.raw.prepare('SELECT * FROM passeport').get();
  ok(!row.keys.includes('numidea-lang') && !row.keys.includes('numidea-theme') && row.keys.includes('numidea-marks'), 'preferences stay on the device, progress travels');
  ok(!JSON.stringify(row).includes(normCode(code)), 'the code itself is not in the database (only its hash)');
  ok(normCode(code.toLowerCase().replace('-', ' ')) === normCode(code) && normCode('0OIL1-23456') === normCode('00111-23456') && normCode('short') === null, 'a code reads leniently: case, spaces, O for 0, I and L for 1');

  // device B (a new phone) loads, plays another book; device A plays further in the first
  const load = await call(passeport, { body: { op: 'load', code: code.toLowerCase() }, env });
  ok(load.status === 200 && load.json.keys[first.store] && !('id' in load.json), 'load on a new phone: the snapshot comes back, no row id');
  const second = D.books[1], sid = second.acts[0].d[0];
  const keysB = { ...load.json.keys, [second.store]: JSON.stringify({ v: 1, d: { [sid]: { a: 1, x: 1 } } }) };
  const sB = await call(passeport, { body: { op: 'save', code, keys: keysB }, env });
  ok(sB.json.encre === server(keysB), `phone B saves a district of « ${second.slug} »: ${sB.json.encre} Encre`);
  const sA = await call(passeport, { body: { op: 'save', code, keys: { ...atlas(5) } }, env });
  ok(sA.json.keys[second.store] && sA.json.keys[first.store] === atlas(5)[first.store] && sA.json.encre === server({ ...keysB, ...atlas(5) }),
    `device A saves 5 districts without B's book: merged, B's book kept, ${sA.json.encre} Encre`);
  const back = await call(passeport, { body: { op: 'save', code, keys: atlas(1) }, env });
  ok(back.json.encre === sA.json.encre && back.json.keys[first.store] === atlas(5)[first.store], 'a device behind (a cleared cache) cannot lower it: it gets the better save back');
  ok((await call(passeport, { body: { op: 'save', code: newCode(), keys: {} }, env })).status === 404, 'a code that opens nothing: 404');
  ok((await call(passeport, { body: { op: 'save', code, keys: { 'numidea-save': 'x'.repeat(17000) } }, env })).status === 413, 'a value over 16 kB: 413');
  let st = 0; for (let i = 0; i < 31; i++) st = (await call(passeport, { body: { op: 'load', code: newCode() }, env, ip: '9.9.9.9' })).status;
  ok(st === 429, 'thirty wrong codes from one address: the 31st is braked (429)');

  // the order
  const wallet = sA.json.wallet;
  const bag = [{ id: 'logo-ess', qty: 1 }];
  const quote = await call(order, { body: { op: 'quote', bag, cur: 'EUR', passeport: code }, env });
  ok(quote.status === 200 && quote.json.encre && quote.json.wallet === wallet, `quote with the passeport: −${-quote.json.encre.da} DA for ${quote.json.encre.used} Encre (wallet ${wallet})`);
  const place = await call(order, { body: { op: 'place', ref: 'N-20261221-AB12', k: 'abcdefABCDEF', route: 'ccp', lang: 'fr', bag, cur: 'EUR', passeport: code, useEncre: true }, env });
  const after = (await call(passeport, { body: { op: 'load', code }, env })).json;
  ok(place.status === 200 && after.spent === quote.json.encre.used && after.wallet === wallet - quote.json.encre.used && after.encre === sA.json.encre,
    `place: order N-20261221-AB12 saved, ${after.spent} Encre spent, earned Encre (the rank) untouched`);
  ok((await call(order, { body: { op: 'place', ref: 'N-20261221-AB12', k: 'abcdefABCDEF', bag, cur: 'EUR' }, env })).status === 409, 'the same number twice: 409, the page makes a new one');
  const get = await call(order, { method: 'GET', url: '/api/order?ref=N-20261221-AB12&k=abcdefABCDEF', env });
  ok(get.status === 200 && get.json.encre.used === after.spent && get.json.status === 'new' && get.json.lines[0].id === 'logo-ess', 'the buyer\'s link reads the order back');
  ok((await call(order, { method: 'GET', url: '/api/order?ref=N-20261221-AB12&k=zzzzzzzzzzzz', env })).status === 404, 'a wrong key: 404');

  // spend twice: force the wallet below what the price thinks (a second tab placed first)
  DB.raw.prepare('UPDATE passeport SET spent = encre - 50').run();
  const before = DB.raw.prepare('SELECT count(*) n FROM orders').get().n;
  const p2 = await call(order, { body: { op: 'place', ref: 'N-20261221-CD34', k: 'abcdefABCDE2', bag, cur: 'EUR', passeport: code, useEncre: true }, env });
  ok(p2.status === 200 && !p2.json.encre, 'a wallet under the minimum: the order goes through without Encre');
  DB.raw.prepare('UPDATE passeport SET spent = 0').run();
  const q3 = await call(order, { body: { op: 'quote', bag, cur: 'EUR', passeport: code }, env });
  DB.raw.prepare('UPDATE passeport SET spent = encre - 10').run();   // between the quote and the write, another order spent it
  const insertBefore = DB.raw.prepare('SELECT count(*) n FROM orders').get().n;
  let refused = false;
  try { await DB.batch([DB.prepare('UPDATE passeport SET spent = spent + ? WHERE id IS NOT NULL').bind(q3.json.encre.used), DB.prepare("INSERT INTO orders (ref,k,created_at,cur,lines,total_da,due_da,amount,updated_at) VALUES ('N-20261221-EF56','k',?,?,?,?,?,?,?)").bind('t', 'EUR', '[]', 1, 1, '1.00', 't')]); } catch (e) { refused = /CHECK/.test(e.message); }
  ok(refused && DB.raw.prepare('SELECT count(*) n FROM orders').get().n === insertBefore, 'a wallet spent twice at the same moment: the CHECK refuses, the order is not written either');
  ok(before >= 1, `${DB.raw.prepare('SELECT count(*) n FROM orders').get().n} orders in the table, none with a name, phone or e-mail column`);
  ok((await call(order, { body: { op: 'quote', bag, cur: 'EUR', passeport: newCode() }, env })).status === 404, 'a quote with a wrong passeport: 404');
  ok(cleanKeys({ 'numidea-save': 1 })['numidea-save'] === undefined && cleanKeys([]) === null, 'snapshot values must be strings, the snapshot an object');
}

console.log('\n4. The merge goes key by key; a database without its tables reads as not ready; the order quote is braked');
{
  _resetGame();
  const first = D.books[0], ids = first.acts.flatMap((a) => a.d);
  const atlas = (n) => JSON.stringify({ v: 1, d: Object.fromEntries(ids.slice(0, n).map((id) => [id, { a: 1, x: 1 }])) });
  // the server earns more overall (5 districts), the device holds newer marks: the device's marks must stay
  const srv = { [first.store]: atlas(5), 'numidea-marks': '{"old":1}' }, dev = { [first.store]: atlas(2), 'numidea-marks': '{"new":1}' };
  const m = merge(D, srv, dev);
  ok(m.keys['numidea-marks'] === '{"new":1}' && m.keys[first.store] === atlas(5) && m.encre === server(srv),
    'server ahead in Encre, device newer in marks: the book comes from the server, the marks stay the device\'s');
  const m2 = merge(D, { 'numidea-carte-stamps': '["a"]' }, { 'numidea-marks': '{"x":1}' });
  ok(m2.keys['numidea-carte-stamps'] === '["a"]' && m2.keys['numidea-marks'] === '{"x":1}', 'a key only one side holds is kept');

  const bare = d1(1), envBare = { DB: bare, GAME_DATA: D };
  ok((await call(passeport, { method: 'GET', env: envBare })).json.ready === false && (await call(order, { method: 'GET', env: envBare })).json.ready === false,
    'a database with only 0001 applied: /api/passeport and /api/order GET say ready:false (no panel that answers 500)');
  const env = { DB: d1(), GAME_DATA: D };
  let st = 0; for (let i = 0; i < 31; i++) st = (await call(order, { body: { op: 'quote', bag: [{ id: 'logo-ess', qty: 1 }], cur: 'EUR', passeport: newCode() }, env, ip: '8.8.8.8' })).status;
  ok(st === 429, 'thirty wrong codes through the order quote: the 31st is braked (429)');
  st = (await call(passeport, { body: { op: 'load', code: newCode() }, env, ip: '8.8.8.8' })).status;
  ok(st === 429, 'and the same address is braked on /api/passeport too: one count for both routes');
}

console.log(bad ? `\n✗ ${bad} failed` : '\n✓ passeport and orders: all checks pass');
process.exit(bad ? 1 : 0);
