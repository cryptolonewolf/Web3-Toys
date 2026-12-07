// POST /api/zealy/page-claimed: the Zealy "API" quest check. Zealy asks
// whether the player has claimed and finished a web3.toys page with the same
// X account they connected on Zealy.
//
// Zealy sends JSON: { userId, communityId, subdomain, questId, requestId,
// accounts: { twitter: { id, username } } } and our key in the X-Api-Key
// header. We answer only 200 (quest done) or 400 (not yet, with a reason the
// player sees), always JSON with a "message", well inside Zealy's 3 seconds.
// Every call is written to the zealy_claims table (supabase/027_zealy.sql),
// so the admin can see who passed and grant FOUNDER90 later.
//
// Needs these Vercel settings: ZEALY_API_KEY, SUPABASE_URL,
// SUPABASE_SECRET_KEY (the service key: server only, never in the browser).

const crypto = require('crypto');
const { send, readBody } = require('../_lib');

const LOOKUP_MS = 1600; // finding the page
const LOG_MS = 700;     // writing the log row; together well under 3 seconds

const MSG = {
  bad: 'Invalid request',
  noX: 'Connect your X account on Zealy first, then claim again.',
  noPage: (u) => `No web3.toys page found for @${u}. Claim yours at web3.toys/my-page with this same X account, then try again.`,
  unfinished: 'Your page is claimed but not finished. Add a photo and bio and publish it at web3.toys/my-page.',
  busy: 'We could not check your page right now. Try again in a minute.',
  ok: (h) => `Page verified: web3.toys/@${h}`,
};

// Constant-time compare, so the key cannot be guessed letter by letter.
function sameKey(given, expected) {
  if (!expected || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function clip(v, n) {
  return v == null ? null : String(v).slice(0, n);
}

async function call(url, opts, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}

function dbHeaders(key) {
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`;
  return h;
}

// The claimed pages of this X account: matched on the X id first, then on
// the X username (case insensitive) for pages claimed before ids were kept.
async function findPages(url, key, xId, username) {
  const parts = [];
  if (/^\d{1,25}$/.test(xId)) parts.push(`x_id.eq.${xId}`);
  if (/^[A-Za-z0-9_]{1,15}$/.test(username)) parts.push(`handle.ilike.${username}`);
  if (!parts.length) return [];
  const q = `${url}/rest/v1/pages?select=id,handle,status,bio,avatar_path,x_id&owner_id=not.is.null&or=(${parts.join(',')})&limit=20`;
  const r = await call(q, { headers: dbHeaders(key) }, LOOKUP_MS);
  if (!r.ok) throw new Error('lookup ' + r.status);
  const rows = await r.json();
  const lower = username.toLowerCase();
  // ilike treats _ as "any letter", so the username match is checked exactly here.
  const byId = rows.filter((p) => xId && p.x_id === xId);
  const byName = rows.filter((p) => String(p.handle).toLowerCase() === lower);
  return byId.length ? byId : byName;
}

function finished(p) {
  return p.status === 'published' && !!p.avatar_path && !!String(p.bio || '').trim();
}

async function log(url, key, row) {
  if (!url || !key) return;
  try {
    await call(`${url}/rest/v1/zealy_claims`, { method: 'POST', headers: { ...dbHeaders(key), Prefer: 'return=minimal' }, body: JSON.stringify(row) }, LOG_MS);
  } catch (e) {
    // A missed log line never changes the player's answer.
  }
}

module.exports = async (req, res) => {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || '';
  let body = {};
  try { body = (await readBody(req)) || {}; } catch (e) { body = {}; }
  const tw = body && body.accounts && typeof body.accounts === 'object' ? body.accounts.twitter : null;
  const xId = tw && tw.id != null ? String(tw.id).trim() : '';
  const username = tw && tw.username ? String(tw.username).trim().replace(/^@/, '') : '';
  const row = {
    zealy_user_id: clip(body.userId, 100),
    community_id: clip(body.communityId, 100),
    subdomain: clip(body.subdomain, 100),
    quest_id: clip(body.questId, 100),
    request_id: clip(body.requestId, 100),
    x_id: clip(xId, 40) || null,
    x_username: clip(username, 40) || null,
  };
  const answer = async (status, result, message, page) => {
    await log(url, key, { ...row, result, page_id: page ? page.id : null, page_handle: page ? page.handle : null });
    return send(res, status, { message });
  };

  const given = (req.headers || {})['x-api-key'];
  if (req.method !== 'POST' || !sameKey(given, process.env.ZEALY_API_KEY)) {
    await log(url, key, { ...row, result: 'bad_key' });
    return send(res, 400, { message: MSG.bad });
  }
  if (!tw || (!xId && !username)) return answer(400, 'no_x', MSG.noX);
  if (!url || !key) return answer(400, 'error', MSG.busy);

  let pages;
  try {
    pages = await findPages(url, key, xId, username);
  } catch (e) {
    return answer(400, 'error', MSG.busy);
  }
  if (!pages.length) return answer(400, 'no_page', MSG.noPage(username || xId));
  const done = pages.find(finished);
  if (!done) return answer(400, 'unfinished', MSG.unfinished, pages[0]);
  return answer(200, 'verified', MSG.ok(done.handle), done);
};

module.exports.MSG = MSG;
