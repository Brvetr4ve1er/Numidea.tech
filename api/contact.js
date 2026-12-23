/**
 * POST /api/contact: the home's contact form (FR, EN, AR), plan step 2 of 2026-12-21 (« do them all »).
 *
 * Until now the form was a mailto: handoff, and a visitor with no mail app got nothing. Now:
 *   1. the message is stored in D1 (database "numidea", binding DB, table contact_messages: migrations/0001_contact.sql);
 *   2. the studio gets an email (send_email binding EMAIL, Cloudflare Email Service) with Reply-To the visitor,
 *      so answering is one click in the studio's Google Workspace inbox;
 *   3. the visitor gets a « reçu »: a reference like NL-261221-K7Q4, shown on the page and carried into the WhatsApp
 *      follow-up, so a message is never lost between two channels.
 * The store is the promise; the email is a convenience. A message is stored first and only then mailed, and a failed
 * or missing email never fails the request (mail = 'off' or 'failed' on the row, the dashboard shows it).
 *
 * Bindings come through req.env (scripts/cloudflare/adapter.mjs; undefined on Vercel). Without DB this answers 503 and
 * the page falls back to the old mailto: handoff (assets/app.js), so nothing is lost before the database is bound.
 *
 * Body: JSON {name, email, message, lang, way, source, page, website} from app.js, or the same fields
 * form-urlencoded when scripts are off (the form's own action): that one gets a small HTML receipt page back.
 * `website` is a honeypot (hidden field): filled in means a bot, which gets a receipt and nothing is stored.
 *
 * Brake: 8 messages in 10 minutes and 40 a day per address (Algerian mobile carriers put many phones behind one), counted in D1 on a salted hash of the address (the address
 * itself is never written); without the CONTACT_SALT secret, no hash is stored and the
 * brake counts in memory. Origin: api/pay.js allowedOrigin (numedialab.dev, ORIGIN_HOSTS and the Worker's preview hosts,
 * localhost).
 *
 * Optional variables: CONTACT_TO (default the studio address), CONTACT_FROM (default site@notif.numedialab.dev, a domain
 * onboarded to Email Sending), CONTACT_SALT (a Worker secret for the address hash; unset = no hash stored).
 * When the studio email is not sent (mail = off or failed), the visitor's receipt asks for the WhatsApp follow-up.
 */

import { allowedOrigin } from './pay.js';
import { brake } from './_passeport.js';

const STUDIO = 'hamissemedyasser@numedialab.dev';
const LANGS = ['fr', 'en', 'ar'];
const LIMIT = { name: 120, email: 200, message: 5000, way: 40, source: 300, page: 200 };
const BRAKE = [[10 * 60, 8], [24 * 60 * 60, 40]];  // [seconds, messages] per address (mobile carriers share one: CGNAT)
const REF_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';  // no 0/O, 1/I/L: read aloud on WhatsApp
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// one line of text: no control characters, collapsed to the field's length
const line = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
// the message keeps its line breaks
const text = (v, n) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, n);

export function readBody(body) {
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string' && body) {
    const t = body.trim();
    if (t.startsWith('{')) { try { return JSON.parse(t); } catch { return null; } }
    return Object.fromEntries(new URLSearchParams(t));
  }
  return null;
}

export function clean(b) {
  const out = {
    name: line(b.name, LIMIT.name),
    email: line(b.email, LIMIT.email),
    message: text(b.message, LIMIT.message),
    lang: LANGS.includes(b.lang) ? b.lang : 'fr',
    way: line(b.way, LIMIT.way).replace(/[^a-z0-9-]/gi, ''),
    source: line(b.source, LIMIT.source),
    page: line(b.page, LIMIT.page),
  };
  const errors = [];
  if (!out.name) errors.push('name');
  if (!out.email || !EMAIL_RE.test(out.email)) errors.push('email');
  if (!out.message) errors.push('message');
  return { out, errors };
}

export function makeRef(now = new Date()) {
  const d = now.toISOString().slice(2, 10).replace(/-/g, '');
  const r = new Uint8Array(4);
  crypto.getRandomValues(r);
  return `NL-${d}-${[...r].map((x) => REF_CHARS[x % REF_CHARS.length]).join('')}`;
}

// the address hash needs a secret salt (CONTACT_SALT, a Worker secret): a salt written in this file would let anyone
// with the table walk the hashes back to addresses. Without the secret nothing is hashed: ip_hash stays empty and the
// brake below counts in memory instead (per isolate, the address never written anywhere).
const memoryBrake = BRAKE.map(([secs, max]) => [secs, brake(max, secs * 1000)]);
async function hashIp(ip) {
  const salt = process.env.CONTACT_SALT;
  if (!salt) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + ip));
  return [...new Uint8Array(buf)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const WAYS = { prev: 'Aperçu', tier: 'Aperçu (formule)', est: 'Estimation', carried: 'Estimation (guide des prix)', 'brief-brandc': 'Fiche de marque', 'brief-web3c': 'Fiche web3' };

export function studioMail(m, ref) {
  const kind = WAYS[m.way] || 'Contact';
  const subject = `[${ref}] ${kind} · ${m.name}`;
  const facts = [['Reçu', ref], ['Nom', m.name], ['Email', m.email], ['Langue', m.lang], ['Entrée', kind], ['Source', m.source], ['Page', m.page]].filter(([, v]) => v);
  const textBody = facts.map(([k, v]) => `${k} : ${v}`).join('\n') + '\n\n' + m.message
    + '\n\n--\nRépondre à cet email écrit directement au visiteur. Le message est aussi gardé dans D1 (numidea, contact_messages).';
  const html = '<table style="font:14px/1.5 system-ui,sans-serif;border-collapse:collapse">'
    + facts.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#666">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')
    + `</table><p style="font:15px/1.6 system-ui,sans-serif;white-space:pre-wrap;border-left:3px solid #c9a227;padding-left:12px">${esc(m.message)}</p>`
    + '<p style="font:12px system-ui,sans-serif;color:#888">Répondre à cet email écrit directement au visiteur.</p>';
  return { subject, text: textBody, html };
}

const RECEIPT = {
  fr: { title: 'Message reçu', body: 'Votre message est bien arrivé au studio. On vous répond le jour ouvré suivant, du dimanche au jeudi.', ref: 'Votre reçu', back: 'Revenir au site', quiet: 'Le studio n’a pas encore été prévenu : envoyez ce reçu sur WhatsApp (+213 672 41 25 78) pour qu’il le voie tout de suite.', err: 'Le message n’est pas parti. Écrivez-nous sur WhatsApp : +213 672 41 25 78.' },
  en: { title: 'Message received', body: 'Your message reached the studio. We reply the next working day, Sunday to Thursday.', ref: 'Your receipt', back: 'Back to the site', quiet: 'The studio has not been notified yet: send this receipt on WhatsApp (+213 672 41 25 78) so it sees it right away.', err: 'The message did not go through. Write to us on WhatsApp: +213 672 41 25 78.' },
  ar: { title: 'وصلت رسالتك', body: 'وصلت رسالتك إلى الاستوديو. نردّ عليك في يوم العمل التالي، من الأحد إلى الخميس.', ref: 'رقم الوصل', back: 'العودة إلى الموقع', quiet: 'لم يصل إشعار إلى الاستوديو بعد: أرسل رقم الوصل على واتساب (‎+213 672 41 25 78) ليراه فورًا.', err: 'لم تُرسل الرسالة. راسلنا على واتساب: ‎+213 672 41 25 78.' },
};

function receiptPage(lang, ref, mailed = true) {
  const t = RECEIPT[lang] || RECEIPT.fr, home = lang === 'fr' ? '/' : `/${lang}/`;
  return `<!DOCTYPE html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(ref ? t.title : 'Numedia Labs')}</title>`
    + '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0b09;color:#f3ead8;font:17px/1.6 system-ui,sans-serif}main{max-width:32rem;padding:2rem}b{display:block;font:700 1.6rem/1.2 ui-monospace,monospace;color:#e9c46a;margin:.3rem 0 1rem;direction:ltr}a{color:#e9c46a}</style></head><body><main>'
    + (ref ? `<h1>${esc(t.title)}</h1><p>${esc(t.body)}</p><p>${esc(t.ref)}</p><b>${esc(ref)}</b>` + (mailed ? '' : `<p>${esc(t.quiet)}</p>`) : `<p>${esc(t.err)}</p>`)
    + `<p><a href="${home}#contact">${esc(t.back)}</a></p></main></body></html>`;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const env = req.env || {};
  const db = env.DB;
  if (req.method === 'GET') return res.status(200).json({ ready: !!db, mail: !!env.EMAIL });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'method' }); }
  if (!allowedOrigin(req.headers.origin)) return res.status(403).json({ error: 'origin' });

  const asPage = !/application\/json/i.test(String(req.headers['content-type'] || ''));
  const raw = readBody(req.body);
  if (!raw) return res.status(400).json({ error: 'body' });
  // scripts off: the plain form sends no lang or page; the page it came from says both
  if (!raw.lang || !raw.page) {
    let path = '';
    try { path = new URL(String(req.headers.referer || '')).pathname; } catch { /* no referrer */ }
    if (!raw.lang) raw.lang = (/^\/(en|ar)\//.exec(path) || [])[1] || 'fr';
    if (!raw.page) raw.page = path;
  }
  const { out: m, errors } = clean(raw);
  const page = (status, ref, mailed) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.status(status); res.write(receiptPage(m.lang, ref, mailed)); return res.end(); };

  // a bot that filled the hidden field: a receipt, and nothing stored or mailed
  if (line(raw.website, 200)) { const ref = makeRef(); return asPage ? page(200, ref) : res.status(200).json({ ok: true, ref, mail: 'sent' }); }
  if (errors.length) return asPage ? page(400, null) : res.status(400).json({ error: 'fields', fields: errors });
  if (!db) return asPage ? page(503, null) : res.status(503).json({ error: 'offline' });

  const ip = String(req.headers['x-real-ip'] || 'unknown'), ipHash = await hashIp(ip);
  if (!ipHash) {
    for (const [secs, over] of memoryBrake) if (over(ip)) { res.setHeader('Retry-After', String(secs)); return asPage ? page(429, null) : res.status(429).json({ error: 'busy' }); }
  }
  try {
    for (const [secs, max] of ipHash ? BRAKE : []) {
      const since = new Date(Date.now() - secs * 1000).toISOString();
      const row = await db.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE ip_hash = ? AND created_at > ?').bind(ipHash, since).first();
      if (row && row.n >= max) { res.setHeader('Retry-After', String(secs)); return asPage ? page(429, null) : res.status(429).json({ error: 'busy' }); }
    }
    let ref = '';
    for (let k = 0; k < 4 && !ref; k++) {
      const r = makeRef();
      try {
        await db.prepare('INSERT INTO contact_messages (ref, name, email, message, lang, way, source, page, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(r, m.name, m.email, m.message, m.lang, m.way || null, m.source || null, m.page || null, ipHash).run();
        ref = r;
      } catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; }
    }
    if (!ref) throw new Error('ref');

    let mail = 'off', mailError = null;
    if (env.EMAIL && typeof env.EMAIL.send === 'function') {
      const mailBody = studioMail(m, ref);
      try {
        await env.EMAIL.send({
          from: { email: process.env.CONTACT_FROM || 'site@notif.numedialab.dev', name: 'Numedia Labs · site' },
          to: process.env.CONTACT_TO || STUDIO,
          replyTo: { email: m.email, name: m.name },
          ...mailBody,
        });
        mail = 'sent';
      } catch (e) { mail = 'failed'; mailError = String((e && (e.code || e.message)) || 'error').slice(0, 200); }
    }
    await db.prepare('UPDATE contact_messages SET mail = ?, mail_error = ? WHERE ref = ?').bind(mail, mailError, ref).run();
    // not mailed: a line the dashboard's log search finds (« contact-unmailed »), so a stored message is not left unread
    if (mail !== 'sent') console.log('contact-unmailed ' + JSON.stringify({ ref, mail, mailError }));
    console.log('contact ' + JSON.stringify({ ref, lang: m.lang, way: m.way, mail, mailError }));
    return asPage ? page(200, ref, mail === 'sent') : res.status(200).json({ ok: true, ref, mail });
  } catch (e) {
    console.log('contact-error ' + String((e && e.message) || e).slice(0, 200));
    return asPage ? page(500, null) : res.status(500).json({ error: 'store' });
  }
}
