// POST /api/grade  { toy, answers: { questionId: optionIndex | null }, name? }
// Marks the quiz. With a name and a pass, also stamps a certificate code.
// Signed in (header Authorization: Bearer <login token>): free players get one
// attempt per quiz per day (India time), Pro players unlimited. The check is
// quiz_attempt in supabase/026_pro.sql. Sending the same answers again (the
// certificate step of the same attempt) is not a new attempt.

const crypto = require('crypto');
const { loadQuiz, grade, issue, cleanName, send, readBody } = require('./_lib');

const LIMIT_MESSAGE = 'That was your attempt for today. Come back tomorrow for another go, or go Pro for unlimited retries.';

function answersHash(quizId, answers) {
  const a = answers && typeof answers === 'object' ? answers : {};
  const sorted = Object.keys(a).sort().map((k) => [k, a[k]]);
  return crypto.createHash('sha256').update(quizId + '|' + JSON.stringify(sorted)).digest('hex');
}

// Returns { allowed, pro } or null when there is no login or no database.
async function attempt(req, quizId, answers) {
  const token = String((req.headers || {}).authorization || '').replace(/^Bearer\s+/i, '');
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!token || !url || !key) return null;
  try {
    const who = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
    if (!who.ok) return null;
    const user = await who.json();
    if (!user || !user.id) return null;
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
    const r = await fetch(`${url}/rest/v1/rpc/quiz_attempt`, { method: 'POST', headers, body: JSON.stringify({ p_user: user.id, p_quiz: quizId, p_hash: answersHash(quizId, answers) }) });
    if (!r.ok) return null; // never block a quiz because the database is down
    return await r.json();
  } catch (e) {
    return null;
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return send(res, 400, { error: 'Could not read the answers.' });
  }
  const quiz = loadQuiz(String(body.toy || ''));
  if (!quiz) return send(res, 404, { error: 'No quiz for this toy.' });

  const result = grade(quiz, body.answers);
  if (result.error) return send(res, 400, result);
  const tries = await attempt(req, quiz.id, body.answers);
  if (tries && tries.allowed === false) return send(res, 429, { limit: true, error: LIMIT_MESSAGE });
  if (tries) result.pro = tries.pro === true;
  const name = cleanName(body.name);
  if (result.passed && name) {
    const secret = process.env.CERT_SECRET;
    if (!secret) {
      result.certificateError = 'Certificates are not switched on yet: the site owner needs to set CERT_SECRET in Vercel.';
    } else {
      const { code, date } = issue(secret, quiz, result.score, name);
      result.certificate = { toy: quiz.id, title: quiz.title, name, score: result.score, date, code };
    }
  }
  send(res, 200, result);
};

module.exports.answersHash = answersHash;
module.exports.LIMIT_MESSAGE = LIMIT_MESSAGE;
