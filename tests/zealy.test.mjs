// The Zealy quest check (api/zealy/page-claimed.js), with the database faked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const handler = createRequire(import.meta.url)('../api/zealy/page-claimed.js');
const KEY = 'test-zealy-key';

function run({ headers = { 'x-api-key': KEY }, body, pages = [], dbDown = false, method = 'POST' } = {}) {
  const logs = [];
  const asked = [];
  global.fetch = async (url, opts = {}) => {
    asked.push(String(url));
    if (String(url).includes('/zealy_claims')) { logs.push(JSON.parse(opts.body)); return { ok: true, status: 201 }; }
    if (dbDown) throw new Error('down');
    return { ok: true, status: 200, json: async () => pages };
  };
  process.env.ZEALY_API_KEY = KEY;
  process.env.SUPABASE_URL = 'https://db.example';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { this.body = JSON.parse(s); } };
  const req = { method, headers, body };
  return handler(req, res).then(() => ({ res, logs, asked }));
}

const zealy = (twitter) => ({ userId: 'z1', communityId: 'c1', subdomain: 'web3toys', questId: 'q1', requestId: 'r1', accounts: twitter ? { twitter } : {} });
const good = { id: 'p1', handle: 'Alice_W3', status: 'published', bio: 'Hi', avatar_path: 'u/a.png', x_id: '42' };

test('a wrong or missing key is rejected and logged', async () => {
  for (const headers of [{}, { 'x-api-key': 'nope' }]) {
    const { res, logs } = await run({ headers, body: zealy({ id: '42', username: 'alice_w3' }) });
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { message: 'Invalid request' });
    assert.equal(logs[0].result, 'bad_key');
  }
});

test('no X account on Zealy', async () => {
  const { res, logs } = await run({ body: zealy(null) });
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'Connect your X account on Zealy first, then claim again.');
  assert.equal(logs[0].result, 'no_x');
  assert.equal(logs[0].zealy_user_id, 'z1');
});

test('no claimed page', async () => {
  const { res, logs } = await run({ body: zealy({ id: '42', username: 'alice_w3' }) });
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'No web3.toys page found for @alice_w3. Claim yours at web3.toys/my-page with this same X account, then try again.');
  assert.equal(logs[0].result, 'no_page');
});

test('a page that is not published, or has no photo or bio, is not finished', async () => {
  for (const p of [{ ...good, status: 'pending' }, { ...good, avatar_path: null }, { ...good, bio: '  ' }]) {
    const { res, logs } = await run({ body: zealy({ id: '42', username: 'alice_w3' }), pages: [p] });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'Your page is claimed but not finished. Add a photo and bio and publish it at web3.toys/my-page.');
    assert.equal(logs[0].result, 'unfinished');
  }
});

test('a finished page passes, matched on the X id even after a handle change', async () => {
  const { res, logs, asked } = await run({ body: zealy({ id: '42', username: 'new_name' }), pages: [good] });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { message: 'Page verified: web3.toys/@Alice_W3' });
  assert.equal(logs[0].result, 'verified');
  assert.equal(logs[0].page_handle, 'Alice_W3');
  assert.match(asked[0], /owner_id=not\.is\.null/);
});

test('the username fallback is case insensitive and exact', async () => {
  const other = { ...good, handle: 'aliceXw3', x_id: '7' };
  const mine = { ...good, x_id: null };
  const { res } = await run({ body: zealy({ id: '99', username: 'ALICE_w3' }), pages: [other, mine] });
  assert.equal(res.statusCode, 200);
  const miss = await run({ body: zealy({ id: '99', username: 'alice_w3' }), pages: [other] });
  assert.equal(miss.res.statusCode, 400);
});

test('only 200 or 400, always with a message, even when the database is down', async () => {
  const { res, logs } = await run({ body: zealy({ id: '42', username: 'alice_w3' }), dbDown: true });
  assert.equal(res.statusCode, 400);
  assert.equal(typeof res.body.message, 'string');
  assert.equal(logs[0].result, 'error');
  const get = await run({ method: 'GET' });
  assert.equal(get.res.statusCode, 400);
});
