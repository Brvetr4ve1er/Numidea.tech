/**
 * The passeport (2026-12-21): a player's progress on the server, behind a code they hold. No account, no password,
 * no e-mail: the code is the key. Shared by api/passeport.js (save, load, new), api/order.js (Encre spent at the
 * Comptoir) and, later, any handler that wants to read a player (the chat, La Carte): use readPasseport(), not SQL.
 *
 * The code: 10 characters of Crockford's base32 (no I, L, O, U), shown as two groups, « K7Q2M-9XD4R ». 50 bits,
 * and both routes that take a code are braked per address, so walking codes is out of reach. Read leniently: case,
 * spaces and dashes do not matter, O reads as 0, I and L as 1. Only its SHA-256 is stored (migrations/0002).
 *
 * The snapshot: the progress keys of localStorage (SYNC_KEY), as their raw strings. Preferences stay per device.
 * The database: the D1 binding DB (wrangler.jsonc), reached as req.env.DB (scripts/cloudflare/adapter.mjs).
 * The game data (ranks, points, books) is assets/nav/game.json, read through the static assets binding.
 */
import { createHash, randomBytes } from 'node:crypto';
import { encreOf, reader } from './_encre.js';

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_LEN = 10;

export function newCode(bytes = randomBytes(CODE_LEN)) {
  let s = '';
  for (let i = 0; i < CODE_LEN; i++) s += ABC[bytes[i] & 31];
  return s.slice(0, 5) + '-' + s.slice(5);
}

/* the code as typed → its canonical 10 characters, or null */
export function normCode(c) {
  if (typeof c !== 'string' || c.length > 40) return null;
  const s = c.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  return s.length === CODE_LEN && [...s].every((ch) => ABC.includes(ch)) ? s : null;
}

export const idOf = (code) => createHash('sha256').update('numidea-passeport:' + code).digest('hex');

/* which localStorage keys travel: progress, never preferences (language, theme, sound, contrast, chat history) */
export const SYNC_KEY = /^numidea-(save|seals|arcade|marks|pages|card|bank|bank-card|npc-seen|npc-met|carte-stamps|carte-quest|counted|lanterne-[a-z0-9-]{1,60}|lessons(-[a-z0-9]{1,40})?|ep-[a-z0-9-]{1,60})$/;
export const MAX_KEYS = 120, MAX_VALUE = 16 * 1024, MAX_TOTAL = 48 * 1024;

/* the snapshot as sent, filtered to progress keys; null when it is not an object of strings or too big */
export function cleanKeys(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {}; let n = 0, total = 0;
  for (const [k, v] of Object.entries(o)) {
    if (!SYNC_KEY.test(k) || typeof v !== 'string') continue;
    if (v.length > MAX_VALUE) return null;
    n++; total += k.length + v.length;
    if (n > MAX_KEYS || total > MAX_TOTAL) return null;
    out[k] = v;
  }
  return out;
}

/* The merge of two snapshots, key by key (2026-12-22). A key only one side holds is kept. A key both hold with
   different values keeps the device's value, unless the server's value earns strictly more Encre (another phone played
   that book further): so a key that pays nothing (marks, stamps, episode flags) follows the device that just played,
   and a newer key on the device is never overwritten by an older one from the server just because the server's whole
   snapshot earns more. Last resort: if the server's whole snapshot still earns more than the key-by-key result (keys
   that only pay together), that one is kept, so the merge is never lower in Encre than either side. */
export function merge(D, server, device) {
  const keys = { ...server, ...device };
  let best = encreOf(D, reader(keys));
  for (const k of Object.keys(device)) {
    if (typeof server[k] !== 'string' || server[k] === device[k]) continue;
    const t = { ...keys, [k]: server[k] }, e = encreOf(D, reader(t));
    if (e.encre > best.encre) { keys[k] = server[k]; best = e; }
  }
  const whole = { ...device, ...server }, ew = encreOf(D, reader(whole));
  return ew.encre > best.encre ? { keys: whole, ...ew } : { keys, ...best };
}

/* the game data: assets/nav/game.json from the static assets (cached for the life of the isolate) */
let GAME = null;
export async function gameData(env, origin) {
  if (GAME) return GAME;
  if (env && env.GAME_DATA) return (GAME = env.GAME_DATA);           // tests hand it in
  if (!env || !env.ASSETS) throw new Error('assets');
  const r = await env.ASSETS.fetch(new Request(new URL('/assets/nav/game.json', origin || 'https://www.numedialab.dev')));
  if (!r.ok) throw new Error('assets');
  GAME = await r.json();
  return GAME;
}
export const _resetGame = () => { GAME = null; };

const now = () => new Date().toISOString();
const view = (row) => ({ encre: row.encre, rank: row.rank, spent: row.spent, wallet: Math.max(0, row.encre - row.spent), updated: row.updated_at });

/* For any reader: a player's passeport by code, or null. { id, keys (parsed snapshot), encre, rank, spent, wallet } */
export async function readPasseport(db, code) {
  const c = normCode(code);
  if (!db || !c) return null;
  const row = await db.prepare('SELECT * FROM passeport WHERE id = ?').bind(idOf(c)).first();
  if (!row) return null;
  let keys = {}; try { keys = JSON.parse(row.keys); } catch { /* a broken row reads empty */ }
  return { id: row.id, keys, ...view(row) };
}

export async function createPasseport(db, D, keys) {
  const code = newCode(), id = idOf(normCode(code)), e = encreOf(D, reader(keys)), t = now();
  await db.prepare('INSERT INTO passeport (id, keys, encre, rank, spent, v, created_at, updated_at) VALUES (?, ?, ?, ?, 0, 1, ?, ?)')
    .bind(id, JSON.stringify(keys), e.encre, e.rank, t, t).run();
  return { code, encre: e.encre, rank: e.rank, spent: 0, wallet: e.encre, updated: t };
}

/* Save a device's snapshot into a passeport: merged with what the server holds, never lower in Encre.
   Answers the merged snapshot so the device can take what it lacks. null when the code opens nothing. */
export async function savePasseport(db, D, code, device) {
  const p = await readPasseport(db, code);
  if (!p) return null;
  const m = merge(D, p.keys, device);
  const encre = Math.max(m.encre, p.encre), rank = Math.max(m.rank, p.rank), t = now();
  const same = JSON.stringify(m.keys) === JSON.stringify(p.keys) && encre === p.encre;
  if (!same) {
    // a second device saving at the same moment: the WHERE keeps the higher Encre, the loser reads it on its next save
    await db.prepare('UPDATE passeport SET keys = ?, encre = ?, rank = ?, updated_at = ? WHERE id = ? AND encre <= ?')
      .bind(JSON.stringify(m.keys), encre, rank, t, p.id, encre).run();
  }
  return { keys: m.keys, encre, rank, spent: p.spent, wallet: Math.max(0, encre - p.spent), updated: same ? p.updated : t };
}

/* a brake per visitor address, as api/pay.js has (per isolate: a brake on a script, not a wall) */
export function brake(max, windowMs) {
  const hits = new Map();
  return (ip, t = Date.now()) => {
    const key = typeof ip === 'string' && ip ? ip.slice(0, 64) : 'unknown';
    const recent = (hits.get(key) || []).filter((x) => t - x < windowMs);
    if (recent.length >= max) { hits.set(key, recent); return true; }
    recent.push(t); hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((x) => t - x < windowMs)) hits.delete(k);
    return false;
  };
}

/* Codes that opened nothing, per address, shared by every route that reads a passeport by code (api/passeport.js
   save/load, api/order.js quote/place): past 30 in ten minutes, the route answers 429 before it reads D1 again, so no
   route is an unbraked way to walk codes. missOver(ip) checks; missAdd(ip) counts one miss. */
const MISS_MAX = 30, MISS_MS = 10 * 60 * 1000, missHits = new Map();
const missKey = (ip) => (typeof ip === 'string' && ip ? ip.slice(0, 64) : 'unknown');
export function missOver(ip, t = Date.now()) {
  const k = missKey(ip), recent = (missHits.get(k) || []).filter((x) => t - x < MISS_MS);
  if (recent.length) missHits.set(k, recent); else missHits.delete(k);
  return recent.length >= MISS_MAX;
}
export function missAdd(ip, t = Date.now()) {
  const k = missKey(ip), recent = (missHits.get(k) || []).filter((x) => t - x < MISS_MS);
  recent.push(t); missHits.set(k, recent);
  if (missHits.size > 5000) for (const [key, v] of missHits) if (!v.some((x) => t - x < MISS_MS)) missHits.delete(key);
}

/* Is this table there? A bound database whose migrations are not applied yet (0002-0004) must read as not ready, so
   the pages keep their offline paths instead of showing a panel that answers 500. Only a yes is remembered for the
   life of the isolate (a migration applied later is picked up on the next GET). */
const TABLES = new WeakMap();   // per database binding: table names known to be there
export async function tableReady(db, table) {
  if (!db || !/^[a-z_]+$/.test(table)) return false;
  const known = TABLES.get(db) || new Set();
  if (known.has(table)) return true;
  try { await db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).first(); } catch { return false; }
  known.add(table); TABLES.set(db, known);
  return true;
}
