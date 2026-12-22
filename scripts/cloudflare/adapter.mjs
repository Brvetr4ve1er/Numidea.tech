/**
 * Runs a Vercel-style handler, (req, res) with res.status().json(), on a Request and returns a Response (2026-12-11).
 *
 * api/pay.js, pay-hook.js, yasser.js and csp-report.js stay as they are: they are written for Node's (req, res) and read
 * process.env, and this is the whole of what they use of either (read from the files, not assumed):
 *   req.method, req.headers (a plain object, lower-case keys), req.body
 *   res.setHeader, res.status(n).json(o), res.status(n).end(), res.statusCode = n, res.write(s), res.end()
 *   req.env (Cloudflare only, 2026-12-21): the Worker's own env, for the bindings process.env cannot carry (D1 as
 *     req.env.DB, the send_email binding as req.env.EMAIL). Undefined on Vercel, so a handler must check it.
 * Nothing else is implemented, so a handler that starts to use more fails loudly here, in scripts/cloudflare/test.mjs.
 *
 * What is decided here, and why:
 *   req.body is what Vercel hands over: application/json is parsed (left as the raw text when it does not parse, so a
 *     handler can answer 400 itself), any other type stays text, GET and HEAD have none, an empty body is undefined.
 *   The visitor's address is cf-connecting-ip, written over x-real-ip and x-forwarded-for. On Cloudflare the incoming
 *     x-forwarded-for can be written by the visitor (Vercel replaces it), and pay.js and yasser.js key their brake
 *     on those two headers, so a forged one would give every request a fresh counter.
 *   A body over 64 kB is refused before it is read (the handlers cap themselves at 2 kB to 22 kB).
 *   res.write streams: the Response leaves at the first write (yasser's chat sends NDJSON lines as the model writes
 *     them), the handler keeps running, and the platform is told to let it finish (ctx.waitUntil).
 *   A handler that throws answers 500 {"error":"upstream"} and logs the error class only.
 *   Secrets: the Pages project's variables are copied to process.env for the request when the runtime has not done it
 *     already (the nodejs_compat_populate_process_env flag does), so the handlers read process.env as on Vercel.
 */
export const MAX_BODY = 64 * 1024;

const NO_BODY = new Set([204, 205, 304]);
const enc = new TextEncoder();

function syncEnv(env) {
  if (!env || typeof process === 'undefined' || !process.env) return;
  for (const [k, v] of Object.entries(env)) {
    if (typeof v !== 'string') continue;
    try { if (process.env[k] !== v) process.env[k] = v; } catch { /* a read-only env: the flag has done it */ }
  }
}

async function readBody(request) {
  if (request.method === 'GET' || request.method === 'HEAD' || !request.body) return { text: '' };
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_BODY) return { tooBig: true };
  const reader = request.body.getReader(), dec = new TextDecoder();
  let text = '', bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BODY) { try { await reader.cancel(); } catch { /* gone */ } return { tooBig: true }; }
    text += dec.decode(value, { stream: true });
  }
  return { text: text + dec.decode() };
}

export function parseBody(text, contentType) {
  if (!text) return undefined;
  const type = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (type === 'application/json') { try { return JSON.parse(text); } catch { return text; } }
  return text;
}

export async function runNode(handler, request, env, ctx) {
  syncEnv(env);
  const headers = {};
  request.headers.forEach((v, k) => { headers[k] = v; });
  const ip = (request.headers.get('cf-connecting-ip') || '').trim() || 'unknown';
  headers['x-real-ip'] = ip;
  headers['x-forwarded-for'] = ip;

  const got = await readBody(request);
  if (got.tooBig) return new Response(null, { status: 413 });
  const u = new URL(request.url);
  /* url carries the query, as on Vercel (api/order.js GET ?ref=&k=). env is the Worker's own env, bindings included
     (the D1 database DB, the static assets ASSETS): process.env only takes strings. */
  const req = { method: request.method, headers, body: parseBody(got.text, headers['content-type']), url: u.pathname + u.search, env: env || {} };

  const out = new Headers();
  let status = 200, answered = false, writer = null, tail = Promise.resolve(), settle;
  const response = new Promise((r) => { settle = r; });
  const answer = (body) => {
    if (answered) return;
    answered = true;
    settle(new Response(NO_BODY.has(status) || body === '' || body == null ? null : body, { status, headers: out }));
  };
  const open = () => {
    if (answered) return;
    answered = true;
    const ts = new TransformStream();
    writer = ts.writable.getWriter();
    settle(new Response(ts.readable, { status, headers: out }));
  };
  const res = {
    get statusCode() { return status; },
    set statusCode(n) { status = n; },
    setHeader(k, v) { out.set(k, Array.isArray(v) ? v.join(', ') : String(v)); return res; },
    getHeader(k) { return out.get(k) ?? undefined; },
    status(n) { status = n; return res; },
    json(o) { if (!out.has('content-type')) out.set('content-type', 'application/json; charset=utf-8'); answer(JSON.stringify(o)); return res; },
    write(s) { open(); const w = writer; if (w) tail = tail.then(() => w.write(enc.encode(String(s)))); return true; },
    end(s) {
      if (writer) { const w = writer; tail = tail.then(() => w.close()); return res; }
      answer(s === undefined ? '' : String(s)); return res;
    },
  };
  const run = Promise.resolve()
    .then(() => handler(req, res))
    .then(() => { if (!answered) answer(''); else if (writer) { const w = writer; tail = tail.then(() => w.close().catch(() => {})); } })
    .catch((e) => {
      console.error('api-error ' + JSON.stringify({ reason: e && e.name }));
      if (!answered) { status = 500; out.set('content-type', 'application/json; charset=utf-8'); answer(JSON.stringify({ error: 'upstream' })); }
      else if (writer) { const w = writer; tail = tail.then(() => w.abort(e)).catch(() => {}); }
    });
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(run);
  return response;
}
