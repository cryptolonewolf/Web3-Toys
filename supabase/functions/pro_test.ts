// Tests for Pro subscriptions (pro-subscribe and the razorpay-webhook
// subscription events), with pretend Razorpay and database.
// Run: WEB3TOYS_TEST=1 deno test --allow-env --allow-read supabase/functions/pro_test.ts
import { assertEquals } from 'jsr:@std/assert@1';

Deno.env.set('WEB3TOYS_TEST', '1');
Deno.env.set('SUPABASE_URL', 'https://db.test');
Deno.env.set('SERVICE_KEY', 'sb_secret_test');
Deno.env.set('RAZORPAY_KEY_ID', 'rzp_test_key');
Deno.env.set('RAZORPAY_KEY_SECRET', 'rzp_secret');
Deno.env.set('RAZORPAY_WEBHOOK_SECRET', 'hook_secret');
Deno.env.set('RAZORPAY_PLAN_MONTHLY', 'plan_m');
Deno.env.set('RAZORPAY_PLAN_YEARLY', 'plan_y');

const pro = await import('./pro-subscribe/index.ts');
const hook = await import('./razorpay-webhook/index.ts');

type Row = Record<string, any>;
let syncs: Row[] = [];
let renewing: Row[] = [];
let created: Row[] = [];
let cancelled: string[] = [];
const subs: Record<string, Row> = {};

globalThis.fetch = async (input: string | URL | Request, init: RequestInit = {}) => {
  const url = String(input);
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
  const h = (init.headers || {}) as Record<string, string>;
  if (url === 'https://db.test/auth/v1/user') {
    if (h.Authorization === 'Bearer eyJalice') return ok({ id: 'u-alice', email: 'alice@x.com' });
    if (h.Authorization === 'Bearer eyJbob') return ok({ id: 'u-bob', email: 'bob@x.com' });
    return new Response('{}', { status: 401 });
  }
  if (url.startsWith('https://db.test/rest/v1/memberships?')) return ok(renewing);
  if (url === 'https://db.test/rest/v1/rpc/pro_subscription_sync') { syncs.push(JSON.parse(String(init.body))); return ok(null); }
  if (url === 'https://db.test/rest/v1/ops_health') return ok(null);
  if (url === 'https://api.razorpay.com/v1/subscriptions') {
    const b = JSON.parse(String(init.body));
    const id = 'sub_' + (created.length + 1);
    created.push(b);
    subs[id] = { id, plan_id: b.plan_id, notes: b.notes, current_end: Math.floor(Date.now() / 1000) + 30 * 86400 };
    return ok({ id, status: 'created' });
  }
  const m = url.match(/^https:\/\/api\.razorpay\.com\/v1\/subscriptions\/([^/]+)(\/cancel)?$/);
  if (m) {
    if (m[2]) { cancelled.push(m[1]); return ok({ id: m[1], status: 'active' }); }
    return subs[m[1]] ? ok(subs[m[1]]) : new Response('{}', { status: 404 });
  }
  if (url.startsWith('https://api.razorpay.com/v1/payments/')) return ok({ id: url.split('/').pop(), amount: 499, currency: 'USD' });
  return new Response('not found ' + url, { status: 404 });
};

async function hmac(secret: string, text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const post = (body: unknown, who = 'alice') => pro.handle(new Request('https://fn.test/', { method: 'POST', headers: { Authorization: `Bearer eyJ${who}` }, body: JSON.stringify(body) }));

Deno.test('create starts a subscription on the right plan with the player in the notes', async () => {
  created = []; renewing = [];
  const r = await post({ action: 'create', plan: 'yearly' });
  const b = await r.json();
  assertEquals(r.status, 200);
  assertEquals(b.keyId, 'rzp_test_key');
  assertEquals(created[0].plan_id, 'plan_y');
  assertEquals(created[0].notes, { user_id: 'u-alice', plan: 'yearly' });
  assertEquals((await post({ action: 'create', plan: 'lifetime' })).status, 400);
  const anon = await pro.handle(new Request('https://fn.test/', { method: 'POST', body: '{"action":"create","plan":"monthly"}' }));
  assertEquals(anon.status, 401);
  renewing = [{ razorpay_subscription_id: 'sub_old', plan: 'monthly' }];
  assertEquals((await post({ action: 'create', plan: 'monthly' })).status, 409, 'no second renewing subscription');
});

Deno.test('verify needs a real signature and the same player', async () => {
  created = []; syncs = []; renewing = [];
  const { subscriptionId } = await (await post({ action: 'create', plan: 'monthly' })).json();
  const bad = await post({ action: 'verify', razorpay_payment_id: 'pay_1', razorpay_subscription_id: subscriptionId, razorpay_signature: 'x'.repeat(64) });
  assertEquals(bad.status, 400);
  assertEquals(syncs.length, 0);
  const sig = await hmac('rzp_secret', `pay_1|${subscriptionId}`);
  const other = await post({ action: 'verify', razorpay_payment_id: 'pay_1', razorpay_subscription_id: subscriptionId, razorpay_signature: sig }, 'bob');
  assertEquals(other.status, 403);
  const good = await post({ action: 'verify', razorpay_payment_id: 'pay_1', razorpay_subscription_id: subscriptionId, razorpay_signature: sig });
  assertEquals(good.status, 200);
  assertEquals(syncs[0].p_user, 'u-alice');
  assertEquals(syncs[0].p_plan, 'monthly');
  assertEquals(syncs[0].p_status, 'active');
  assertEquals(syncs[0].p_amount, 499);
});

Deno.test('cancel stops renewals at the end of the period', async () => {
  syncs = []; cancelled = [];
  renewing = [];
  assertEquals((await post({ action: 'cancel' })).status, 404);
  renewing = [{ razorpay_subscription_id: 'sub_9', plan: 'yearly' }];
  assertEquals((await post({ action: 'cancel' })).status, 200);
  assertEquals(cancelled, ['sub_9']);
  assertEquals(syncs[0].p_status, 'cancelled');
  assertEquals(syncs[0].p_current_end, null);
});

Deno.test('paidUntil falls back to a full period when Razorpay has no end date yet', () => {
  const now = Date.UTC(2026, 11, 1);
  assertEquals(pro.paidUntil({ current_end: now / 1000 + 100 }, 'monthly', now), new Date(now + 100000).toISOString());
  assertEquals(pro.paidUntil({}, 'yearly', now), new Date(now + 366 * 864e5).toISOString());
});

Deno.test('webhook renews Pro on subscription.charged and stops renewals on cancel', async () => {
  syncs = [];
  const send = async (ev: Row) => {
    const raw = JSON.stringify(ev);
    return hook.handle(new Request('https://fn.test/', { method: 'POST', headers: { 'x-razorpay-signature': await hmac('hook_secret', raw) }, body: raw }));
  };
  const end = Math.floor(Date.now() / 1000) + 31 * 86400;
  const sub = { id: 'sub_5', plan_id: 'plan_m', current_end: end, notes: { user_id: 'u-alice', plan: 'monthly' } };
  assertEquals((await send({ event: 'subscription.charged', payload: { subscription: { entity: sub }, payment: { entity: { id: 'pay_7', amount: 499, currency: 'USD' } } } })).status, 200);
  assertEquals(syncs[0], { p_user: 'u-alice', p_subscription: 'sub_5', p_plan: 'monthly', p_status: 'active', p_current_end: new Date(end * 1000).toISOString(), p_payment_id: 'pay_7', p_amount: 499, p_currency: 'USD' });
  await send({ event: 'subscription.cancelled', payload: { subscription: { entity: sub } } });
  assertEquals(syncs[1].p_status, 'cancelled');
  assertEquals(syncs[1].p_current_end, null);
  await send({ event: 'subscription.charged', payload: { subscription: { entity: { id: 'sub_6', notes: {} } } } });
  assertEquals(syncs.length, 2, 'no player in the notes: ignored');
  const forged = JSON.stringify({ event: 'subscription.charged', payload: { subscription: { entity: sub } } });
  assertEquals((await hook.handle(new Request('https://fn.test/', { method: 'POST', headers: { 'x-razorpay-signature': 'nope' }, body: forged }))).status, 400);
  assertEquals(syncs.length, 2);
});
