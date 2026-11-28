// pro-subscribe: Pro membership by Razorpay subscription (US dollars).
// POST with the player's login and one of:
//   { action: 'create', plan: 'monthly' | 'yearly' }  starts a subscription
//   { action: 'verify', razorpay_payment_id, razorpay_subscription_id, razorpay_signature }
//                                                      after checkout, turns Pro on
//   { action: 'cancel' }                               stops renewals; Pro stays
//                                                      until the paid period ends
// Pro is only ever switched on here or in razorpay-webhook, after Razorpay's
// signature checks out (supabase/026_pro.sql: pro_subscription_sync).
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_PLAN_MONTHLY,
// RAZORPAY_PLAN_YEARLY (the plan ids from Razorpay, Subscriptions, Plans),
// SERVICE_KEY. In Supabase, switch OFF "Verify JWT" for this function.

const env = (k: string) => Deno.env.get(k) || '';
const FN = 'pro-subscribe';
const VERSION = 1; // raise when this file changes in a way the admin to-do list should know about

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Monthly renews up to 10 years, yearly up to 10 years (Razorpay needs a count).
export const PLANS: Record<string, { env: string; count: number; days: number; title: string }> = {
  monthly: { env: 'RAZORPAY_PLAN_MONTHLY', count: 120, days: 31, title: 'web3.toys Pro, monthly' },
  yearly: { env: 'RAZORPAY_PLAN_YEARLY', count: 10, days: 366, title: 'web3.toys Pro, yearly' },
};

function dbHeaders() {
  const key = env('SERVICE_KEY') || env('SUPABASE_SERVICE_ROLE_KEY');
  const h: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`;
  return h;
}

function rzpHeaders() {
  return { Authorization: 'Basic ' + btoa(`${env('RAZORPAY_KEY_ID')}:${env('RAZORPAY_KEY_SECRET')}`), 'Content-Type': 'application/json' };
}

async function hmacHex(secret: string, text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function loginUser(req: Request): Promise<Record<string, any> | Response> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || !token.startsWith('eyJ')) return json(401, { error: 'Log in first.' });
  const keys = [env('SUPABASE_ANON_KEY'), dbHeaders().apikey].filter(Boolean);
  for (const key of keys) {
    const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (r.ok) {
      const u = await r.json();
      if (u && u.id) return u;
    }
    const t = await r.text().catch(() => '');
    if (!/api ?key/i.test(t)) break;
  }
  return json(401, { error: 'Your login has expired. Log out, log in again, then retry.' });
}

// The end of the period paid for: Razorpay's current_end, or a safe guess.
export function paidUntil(sub: Record<string, any>, plan: string, nowMs = Date.now()) {
  const end = Number(sub && sub.current_end);
  if (end > nowMs / 1000) return new Date(end * 1000).toISOString();
  return new Date(nowMs + PLANS[plan].days * 864e5).toISOString();
}

export function planOf(sub: Record<string, any>) {
  const n = sub && sub.notes && sub.notes.plan;
  if (n === 'monthly' || n === 'yearly') return n;
  if (sub && sub.plan_id && sub.plan_id === env('RAZORPAY_PLAN_YEARLY')) return 'yearly';
  if (sub && sub.plan_id && sub.plan_id === env('RAZORPAY_PLAN_MONTHLY')) return 'monthly';
  return '';
}

export async function sync(user: string, subId: string, plan: string, status: string, until: string | null, payment?: Record<string, any>) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/pro_subscription_sync`, {
    method: 'POST', headers: dbHeaders(),
    body: JSON.stringify({ p_user: user, p_subscription: subId, p_plan: plan, p_status: status, p_current_end: until,
      p_payment_id: payment && payment.id || null, p_amount: payment && Number.isFinite(Number(payment.amount)) ? Number(payment.amount) : null,
      p_currency: payment && payment.currency || null }),
  });
  return r.ok;
}

async function renewing(user: string) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/memberships?user_id=eq.${user}&source=eq.razorpay&auto_renew=eq.true&status=eq.active&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=razorpay_subscription_id,plan`, { headers: dbHeaders() });
  if (!r.ok) throw new Error('db');
  return (await r.json()) as Array<{ razorpay_subscription_id: string; plan: string }>;
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method === 'GET' && new URL(req.url).searchParams.get('ping')) {
    return json(200, { fn: FN, version: VERSION, ready: !!(env('RAZORPAY_KEY_ID') && env('RAZORPAY_KEY_SECRET') && env('RAZORPAY_PLAN_MONTHLY') && env('RAZORPAY_PLAN_YEARLY')) });
  }
  if (req.method !== 'POST') return json(405, { error: 'Use POST.' });
  if (!env('RAZORPAY_KEY_ID') || !env('RAZORPAY_KEY_SECRET')) return json(503, { error: 'Pro payments are not switched on yet.' });
  const user = await loginUser(req);
  if (user instanceof Response) return user;
  let body: Record<string, any>;
  try { body = await req.json(); } catch { return json(400, { error: 'Bad request.' }); }

  try {
    if (body.action === 'create') {
      const plan = PLANS[String(body.plan)] ? String(body.plan) : '';
      if (!plan) return json(400, { error: 'Pick monthly or yearly.' });
      const planId = env(PLANS[plan].env);
      if (!planId) return json(503, { error: `The ${plan} plan is not set up yet.` });
      if ((await renewing(user.id)).length) return json(409, { error: 'You already have Pro that renews. Manage it on your profile.' });
      const r = await fetch('https://api.razorpay.com/v1/subscriptions', {
        method: 'POST', headers: rzpHeaders(),
        body: JSON.stringify({ plan_id: planId, total_count: PLANS[plan].count, quantity: 1, customer_notify: 1, notes: { user_id: user.id, plan } }),
      });
      const sub = await r.json().catch(() => ({}));
      if (!r.ok || !sub.id) return json(502, { error: 'Razorpay could not start the subscription. Try again in a minute.' });
      return json(200, { keyId: env('RAZORPAY_KEY_ID'), subscriptionId: sub.id, plan, title: PLANS[plan].title, email: user.email || '' });
    }

    if (body.action === 'verify') {
      const pid = String(body.razorpay_payment_id || ''), sid = String(body.razorpay_subscription_id || ''), sig = String(body.razorpay_signature || '');
      if (!pid || !sid || !sig) return json(400, { error: 'Missing payment details.' });
      if (!same(await hmacHex(env('RAZORPAY_KEY_SECRET'), `${pid}|${sid}`), sig)) return json(400, { error: 'The payment could not be confirmed.' });
      const r = await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(sid)}`, { headers: rzpHeaders() });
      const sub = await r.json().catch(() => ({}));
      if (!r.ok || !sub.id) return json(502, { error: 'Paid, but we could not reach Razorpay. Pro switches on within a few minutes.' });
      if (!sub.notes || sub.notes.user_id !== user.id) return json(403, { error: 'This subscription belongs to another account.' });
      const plan = planOf(sub);
      if (!plan) return json(400, { error: 'Unknown plan.' });
      const p = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(pid)}`, { headers: rzpHeaders() }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
      const until = paidUntil(sub, plan);
      if (!(await sync(user.id, sid, plan, 'active', until, p || { id: pid }))) return json(502, { error: 'Paid, but saving Pro failed. It switches on within a few minutes.' });
      return json(200, { ok: true, plan, until });
    }

    if (body.action === 'cancel') {
      const subs = await renewing(user.id);
      if (!subs.length) return json(404, { error: 'You have no Pro that renews.' });
      for (const s of subs) {
        const r = await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(s.razorpay_subscription_id)}/cancel`, { method: 'POST', headers: rzpHeaders(), body: JSON.stringify({ cancel_at_cycle_end: 1 }) });
        if (!r.ok) return json(502, { error: 'Razorpay could not cancel right now. Try again in a minute.' });
        await sync(user.id, s.razorpay_subscription_id, s.plan, 'cancelled', null);
      }
      return json(200, { ok: true });
    }
  } catch {
    return json(502, { error: 'Something went wrong. Try again in a minute.' });
  }
  return json(400, { error: 'Unknown action.' });
}

if (!Deno.env.get('WEB3TOYS_TEST')) Deno.serve(handle);
