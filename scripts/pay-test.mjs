#!/usr/bin/env node
/* npm run pay:test — the payment link's signature rules, offline (no PayPal call). */
import assert from 'node:assert/strict';
import { sign, verify, gate, limited, RATE_MAX, RATE_WINDOW, visitor } from '../api/pay.js';

const S = 'test-secret';
const exp = String(Math.floor(Date.now() / 1000) + 3600);
const ok = { ref: 'Q-2026-014', part: 'deposit', amt: '600.00', cur: 'EUR', exp };
const sig = sign(ok, S);
const t = (name, fn) => { fn(); console.log('ok', name); };

t('a minted link verifies', () => assert.deepEqual(verify({ ...ok, sig }, S), ok));
t('a changed amount fails', () => assert.equal(verify({ ...ok, amt: '6.00', sig }, S), null));
t('a changed part fails', () => assert.equal(verify({ ...ok, part: 'full', sig }, S), null));
t('a changed currency fails', () => assert.equal(verify({ ...ok, cur: 'USD', sig }, S), null));
t('another secret fails', () => assert.equal(verify({ ...ok, sig }, 'other'), null));
t('an expired link fails', () => assert.equal(verify({ ...ok, sig }, S, (+exp + 1) * 1000), null));
t('a bad reference fails', () => {
  const f = { ...ok, ref: 'Q-26-1' };
  assert.equal(verify({ ...f, sig: sign(f, S) }, S), null);
});
t('an amount over the guard fails', () => {
  const f = { ...ok, amt: '20000.01' };
  assert.equal(verify({ ...f, sig: sign(f, S) }, S), null);
});
t('no secret fails', () => assert.equal(verify({ ...ok, sig }, ''), null));
t('junk fails', () => { assert.equal(verify(null, S), null); assert.equal(verify({ ...ok, sig: 'x' }, S), null); });

/* The counter's prices (api/_shop.js) are the site's own fixed figures: re-read each one from assets/app.js
   ESTIMATE (the carte DESIGN, the money services PRICE_MODEL.argent / PRICE_OPTS) and fail on any drift. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ITEMS, COMBOS, FX, CODES, price } from '../api/_shop.js';

const app = readFileSync(new URL('../assets/app.js', import.meta.url), 'utf8');
const start = app.indexOf('var ESTIMATE = (function () {');
const end = app.indexOf('})();', start);
assert.ok(start > 0 && end > start, 'ESTIMATE block not found in assets/app.js');
const E = vm.runInNewContext(`${app.slice(start, end + 5)}; ESTIMATE`, {});
const at = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), E);

for (const it of ITEMS) t(`${it.id} matches app.js ${it.src}`, () => assert.equal(it.da, at(it.src), `${it.id}: ${it.da} vs ${at(it.src)}`));
for (const c of COMBOS) t(`${c.id} matches app.js ${c.src}`, () => assert.equal(c.off, at(c.src)));
t('the combo needs the site kit', () => assert.deepEqual(COMBOS[0].needs.filter((id) => id !== 'appel').sort(), [...E.PRICE_MODEL.argent.kit.needs].sort()));
const fxm = app.match(/var FX = \{ DZD: 1, EUR: (\d+), USD: (\d+) \}/);
t('the rates match app.js FX', () => assert.deepEqual(FX, { EUR: +fxm[1], USD: +fxm[2] }));

t('a bag is priced by the server list', () => {
  const p = price([{ id: 'setup', qty: 1 }, { id: 'pack', qty: 1 }, { id: 'appel', qty: 2 }, { id: 'logo-ess', qty: 1 }], 'EUR', 'deposit');
  assert.equal(p.totalDA, 67000); assert.equal(p.dueDA, 26800); assert.equal(p.amount, '176.00');
});
t('a bag with a bad line is refused', () => {
  assert.equal(price([{ id: 'nope', qty: 1 }]), null);
  assert.equal(price([{ id: 'logo-ess', qty: 2 }]), null);
  assert.equal(price([{ id: 'carte', qty: 1.5 }]), null);
  assert.equal(price([{ id: 'carte', qty: 1 }, { id: 'carte', qty: 1 }]), null);
  assert.equal(price([]), null);
});
t('a small bag cannot take a deposit', () => assert.equal(price([{ id: 'carte', qty: 1 }], 'EUR', 'deposit'), null));
t('the game code takes its percent after the combos, before the deposit', () => {
  const bag = [{ id: 'setup', qty: 1 }, { id: 'pack', qty: 1 }, { id: 'appel', qty: 2 }, { id: 'logo-ess', qty: 1 }];
  const p = price(bag, 'EUR', 'deposit', ' lanterne-5 ');
  assert.equal(p.code.id, 'LANTERNE-5'); assert.equal(p.code.da, -3350);
  assert.equal(p.totalDA, 63650); assert.equal(p.dueDA, 25460); assert.equal(p.amount, '168.00');
  assert.equal(price(bag, 'EUR', 'full', '').code, null);
});
t('an unknown code refuses the bag (never a price the buyer did not see)', () => {
  assert.equal(price([{ id: 'appel', qty: 1 }], 'EUR', 'full', 'FREE-100'), null);
  assert.equal(price([{ id: 'appel', qty: 1 }], 'EUR', 'full', { id: 'LANTERNE-5' }), null);
});
t('the counter code is the one the Lanterne shows', () => {
  const g = JSON.parse(readFileSync(new URL('../hub/src/lanterne/game.json', import.meta.url), 'utf8'));
  assert.ok(CODES[g.discount.code], g.discount.code);
});

// no real money through PayPal before the owner has proven the account receives (PAYPAL_PROVEN=yes)
const KEYS = { PAYPAL_CLIENT_ID: 'id', PAYPAL_CLIENT_SECRET: 'x', PAY_LINK_SECRET: 'k' };
t('live keys stay off until the account is proven', () => {
  assert.equal(gate({ ...KEYS, PAYPAL_ENV: 'live' }).api, false);
  assert.equal(gate({ ...KEYS, PAYPAL_ENV: 'live', PAYPAL_PROVEN: 'yes' }).api, true);
  assert.equal(gate({ ...KEYS }).api, true, 'sandbox keys move test money only');
});
t('the PayPal.me link waits for the proof too', () => {
  assert.equal(gate({ PAYPAL_ME: 'numidea' }).paylink, null);
  assert.equal(gate({ PAYPAL_ME: 'numidea', PAYPAL_PROVEN: 'yes' }).paylink, 'https://www.paypal.com/paypalme/numidea');
  assert.equal(gate({ PAYPAL_ME: 'a/b', PAYPAL_PROVEN: 'yes' }).paylink, null);
});
// the brake on order creation: RATE_MAX per visitor per window, then 429, and it lifts when the window passes
t('order creation is braked per visitor', () => {
  const store = new Map(), now = 1e12;
  for (let i = 0; i < RATE_MAX; i++) assert.equal(limited('1.2.3.4', now + i, store), false);
  assert.equal(limited('1.2.3.4', now + RATE_MAX, store), true, 'one over the brake');
  assert.equal(limited('5.6.7.8', now + RATE_MAX, store), false, 'another visitor is not braked');
  assert.equal(limited('1.2.3.4', now + RATE_WINDOW + RATE_MAX, store), false, 'the brake lifts after the window');
  assert.equal(visitor({ headers: { 'x-forwarded-for': '9.9.9.9, 10.0.0.1' } }), '9.9.9.9');
  assert.equal(visitor({ headers: { 'x-real-ip': '8.8.8.8', 'x-forwarded-for': '9.9.9.9' } }), '8.8.8.8');
});
t('an empty environment offers no PayPal at all (production today)', () => {
  const g = gate({}); assert.equal(g.api, false); assert.equal(g.paylink, null);
});

/* The webhook (api/pay-hook.js) captures an order the buyer approved but never came back from, only when PayPal
   vouches for the event, and with the page's own idempotency key. fetch is mocked: no PayPal call. */
{
  const { default: hook } = await import('../api/pay-hook.js');
  const ENV = { PAYPAL_CLIENT_ID: 'id', PAYPAL_CLIENT_SECRET: 'x', PAY_LINK_SECRET: 'k', PAYPAL_WEBHOOK_ID: 'WH-1' };
  const H = { 'paypal-auth-algo': 'SHA256withRSA', 'paypal-cert-url': 'https://api.paypal.com/v1/notifications/certs/C', 'paypal-transmission-id': 't', 'paypal-transmission-sig': 's', 'paypal-transmission-time': 'now' };
  const run = async (env, headers, event, verdict = 'SUCCESS') => {
    const calls = [], saved = { ...process.env }, f = globalThis.fetch, log = console.log;
    Object.assign(process.env, env);
    globalThis.fetch = async (url, o = {}) => {
      calls.push({ url: String(url), id: (o.headers || {})['PayPal-Request-Id'] });
      const j = /oauth2/.test(url) ? { access_token: 'T' } : /verify-webhook/.test(url) ? { verification_status: verdict }
        : { status: 'COMPLETED', purchase_units: [{ reference_id: 'C-1', payments: { captures: [{ id: 'CAP', amount: { value: '9.00' } }] } }] };
      return { ok: true, status: 200, json: async () => j };
    };
    console.log = () => {};
    let code; const res = { setHeader() {}, status(c) { code = c; return { json: () => code }; } };
    try { await hook({ method: 'POST', headers, body: event }, res); } finally {
      globalThis.fetch = f; console.log = log;
      for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
      Object.assign(process.env, saved);
    }
    return { code, calls };
  };
  const approved = { id: 'WH-EV', event_type: 'CHECKOUT.ORDER.APPROVED', resource: { id: '5O190127TN364715T', status: 'APPROVED' } };
  const a = await run(ENV, H, approved);
  t('an approved order the buyer left is captured by the webhook', () => {
    assert.equal(a.code, 200);
    const cap = a.calls.find((c) => /\/capture$/.test(c.url));
    assert.ok(cap, 'a capture call');
    assert.equal(cap.id, 'cap-5O190127TN364715T', 'the page and the webhook share one idempotency key');
  });
  const b = await run(ENV, H, approved, 'FAILURE');
  t('an event PayPal does not vouch for is refused, nothing captured', () => {
    assert.equal(b.code, 400); assert.ok(!b.calls.some((c) => /\/capture$/.test(c.url)));
  });
  const c = await run(ENV, { ...H, 'paypal-cert-url': 'https://evil.example/cert' }, approved);
  t('a certificate from outside paypal.com is refused', () => { assert.equal(c.code, 400); assert.equal(c.calls.filter((x) => /verify/.test(x.url)).length, 0); });
  const d = await run({ ...ENV, PAYPAL_WEBHOOK_ID: '' }, H, approved);
  t('no webhook id: the hook stays off', () => { assert.equal(d.code, 503); assert.equal(d.calls.length, 0); });
  const e = await run({ ...ENV, PAYPAL_ENV: 'live' }, H, approved);
  t('live and not proven: the hook stays off too', () => { assert.equal(e.code, 503); assert.equal(e.calls.length, 0); });
}

/* The checkout route itself (api/pay.js handler), end to end with fetch mocked: no PayPal call. A signed quote, a
   tampered quote, the counter's cart, a capture and a foreign origin. Added 2026-12-01 after the quote branch shipped
   calling an identifier that no longer existed: every quote payment answered 502 and no gate ran this handler. */
{
  const { default: pay } = await import('../api/pay.js');
  const ENV = { PAYPAL_CLIENT_ID: 'id', PAYPAL_CLIENT_SECRET: 'x', PAY_LINK_SECRET: S };
  const call = async (body, origin = 'https://www.numedialab.dev') => {
    const calls = [], saved = { ...process.env }, f = globalThis.fetch, log = console.log;
    Object.assign(process.env, ENV);
    globalThis.fetch = async (url, o = {}) => {
      calls.push({ url: String(url), body: o.body });
      const j = /oauth2/.test(url) ? { access_token: 'T' }
        : /\/capture$/.test(url) ? { status: 'COMPLETED', purchase_units: [{ reference_id: 'Q-2026-014', payments: { captures: [{ id: 'CAP', amount: { value: '600.00' } }] } }] }
        : { id: 'ORDER1', links: [{ rel: 'payer-action', href: 'https://www.sandbox.paypal.com/checkoutnow?token=ORDER1' }] };
      return { ok: true, status: 200, json: async () => j };
    };
    console.log = () => {};
    let code, out; const res = { setHeader() {}, status(c) { code = c; return { json: (o) => { out = o; return code; } }; } };
    try { await pay({ method: 'POST', headers: { origin, 'x-real-ip': `10.0.0.${calls.length}` }, body }, res); } finally {
      globalThis.fetch = f; console.log = log;
      for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
      Object.assign(process.env, saved);
    }
    return { code, out, calls };
  };
  const q = await call({ op: 'create', lang: 'fr', ...ok, sig });
  t('a signed quote opens a PayPal order for exactly the signed amount', () => {
    assert.equal(q.code, 200, JSON.stringify(q.out));
    assert.ok(q.out.approve);
    const order = JSON.parse(q.calls.find((c) => /\/v2\/checkout\/orders$/.test(c.url)).body);
    assert.deepEqual(order.purchase_units[0].amount, { currency_code: 'EUR', value: '600.00' });
  });
  const bad = await call({ op: 'create', lang: 'fr', ...ok, amt: '6.00', sig });
  t('a quote whose amount was changed is refused before any order', () => {
    assert.equal(bad.code, 400); assert.equal(bad.out.error, 'link');
    assert.ok(!bad.calls.some((c) => /\/v2\/checkout\/orders$/.test(c.url)));
  });
  const id = ITEMS[0].id;
  const cart = await call({ op: 'create', mode: 'cart', lang: 'en', bag: [{ id, qty: 1 }], cur: 'EUR', part: 'full' });
  t('the counter cart opens an order priced by the server', () => {
    assert.equal(cart.code, 200, JSON.stringify(cart.out)); assert.ok(cart.out.approve);
    const order = JSON.parse(cart.calls.find((c) => /\/v2\/checkout\/orders$/.test(c.url)).body);
    assert.equal(order.purchase_units[0].amount.value, price([{ id, qty: 1 }], 'EUR', 'full').amount);
  });
  const cap = await call({ op: 'capture', token: 'ORDER1ABCDEF' });
  t('a capture of an approved order answers paid', () => { assert.equal(cap.code, 200); assert.equal(cap.out.paid, true); });
  const foreign = await call({ op: 'create', ...ok, sig }, 'https://evil.example');
  t('a foreign origin is refused before any PayPal call', () => { assert.equal(foreign.code, 403); assert.equal(foreign.calls.length, 0); });
}
