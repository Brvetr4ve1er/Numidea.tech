#!/usr/bin/env node
/**
 * npm run contact:test: api/contact.js against a real SQLite (node:sqlite, the engine D1 runs) built from
 * migrations/0001_contact.sql, and a fake send_email binding. No network, no Cloudflare account.
 * Covers: a stored message with its « reçu », the studio email (to, reply-to, subject), the mail-off and mail-failed
 * paths, field errors, the origin gate, the honeypot, the brake, the scripts-off form post and its HTML receipt,
 * and the 503 that sends the page back to the mail app when no database is bound.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ROOT } from './site.mjs';
import handler from '../api/contact.js';

process.env.CONTACT_SALT = 'test-salt';   // the Worker secret; its absence is tested at the end
let failed = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) failed++; };

function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(ROOT, 'migrations/0001_contact.sql'), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
  });
  return { prepare: (sql) => stmt(sql), raw: db };
}

async function call({ env, body, origin = 'https://www.numedialab.dev', type = 'application/json', ip = '1.2.3.4', method = 'POST', referer }) {
  const headers = { origin, 'content-type': type, 'x-real-ip': ip };
  if (referer) headers.referer = referer;
  const out = { status: 200, headers: {}, chunks: [] };
  const res = {
    setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
    status(n) { out.status = n; return res; },
    json(o) { out.json = o; return res; },
    write(s) { out.chunks.push(s); },
    end() { return res; },
  };
  await handler({ method, headers, body, env }, res);
  out.text = out.chunks.join('');
  return out;
}

const good = { name: 'Amina B.', email: 'amina@example.dz', message: 'Un site pour ma boulangerie à Sétif.\nTrois pages.', lang: 'fr', way: 'prev', source: 'fb-ad-12', page: '/' };

{ // stored + mailed
  const sent = [];
  const env = { DB: d1(), EMAIL: { send: async (m) => { sent.push(m); return { messageId: 'x' }; } } };
  const r = await call({ env, body: good });
  ok(r.status === 200 && /^NL-\d{6}-[2-9A-HJKMNP-Z]{4}$/.test(r.json?.ref || ''), `stored: 200 with a reçu (${r.json?.ref})`);
  ok(r.json?.mail === 'sent', 'the studio email went out');
  const row = env.DB.raw.prepare('SELECT * FROM contact_messages').get();
  ok(row && row.ref === r.json.ref && row.message === good.message && row.mail === 'sent' && row.way === 'prev', 'the row holds the message, its way and mail = sent');
  ok(row && /^[0-9a-f]{32}$/.test(row.ip_hash) && !JSON.stringify(row).includes('1.2.3.4'), 'the address is kept only as a hash');
  const m = sent[0] || {};
  ok(m.to === 'hamissemedyasser@numedialab.dev' && m.replyTo?.email === good.email && m.from?.email === 'site@notif.numedialab.dev', 'email: to the studio, from notif., reply-to the visitor');
  ok(String(m.subject).startsWith(`[${r.json.ref}] Aperçu · Amina B.`) && m.text.includes(good.message) && m.html.includes('Sétif'), 'email: subject carries the reçu, body the message');
}
{ // no email binding, and a failing one
  const env = { DB: d1() };
  const r = await call({ env, body: good });
  ok(r.status === 200 && r.json.mail === 'off' && env.DB.raw.prepare('SELECT mail FROM contact_messages').get().mail === 'off', 'no EMAIL binding: still stored, mail = off');
  const env2 = { DB: d1(), EMAIL: { send: async () => { const e = new Error('nope'); e.code = 'E_RECIPIENT_NOT_ALLOWED'; throw e; } } };
  const r2 = await call({ env: env2, body: good });
  const row = env2.DB.raw.prepare('SELECT mail, mail_error FROM contact_messages').get();
  ok(r2.status === 200 && r2.json.mail === 'failed' && row.mail_error === 'E_RECIPIENT_NOT_ALLOWED', 'a failed send never fails the visitor: stored, mail = failed with the code');
}
{ // refusals
  const env = { DB: d1() };
  let r = await call({ env, body: { ...good, email: 'pas-un-email', message: ' ' } });
  ok(r.status === 400 && r.json.fields.join() === 'email,message', 'bad fields: 400 naming them');
  r = await call({ env, body: good, origin: 'https://evil.example' });
  ok(r.status === 403, 'another site: 403');
  r = await call({ env, body: good, origin: 'https://0a1b2c3d-numidea-tech.brvetr4veler.workers.dev' });
  ok(r.status === 403, 'a preview host without ORIGIN_HOSTS: 403');
  process.env.ORIGIN_HOSTS = 'numidea-tech.brvetr4veler.workers.dev';
  r = await call({ env, body: good, origin: 'https://0a1b2c3d-numidea-tech.brvetr4veler.workers.dev' });
  ok(r.status === 200, 'a preview version of the Worker: allowed');
  r = await call({ env: {}, body: good });
  ok(r.status === 503 && r.json.error === 'offline', 'no database bound: 503 (the page falls back to the mail app)');
  r = await call({ env: { DB: d1() }, method: 'GET' });
  ok(r.json?.ready === true && r.json?.mail === false, 'GET says what is bound, nothing else');
}
{ // honeypot + brake
  const env = { DB: d1() };
  const r = await call({ env, body: { ...good, website: 'http://spam' } });
  ok(r.status === 200 && r.json.ref && env.DB.raw.prepare('SELECT COUNT(*) n FROM contact_messages').get().n === 0, 'honeypot filled: a receipt, nothing stored');
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await call({ env, body: good, ip: '9.9.9.9' })).status);
  ok(codes.slice(0, 8).every((c) => c === 200) && codes[8] === 429, `brake: 8 in 10 minutes, the 9th is 429 (${codes.join(' ')})`);
  ok((await call({ env, body: good, ip: '8.8.8.8' })).status === 200, 'another visitor is not braked');
}
{ // scripts off: the form's own urlencoded post, from /ar/
  const env = { DB: d1() };
  const body = new URLSearchParams({ name: 'سليم', email: 'salim@example.dz', message: 'موقع لمطعمي', website: '' }).toString();
  const r = await call({ env, body, type: 'application/x-www-form-urlencoded', referer: 'https://www.numedialab.dev/ar/' });
  const row = env.DB.raw.prepare('SELECT * FROM contact_messages').get();
  ok(r.status === 200 && r.headers['content-type'].startsWith('text/html') && /dir="rtl"/.test(r.text) && r.text.includes(row.ref), 'scripts off: an HTML receipt in the page\'s language, with the reçu');
  ok(row.lang === 'ar' && row.page === '/ar/', 'scripts off: lang and page read from the referrer');
}
{ // the receipt when the studio was not mailed, and no CONTACT_SALT secret
  const env = { DB: d1() };
  const body = new URLSearchParams({ name: 'Nadia', email: 'nadia@example.dz', message: 'Bonjour', website: '' }).toString();
  const r = await call({ env, body, type: 'application/x-www-form-urlencoded', referer: 'https://www.numedialab.dev/' });
  ok(r.status === 200 && r.text.includes('WhatsApp'), 'not mailed (no EMAIL): the receipt asks for the WhatsApp follow-up');
  delete process.env.CONTACT_SALT;
  const env2 = { DB: d1() };
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await call({ env: env2, body: good, ip: '7.7.7.7' })).status);
  const hashes = env2.DB.raw.prepare('SELECT ip_hash FROM contact_messages').all();
  ok(hashes.length === 8 && hashes.every((h) => h.ip_hash === null), 'no CONTACT_SALT: no address hash is stored (a salt in the code would be public)');
  ok(codes[8] === 429, `no CONTACT_SALT: the brake still holds, in memory (${codes.join(' ')})`);
}
console.log(failed ? `\n✗ ${failed} failed` : '\n✓ api/contact.js holds');
process.exit(failed ? 1 : 0);
