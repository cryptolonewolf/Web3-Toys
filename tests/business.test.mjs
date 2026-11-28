// For Projects: Test Your Product (Part 4).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import vm from 'node:vm';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const json = (f) => JSON.parse(read(f));

describe('Test Your Product', () => {
  const tiers = json('data/business/test_tiers.json');
  const sql = read('supabase/016_tests.sql');
  const testers = read('js/biz-testers.js');

  it('keeps the tester rank the same in ranks.json, test_tiers.json, the database and the page', () => {
    const rank = json('data/ranks.json').ranks.find((r) => r.name === tiers.minRank);
    assert.ok(rank, tiers.minRank);
    assert.match(sql, new RegExp('tester_min_certificates\\(\\) returns int language sql immutable as \\$\\$ select ' + rank.min + ' \\$\\$'));
    assert.match(testers, new RegExp('function minCerts\\(\\) \\{ return ' + rank.min + '; \\}'));
  });

  it('has dollar prices, a 50% deposit, and a 25% tester pool', () => {
    assert.equal(tiers.currency, 'USD');
    assert.equal(tiers.deposit, 0.5);
    assert.equal(tiers.testerShare, 0.25);
    tiers.tiers.forEach((t) => { assert.ok(t.price > 0 && t.testers > 0, t.id); });
  });

  it('asks for the safety rules and the confidentiality rule on the page and in the database', () => {
    const page = json('data/business/testers_page.json');
    assert.deepEqual(page.safety.map((s) => s.id).sort(), ['confidential', 'noFunds', 'noSeed', 'stop', 'testnet']);
    const latest = read('supabase/022_test_funnel.sql');
    ['testnet', 'noFunds', 'noSeed', 'stop', 'confidential'].forEach((k) => assert.ok(latest.includes(`p_safety ->> '${k}'`), k));
  });

  it('refuses recovery phrases and private keys in the page and the database', () => {
    assert.ok(sql.includes("([a-z]{3,8} ){11,}[a-z]{3,8}") && sql.includes('[0-9a-f]{64}'));
    assert.ok(testers.includes('/([a-z]{3,8} ){11,}[a-z]{3,8}/') && testers.includes('/[0-9a-f]{64}/'));
  });

  it('writes tests only through functions, and screenshots stay private', () => {
    assert.ok(!/create policy[^;]*on public\.[a-z_]+ for (insert|update|delete|all)/i.test(sql));
    assert.match(sql, /'test-shots', 'test-shots', false/);
    assert.ok(!/token reward/i.test(read('data/business/testers_page.json')));
  });

  it('labels the sample report as made-up data', () => {
    const ctx = { window: {} };
    vm.runInNewContext(read('js/test-report.js'), ctx);
    const P = json('data/business/test_page.json');
    const R = ctx.window.Web3TestReport.build(P.sample.test, P.sample.runs);
    assert.equal(R.testers, 3);
    assert.equal(R.tasks[0].rate, 100);
    assert.equal(R.worst.title, P.sample.test.tasks[3].title);
    assert.match(ctx.window.Web3TestReport.html(P.sample.test, P.sample.runs, { sample: true }), /Sample report · made-up data/);
  });

  it('has tester terms and privacy sections the join form links to', () => {
    ['terms', 'privacy'].forEach((d) => assert.ok(json('data/legal/' + d + '.json').sections.some((s) => s.id === 'testers'), d));
    assert.ok(testers.includes('../terms/#testers') && testers.includes('../privacy/#testers'));
  });
});

describe('Sponsored rounds', () => {
  const file = json('data/business/sponsored_rounds.json');
  const roundToys = json('data/business/ad_slots.json').roundToys;
  const flags = read('data/scam-game.js');

  it('every round is in a round toy, labelled with a sponsor and an https link', () => {
    file.rounds.forEach((r) => {
      assert.ok(roundToys.includes(r.toy), r.id);
      assert.ok(['lesson', 'scam'].includes(r.kind), r.id);
      assert.ok(r.sponsor && /^https:\/\//.test(r.link), r.id);
      assert.equal(typeof r.approved, 'boolean', r.id);
      if (r.until) assert.match(r.until, /^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('lesson rounds have points, scam rounds a full scenario with known red flags', () => {
    file.rounds.filter((r) => r.kind === 'lesson').forEach((r) => assert.ok(r.title && (r.points || r.text), r.id));
    file.rounds.filter((r) => r.kind === 'scam').forEach((r) => {
      const s = r.scenario;
      assert.equal(r.toy, 'scam');
      assert.ok(s && s.body && s.explain && ['scam', 'legit'].includes(s.answer), r.id);
      (s.flags || []).forEach((f) => assert.ok(flags.includes(`id: '${f}'`), f));
    });
  });

  it('shows "Sponsored round by" wherever a round appears, and never promotes tokens', () => {
    assert.ok(read('js/player.js').includes('Sponsored round by '));
    assert.equal((read('js/scam-app.js').match(/Sponsored round by /g) || []).length, 2);
    assert.ok(!/\b(buy|airdrop|presale|100x|moon)\b/i.test(JSON.stringify(file.rounds.map((r) => [r.title, r.points, r.text]))));
  });
});

describe('Operations home', () => {
  const O = json('data/ops.json');
  const sql = read('supabase/017_ops.sql');
  const admin = read('js/admin.js');

  it('every queue card is filled by the database and opens a real tab', () => {
    O.queues.forEach((q) => {
      assert.ok((sql + read('supabase/019_pages.sql')).includes(`'id', '${q.id}'`), q.id);
      const tab = q.open.split(':')[0];
      assert.ok(admin.includes(`['${tab}', `), q.open);
    });
    const ids = [...(sql + read('supabase/019_pages.sql')).matchAll(/jsonb_build_object\('id', '([a-z]+)'/g)].map((m) => m[1]);
    assert.deepEqual(ids.slice().sort(), O.queues.map((q) => q.id).sort());
  });

  it('opens on the Operations tab, and inbox sections exist', () => {
    assert.match(admin, /var tab = hash\[0\] \|\| 'ops'/);
    const ops = read('js/admin-ops.js');
    O.queues.filter((q) => q.open.startsWith('inbox:')).forEach((q) => assert.ok(ops.includes(`['${q.open.split(':')[1]}', `), q.open));
  });

  it('colours by age: green under 24 h, amber under 72 h, red after', () => {
    const ctx = { window: {}, localStorage: { getItem: () => null } };
    vm.runInNewContext(read('js/admin-ops.js'), ctx);
    const H = 36e5, ago = (h) => new Date(Date.now() - h * H).toISOString();
    const L = ctx.window.Web3AdminOps;
    assert.deepEqual([[1, 2], [3, 30], [1, 80], [0, null]].map(([count, h]) => L.level({ count, oldest: h && ago(h) }, O.hours)), ['green', 'amber', 'red', 'clear']);
    const sorted = L.sortQueues([{ id: 'a', count: 1, oldest: ago(2) }, { id: 'b', count: 0 }, { id: 'c', count: 2, oldest: ago(100) }, { id: 'd', count: 1, oldest: ago(30) }], O.hours);
    assert.deepEqual(sorted.map((q) => q.id), ['c', 'd', 'a', 'b']);
  });

  it('every setup check in the to-do list can be answered', () => {
    const auto = ['razorpay-live', 'resend', 'social', 'books', 'portraits', 'audience', 'review', 'business-live', 'manual'];
    O.todo.forEach((t) => {
      if (/^sql-/.test(t.check)) assert.ok(sql.includes(`'${t.check}'`), t.id);
      else if (/^fn:/.test(t.check)) {
        const [, name, v] = t.check.split(':');
        const src = read(`supabase/functions/${name}/index.ts`);
        assert.match(src, new RegExp(`const VERSION = ${v};`), t.id);
        assert.ok(src.includes("searchParams.get('ping')"), t.id);
      } else assert.ok(auto.includes(t.check), t.id);
    });
  });

  it('the audit log is written by the database for every queue table', () => {
    ['biz_requests', 'sponsor_bookings', 'test_runs', 'project_requests', 'orders', 'quest_proofs', 'referrals', 'refund_requests', 'contact_messages', 'product_tests', 'review_approvals', 'release_overrides']
      .forEach((t) => assert.ok(sql.includes(`'${t}'`), t));
    assert.ok(read('supabase/functions/admin-refund/index.ts').includes("db('admin_audit'"));
    assert.ok(!/create policy[^;]*admin_audit for (insert|update|delete|all)/i.test(sql));
  });

  it('keeps the link check list up to date and never visits the scam examples', async () => {
    const { build } = await import('../tools/link-list.mjs');
    assert.deepEqual(json('data/link-check.json'), JSON.parse(JSON.stringify(build())));
    const all = JSON.stringify(json('data/link-check.json'));
    ['uniswap-claim', 'b1nance', 'bit.ly', 'justpaste'].forEach((bad) => assert.ok(!all.includes(bad), bad));
  });
});

describe('Profile pages', () => {
  const P = json('data/business/pages.json');
  const sql = read('supabase/019_pages.sql');
  const list = (name) => [...sql.slice(sql.indexOf(name)).split('$$')[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

  it('reserves every folder of the site, admin and api, in the JSON and the database', async () => {
    const { readdirSync, statSync } = await import('node:fs');
    const root = new URL('../', import.meta.url);
    const folders = readdirSync(root).filter((n) => !n.startsWith('.') && statSync(new URL(n, root)).isDirectory());
    folders.concat(['admin', 'api', 'pages']).forEach((f) => assert.ok(P.reserved.includes(f), 'pages.json reserved is missing ' + f));
    assert.deepEqual(list('function public.page_reserved').sort(), P.reserved.slice().sort());
    const pro = read('supabase/026_pro.sql');
    assert.deepEqual([...pro.slice(pro.indexOf('function public.page_reserved')).split('$$')[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort(), P.reserved.slice().sort(), '026_pro.sql has the same list');
  });

  it('flags the same words in the JSON and the database', () => {
    const body = sql.slice(sql.indexOf('function public.page_flags'));
    const arr = body.slice(body.indexOf('unnest(array[') + 13, body.indexOf('])'));
    assert.deepEqual([...arr.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort(), P.flagWords.slice().sort());
  });

  it('only admins make unclaimed pages, only for projects; people make their own from their X login', () => {
    assert.match(sql, /You can only make pages for projects/);
    assert.match(sql, /from auth\.identities i where i\.user_id = auth\.uid\(\)/);
    assert.ok(!/raw_user_meta_data/.test(sql), 'never trust editable profile data for claims');
    assert.ok(!/create policy[^;]*on public\.(pages|page_requests|page_reports) for (insert|update|delete|all)/i.test(sql));
  });

  it('routes web3.toys/@handle to the page', () => {
    const v = json('vercel.json');
    assert.ok(v.rewrites.some((r) => r.source === '/@:handle' && r.destination === '/p/'));
    assert.ok(read('tools/dev-server.mjs').includes("url.pathname = '/p/'"));
  });

  it('Pro months match real products', () => {
    const tiers = json('data/business/toy_tiers.json').tiers.map((t) => 'deposit-toy-' + t.id);
    Object.keys(P.pro.months).forEach((k) => assert.ok(k === 'course' || tiers.includes(k), k));
    assert.equal(P.pro.yearly.on, false);
  });
});

describe('Profile pages: what each page shows', () => {
  const sql = read('supabase/020_page_content.sql');
  const view = read('js/page-view.js');

  it('names players only when they said yes to that page', () => {
    const named = sql.match(/pr\.display_name/g).length;
    const guarded = (sql.match(/public\.page_consented\(/g) || []).length;
    assert.ok(guarded >= 4, 'every list of names checks consent');
    assert.match(sql, /case when public\.page_consented\(pr\.id, pg\.id\) then pr\.display_name end/);
    assert.ok(named > 0);
    assert.ok(!/create policy[^;]*page_consents for (insert|update|delete|all)/i.test(sql));
  });

  it('stats are for the owner only, including pages nobody owns yet', () => {
    assert.match(sql, /coalesce\(pg\.owner_id = auth\.uid\(\), false\) or public\.is_admin\(\)/);
  });

  it('play links credit the page, and the site counts them without names', () => {
    assert.ok(view.includes("'?via=' + esc(page.handle)"));
    const site = read('js/site.js');
    assert.ok(site.includes('function keepVia()') && site.includes("'@' + via"));
  });
});

describe('Profile pages: consent, Pro and the directory', () => {
  const P = json('data/business/pages.json');
  const sql = read('supabase/021_pages_pro.sql');

  it('Pro months in the database match pages.json', () => {
    const body = sql.slice(sql.indexOf('function public.pro_months'), sql.indexOf('$$;', sql.indexOf('function public.pro_months')));
    Object.entries(P.pro.months).forEach(([k, m]) => {
      const re = k === 'course' ? new RegExp(`p_product like 'course-%' then ${m}`) : new RegExp(`p_product = '${k}' then ${m}`);
      assert.match(body, re, k);
    });
  });

  it('the fan export has only players who said yes, and only what they agreed to', () => {
    const f = sql.slice(sql.indexOf('function public.page_fans'), sql.indexOf('function public.page_analytics'));
    assert.match(f, /k\.share_handle and k\.agreed_at is not null and k\.withdrawn_at is null/);
    assert.match(f, /case when k\.share_email then/);
    assert.match(f, /coalesce\(pg\.pro_until > now\(\), false\)/);
  });

  it('Pro features are locked for free pages, including pages that never had Pro', () => {
    assert.equal((sql.match(/not coalesce\(pg\.pro_until > now\(\), false\)/g) || []).length, 2);
  });

  it('players are asked once, can say no, and can stop sharing in My Progress', () => {
    const ask = read('js/consent-ask.js');
    assert.ok(ask.includes('Share my X handle and badges with ') && ask.includes('Also share my email for updates from '));
    assert.ok(ask.includes("p_share: yes") && ask.includes('data-no'));
    assert.ok(read('js/profile.js').includes("rpc('withdraw_consent'"));
    assert.ok(json('data/legal/privacy.json').sections.some((s) => s.id === 'pages'));
  });

  it('the directory puts Pro first and unclaimed pages last', () => {
    const d = sql.slice(sql.indexOf('function public.directory_pages'));
    assert.match(d, /order by coalesce\(p\.pro_until > now\(\), false\) desc, \(p\.owner_id is not null\) desc/);
    assert.ok(P.reserved.includes('pages'));
  });

  it('the yearly plan is off, and the reminder days are 14 and 3', () => {
    assert.equal(P.pro.yearly.on, false);
    assert.deepEqual(P.pro.remindDays, [14, 3]);
  });
});

describe('Finish screen notes', () => {
  it('the Early Bird line and the sponsor card each look past the other, so they never multiply', () => {
    const eb = read('js/earlybird.js');
    const sp = read('js/sponsor.js');
    assert.match(eb, /classList\.contains\('eb-line'\) \|\| el\.classList\.contains\('sponsor-result'\)/);
    assert.match(sp, /classList\.contains\('sponsor-result'\) \|\| el\.classList\.contains\('eb-line'\)/);
  });
});

describe('Test Your Product page', () => {
  const P = json('data/business/test_page.json');
  const T = json('data/business/test_tiers.json');
  it('promises no stablecoins or tokens to testers on this page', () => {
    const all = JSON.stringify(P).toLowerCase();
    assert.ok(!/stablecoin|usdc|usdt/.test(all));
    assert.match(P.testerLine, /No token rewards, ever\./);
    assert.match(P.testerLine, /Tester badge/);
  });
  it('has round deposits, a Recommended badge, a guarantee and a founding offer you control', () => {
    // 40% off for now: the deposit and price before the sale are kept in wasDeposit and was.
    assert.deepEqual(T.tiers.map((t) => t.depositUsd), [150, 450, 900]);
    assert.deepEqual(T.tiers.map((t) => t.wasDeposit), [250, 750, 1500]);
    T.tiers.forEach((t) => assert.ok(t.price <= t.was * 0.6 + 0.5, t.id));
    assert.equal(T.foundingOffer.on, false, 'the founding offer is off while the sale runs');
    assert.equal(T.popularLabel, 'Recommended');
    assert.match(T.guarantee, /extend the test or refund the difference/);
    assert.equal(typeof T.foundingOffer.left, 'number');
  });
  it('shows case studies only when real ones are added, and labels the sample', () => {
    assert.deepEqual(P.caseStudies, []);
    assert.equal(P.sampleLabel, 'Sample data');
    const js = read('js/biz-test.js');
    assert.ok(read('js/biz-kit.js').includes("if (!(items || []).length) return '';"));
    assert.ok(js.includes("Number(f.left) > 0"));
  });
});
