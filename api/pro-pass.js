// POST /api/pro-pass  with header Authorization: Bearer <login token>
// Checks Pro on the server (Supabase: pro_status_for, supabase/026_pro.sql)
// and, for Pro players, sets a short-lived signed cookie (w3pro) that
// middleware.js reads to open new toys 24 hours early. Free players get the
// cookie cleared. The cookie lasts at most 12 hours and never past the end
// of Pro; js/pro.js asks for a fresh one.
// Needs these Vercel settings: CERT_SECRET, SUPABASE_URL, SUPABASE_SECRET_KEY.

const crypto = require('crypto');
const { send } = require('./_lib');

const HOURS_12 = 12 * 3600 * 1000;

// The same signature as proSignature() in middleware.js.
function sign(secret, exp) {
  return crypto.createHmac('sha256', secret).update('w3pro|' + exp).digest('hex');
}

function cookie(value, maxAge) {
  return `w3pro=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const secret = process.env.CERT_SECRET;
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !url || !key) return send(res, 503, { error: 'Pro is not switched on yet.' });
  const token = String((req.headers || {}).authorization || '').replace(/^Bearer\s+/i, '');
  // Logged out or not Pro: the pass is cleared (overwritten below for Pro).
  res.setHeader('Set-Cookie', cookie('', 0));
  if (!token) return send(res, 200, { pro: false });
  try {
    const who = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!who.ok) return send(res, 401, { error: 'Your login has expired. Log in again.' });
    const user = await who.json();
    if (!user || !user.id) return send(res, 401, { error: 'Log in first.' });
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    const r = await fetch(`${url}/rest/v1/rpc/pro_status_for`, { method: 'POST', headers, body: JSON.stringify({ p_user: user.id }) });
    if (!r.ok) return send(res, 502, { error: 'Could not check Pro right now.' });
    const s = await r.json();
    const until = Date.parse(s && s.until);
    if (s && s.pro && until > Date.now()) {
      const exp = Math.min(Date.now() + HOURS_12, until);
      res.setHeader('Set-Cookie', cookie(exp + '.' + sign(secret, exp), Math.max(1, Math.floor((exp - Date.now()) / 1000))));
      return send(res, 200, { pro: true, until: s.until });
    }
    return send(res, 200, { pro: false });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the database. Try again later.' });
  }
};

module.exports.sign = sign;
