/**
 * /api/passeport (2026-12-21): the player's save on the server. api/_passeport.js says what a passeport is.
 *
 * GET                                 { ready }: is the database bound, with its passeport table (migrations/0002)?
 *                                     The page shows the passeport only when it is.
 * POST { op: "new",  keys }           → { code, encre, rank, spent, wallet }   a new passeport from this device's progress
 * POST { op: "save", code, keys }     → { keys, encre, rank, spent, wallet }   merged; the device takes what it lacks
 * POST { op: "load", code }           → the same, without sending anything     (typing a code on a new phone)
 * A code that opens nothing answers 404 { error: "code" }; a missing database 503 { error: "offline" }.
 *
 * Brakes per address: 6 "new" per hour (each one is a row), 30 wrong codes per 10 minutes, counted together with
 * api/order.js (missOver/missAdd in api/_passeport.js).
 * POST only from the site's own origins (api/pay.js allowedOrigin). The code never goes in a URL, so never in a log.
 */
import { allowedOrigin, visitor } from './pay.js';
import { cleanKeys, normCode, gameData, createPasseport, savePasseport, readPasseport, brake, missOver, missAdd, tableReady } from './_passeport.js';

const tooManyNew = brake(6, 60 * 60 * 1000);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const db = req.env && req.env.DB;
  if (req.method === 'GET') return res.status(200).json({ ready: Boolean(db) && await tableReady(db, 'passeport') });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method' }); }
  if (!allowedOrigin(req.headers.origin)) return res.status(403).json({ error: 'origin' });
  if (!db) return res.status(503).json({ error: 'offline' });
  const body = typeof req.body === 'object' && req.body ? req.body : null;
  if (!body) return res.status(400).json({ error: 'json' });
  const ip = visitor(req);
  let D;
  try { D = await gameData(req.env, new URL(req.headers.origin).origin); } catch { return res.status(503).json({ error: 'offline' }); }

  if (body.op === 'new') {
    const keys = cleanKeys(body.keys || {});
    if (!keys) return res.status(413).json({ error: 'size' });
    if (tooManyNew(ip)) { res.setHeader('Retry-After', '3600'); return res.status(429).json({ error: 'busy' }); }
    const p = await createPasseport(db, D, keys);
    console.log(JSON.stringify({ passeport: 'new', encre: p.encre }));
    return res.status(200).json(p);
  }

  if (body.op === 'save' || body.op === 'load') {
    const code = normCode(body.code);
    if (!code) return res.status(400).json({ error: 'code' });
    const keys = body.op === 'save' ? cleanKeys(body.keys || {}) : {};
    if (!keys) return res.status(413).json({ error: 'size' });
    if (missOver(ip)) { res.setHeader('Retry-After', '600'); return res.status(429).json({ error: 'busy' }); }
    const p = body.op === 'save' ? await savePasseport(db, D, code, keys) : await readPasseport(db, code);
    if (!p) { missAdd(ip); return res.status(404).json({ error: 'code' }); }
    const { id, ...out } = p;   // the row id never leaves the server
    return res.status(200).json(out);
  }

  return res.status(400).json({ error: 'op' });
}
