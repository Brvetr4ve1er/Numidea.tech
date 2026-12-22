/**
 * POST /api/ev — the five Monday numbers (plan step 15, 2026-12-21), written to Workers Analytics Engine.
 *
 * Cloudflare Web Analytics (automatic setup on the zone) counts visits, pages, referrers and Web Vitals, but it has no
 * custom events. These five come from the pages themselves (assets/carry.js numideaEvent):
 *   chat     a chat with Yasser started            what = the page kind (assets/cast/chat.js)
 *   quote    the contact form sent a quote         what = estimator | apercu | brief | message (assets/app.js)
 *   episode  an episode finished                   what = the episode id (hub/episode.js)
 *   card     a card earned (a test passed ≥ 2/3)   what = <book>-<mission> (hub/lesson.js)
 *   order    an order sent on WhatsApp             what = wa-<payment route> (comptoir/comptoir.js)
 *
 * One data point per event, in the dataset bound as EVENTS (wrangler.jsonc): index1 = the event, blob1 = the event,
 * blob2 = what, blob3 = the page path, blob4 = the page language, blob5 = the visitor's country (Cloudflare's guess from
 * the address, two letters), double1 = 1. Nothing that names a visitor: no address, no cookie, no user agent, no id.
 *
 * It refuses what is not one of the five, with a slug for `what`, from a page of this site (Origin, when the browser
 * sends one, must be the host asked; Sec-Fetch-Site, when sent, must be same-origin), in under 512 bytes. Every answer
 * is an empty 204, also when the binding is missing (a Pages deploy, a local run): the page never waits on it and a
 * refused event says nothing about why.
 */
export const EVENTS = ['chat', 'quote', 'episode', 'card', 'order'];
const SLUG = /^[a-z0-9-]{1,24}$/;
const LANG = /^(fr|en|ar)$/;
const MAX = 512;

const none = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

/** The data point an event body becomes, or null when it is refused. Exported for scripts/cloudflare/test.mjs. */
export function eventPoint(text, { country = '' } = {}) {
  if (typeof text !== 'string' || !text || text.length > MAX) return null;
  let o;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== 'object') return null;
  const e = String(o.e || ''), w = String(o.w || '');
  if (!EVENTS.includes(e) || !SLUG.test(w)) return null;
  const p = typeof o.p === 'string' && /^\/[A-Za-z0-9/_.-]{0,79}$/.test(o.p) ? o.p : '/';
  const l = LANG.test(String(o.l || '')) ? String(o.l) : '';
  const c = /^[A-Z]{2}$/.test(String(country)) ? String(country) : '';
  return { indexes: [e], blobs: [e, w, p, l, c], doubles: [1] };
}

export async function handleEvent(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST', 'cache-control': 'no-store' } });
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return none();
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return none();
  if (Number(request.headers.get('content-length') || 0) > MAX) return none();
  let text = '';
  try { text = await request.text(); } catch { return none(); }
  const point = eventPoint(text, { country: request.cf && request.cf.country });
  if (point && env && env.EVENTS && typeof env.EVENTS.writeDataPoint === 'function') {
    try { env.EVENTS.writeDataPoint(point); } catch { /* never fails the page */ }
  }
  return none();
}
