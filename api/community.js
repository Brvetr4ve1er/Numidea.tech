/**
 * /api/community (2026-12-21, plan step 14 « La Carte that lives »): the whole community's week, for the counter on La Carte.
 *
 * GET                               → { ready, week, scams, lessons }   this week's sums (cached a minute at the edge)
 * POST { scams: n, lessons: n }     → 204                                 a device adds what it finished since its last report
 *
 * A device reports from assets/passeport.js, which keeps what it already counted ('numidea-counted', a progress key, so
 * a passeport restored on a new phone does not count the same lessons twice). It is a social counter, not an account:
 * a script could still add to it, so each report is small (at most 12 of each), braked per address (20 an hour), and the
 * page only ever shows a sum. No address, code or player is stored (migrations/0004_community.sql).
 * POST only from the site's own origins (api/pay.js allowedOrigin). No database bound: GET says ready:false and the
 * counter stays hidden; POST answers 503.
 */
import { allowedOrigin, visitor } from './pay.js';
import { brake } from './_passeport.js';

export const MAX_REPORT = 12;
const tooMany = brake(20, 60 * 60 * 1000);

/* the Monday (UTC) of the week of t, as « YYYY-MM-DD » */
export function weekOf(t = Date.now()) {
  const d = new Date(t), day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}

const count = (v) => (Number.isInteger(v) && v >= 0 ? Math.min(v, MAX_REPORT) : 0);

export default async function handler(req, res) {
  const db = req.env && req.env.DB, week = weekOf();
  if (req.method === 'GET') {
    if (!db) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ ready: false }); }
    let rows = [];
    try { rows = (await db.prepare('SELECT what, n FROM community WHERE week = ?').bind(week).all()).results || []; } catch {
      res.setHeader('Cache-Control', 'no-store');   // a missing table or a D1 error is never cached at the edge
      return res.status(503).json({ ready: false });
    }
    res.setHeader('Cache-Control', 'public, max-age=60');
    const by = Object.fromEntries(rows.map((r) => [r.what, r.n]));
    return res.status(200).json({ ready: true, week, scams: by.scams || 0, lessons: by.lessons || 0 });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method' }); }
  if (!allowedOrigin(req.headers.origin)) return res.status(403).json({ error: 'origin' });
  if (!db) return res.status(503).json({ error: 'offline' });
  const body = typeof req.body === 'object' && req.body ? req.body : null;
  if (!body) return res.status(400).json({ error: 'json' });
  const add = { scams: count(body.scams), lessons: count(body.lessons) };
  if (!add.scams && !add.lessons) { res.statusCode = 204; return res.end(); }
  if (tooMany(visitor(req))) { res.setHeader('Retry-After', '3600'); return res.status(429).json({ error: 'busy' }); }
  const up = 'INSERT INTO community (week, what, n) VALUES (?, ?, ?) ON CONFLICT (week, what) DO UPDATE SET n = n + excluded.n';
  await db.batch(Object.entries(add).filter(([, n]) => n > 0).map(([what, n]) => db.prepare(up).bind(week, what, n)));
  res.statusCode = 204;
  return res.end();
}
