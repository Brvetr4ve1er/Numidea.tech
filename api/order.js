/**
 * /api/order (2026-12-21): the Comptoir's numbered order, saved before WhatsApp opens. Step 5 of the owner's plan:
 * online payment cannot land from Algeria, so a bag becomes an order the studio sees, the buyer can come back to,
 * and that Encre can make cheaper. Payment still happens by hand (CCP, BaridiMob, transfer) on the WhatsApp thread.
 *
 * POST { op: "quote", bag, cur, part, code, passeport? }
 *   → the server's price of the bag ({ lines, combos, code, encre, totalDA, dueDA, amount, wallet }). With a passeport,
 *     as much Encre as api/_shop.js ENCRE allows comes off. Nothing is written.
 * POST { op: "place", ref, k, route, lang, bag, cur, part, code, passeport?, useEncre }
 *   → { ref, k, …the price }. ref is the page's number (N-YYYYMMDD-XXXX), k its random key (12 characters); a ref
 *     already taken answers 409 and the page makes a new one. With useEncre, the Encre is taken from the passeport in
 *     the same transaction as the order is written (migrations/0002 CHECK spent <= encre): both or neither.
 * GET ?ref=…&k=…  → the order as saved, for the buyer's link /comptoir/?order=<ref>&k=<k>. No key, no order.
 *
 * Nothing personal is stored (no name, phone, e-mail). POST only from the site's own origins; 20 places per address
 * per 10 minutes; wrong passeport codes share api/passeport.js's brake (30 per address per 10 minutes, then 429).
 * Without the database, or before migrations/0002-0003 are applied on it (tableReady() in api/_passeport.js probes the
 * table): GET answers { ready: false } and the page keeps its WhatsApp-only order.
 */
import { allowedOrigin, visitor } from './pay.js';
import { price } from './_shop.js';
import { readPasseport, brake, missOver, missAdd, tableReady } from './_passeport.js';

export const REF = /^N-\d{8}-[A-Z0-9]{4}$/;
export const KEY = /^[A-Za-z0-9]{12}$/;
const ROUTES = ['ccp', 'baridimob', 'virement', 'paypal', 'whatsapp'];
const tooMany = brake(20, 10 * 60 * 1000);

/* a passeport code is read only under the shared brake on wrong codes (api/_passeport.js): quote and place are not a
   way around api/passeport.js's brake */
async function priced(db, body, ip) {
  if (body.passeport && missOver(ip)) return { error: 'busy' };
  const p = body.passeport ? await readPasseport(db, body.passeport) : null;
  if (body.passeport && !p) { missAdd(ip); return { error: 'code' }; }
  const wallet = p && body.useEncre !== false ? p.wallet : 0;
  const q = price(body.bag, body.cur, body.part || 'full', body.code || null, wallet);
  if (!q) return { error: 'bag' };
  return { q, p, wallet: p ? p.wallet : null };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const db = req.env && req.env.DB;

  if (req.method === 'GET') {
    if (!db || !(await tableReady(db, 'orders'))) return res.status(200).json({ ready: false });
    const u = new URL(req.url || '/', 'https://x'), ref = u.searchParams.get('ref'), k = u.searchParams.get('k');
    if (!ref && !k) return res.status(200).json({ ready: true });
    if (!REF.test(ref || '') || !KEY.test(k || '')) return res.status(400).json({ error: 'ref' });
    const row = await db.prepare('SELECT * FROM orders WHERE ref = ? AND k = ?').bind(ref, k).first();
    if (!row) return res.status(404).json({ error: 'ref' });
    return res.status(200).json({
      ref: row.ref, created: row.created_at, status: row.status, lang: row.lang, cur: row.cur, part: row.part, route: row.route,
      lines: JSON.parse(row.lines), combos: JSON.parse(row.combos), code: row.code ? { id: row.code, da: row.code_da } : null,
      encre: row.encre_used ? { used: row.encre_used, da: row.encre_da } : null, totalDA: row.total_da, dueDA: row.due_da, amount: row.amount,
    });
  }
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method' }); }
  if (!allowedOrigin(req.headers.origin)) return res.status(403).json({ error: 'origin' });
  if (!db) return res.status(503).json({ error: 'offline' });
  const body = typeof req.body === 'object' && req.body ? req.body : null;
  if (!body || JSON.stringify(body).length > 4000) return res.status(400).json({ error: 'json' });

  const fail = (r) => {
    if (r.error === 'busy') { res.setHeader('Retry-After', '600'); return res.status(429).json({ error: 'busy' }); }
    return res.status(r.error === 'code' ? 404 : 400).json({ error: r.error });
  };

  if (body.op === 'quote') {
    const r = await priced(db, body, visitor(req));
    if (r.error) return fail(r);
    return res.status(200).json({ ...r.q, wallet: r.wallet });
  }

  if (body.op === 'place') {
    if (!REF.test(body.ref || '') || !KEY.test(body.k || '')) return res.status(400).json({ error: 'ref' });
    if (tooMany(visitor(req))) { res.setHeader('Retry-After', '600'); return res.status(429).json({ error: 'busy' }); }
    const r = await priced(db, body, visitor(req));
    if (r.error) return fail(r);
    const { q, p } = r, t = new Date().toISOString();
    const lang = ['fr', 'en', 'ar'].includes(body.lang) ? body.lang : 'fr';
    const route = ROUTES.includes(body.route) ? body.route : null;
    const used = q.encre ? q.encre.used : 0;
    const insert = db.prepare(`INSERT INTO orders (ref, k, created_at, lang, cur, part, route, lines, combos, code, code_da, encre_used, encre_da,
      total_da, due_da, amount, passeport_id, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`)
      .bind(body.ref, body.k, t, lang, q.cur, q.part, route, JSON.stringify(q.lines), JSON.stringify(q.combos), q.code ? q.code.id : null,
        q.code ? q.code.da : 0, used, q.encre ? q.encre.da : 0, q.totalDA, q.dueDA, q.amount, p ? p.id : null, t);
    try {
      if (used) {
        // both or neither: the CHECK (spent <= encre) on passeport refuses a wallet spent twice, and the batch rolls back
        await db.batch([db.prepare('UPDATE passeport SET spent = spent + ?, updated_at = ? WHERE id = ?').bind(used, t, p.id), insert]);
      } else await insert.run();
    } catch (e) {
      const m = String(e && e.message || '');
      if (/UNIQUE|PRIMARY KEY/i.test(m)) return res.status(409).json({ error: 'ref' });
      if (/CHECK/i.test(m)) return res.status(409).json({ error: 'encre' });
      throw e;
    }
    console.log(JSON.stringify({ order: 'placed', ref: body.ref, due: q.dueDA, encre: used, route }));
    return res.status(200).json({ ref: body.ref, k: body.k, ...q, wallet: p ? p.wallet - used : null });
  }

  return res.status(400).json({ error: 'op' });
}
