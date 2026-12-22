// Checks for Pro membership and promo codes (supabase/026_pro.sql,
// pro/, claim/, js/pro.js). Run: node --test tests/*.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const sql = read('supabase/026_pro.sql');

describe('Pro membership', () => {
  it('shows the agreed prices and the agreed wording', () => {
    const p = json('data/pro.json');
    assert.equal(p.monthly.usd, 4.99);
    assert.equal(p.yearly.usd, 39);
    assert.equal(p.review, true);
    const all = JSON.stringify(p);
    assert.ok(all.includes('first access to paid testing tasks when available'), 'testing tasks wording');
    assert.ok(/no cash value/.test(all));
    assert.ok(!/(earn|make) (real )?money with pro|passive income|guaranteed (income|payout)/i.test(all), 'Pro is never a way to make money');
    assert.equal(p.perks.length, 8);
  });

  it('seeds ZEALY30 and TASKON30: 30 days, 1000 claims, 3 to 14 December 2026 India time', () => {
    for (const code of ['ZEALY30', 'TASKON30']) {
      assert.match(sql, new RegExp(`\\('${code}', 30, 1000, '2026-12-03 00:00:00\\+05:30', '2026-12-14 23:59:59\\+05:30'`), code);
    }
  });

  it('has the creator code, matching the giveaway rules: 30 days, 100 claims, 30 December to 31 January', () => {
    const code = read('supabase/028_creator_code.sql');
    assert.match(code, /\('REPLACE_ME', 30, 100, '2026-12-30 00:00:00\+05:30', '2027-01-31 23:59:59\+05:30'/);
    const rules = json('data/legal/giveaway-rules.json').sections;
    const creators = rules.find((s) => s.id === 'creators').list.join(' ');
    assert.ok(creators.includes('30 days') && creators.includes('100 people') && creators.includes('30 December 2026 to 31 January 2027'));
    assert.ok(!/[A-Z]{3,}[0-9][A-Z0-9]*/.test(creators), 'the code is sent by email, never shown on the page');
    assert.ok(rules.find((s) => s.id === 'apps').list[0].includes('not sponsored, endorsed'));
  });

  it('checks Pro on the server and never trusts the browser', () => {
    assert.match(sql, /expires_at > now\(\)/);
    assert.match(sql, /create policy "own memberships read" on public\.memberships for select/);
    assert.ok(!/create policy[^;]*memberships for (insert|update|delete|all)/i.test(sql), 'nobody writes memberships from the browser');
    assert.match(sql, /revoke all on function public\.pro_subscription_sync[^;]*from public, anon, authenticated/);
    assert.match(sql, /revoke all on function public\.quiz_attempt[^;]*from public, anon, authenticated/);
    const fn = read('supabase/functions/pro-subscribe/index.ts');
    assert.ok(fn.includes("`${pid}|${sid}`"), 'checks the Razorpay subscription signature');
    assert.ok(fn.includes('sub.notes.user_id !== user.id'), 'the subscription must belong to the player');
    assert.ok(!/body\.(amount|price|usd)/.test(fn), 'the price never comes from the browser');
  });

  it('one promo code per X account, ever, and only with an X login', () => {
    assert.match(sql, /x_id text not null unique/);
    assert.match(sql, /user_id uuid not null unique/);
    assert.match(sql, /i\.provider in \('x', 'twitter'\)/);
    assert.match(sql, /where x_id = xid or user_id = uid/);
  });

  it('doubles coins for Pro in the database, except spending and admin changes', () => {
    assert.match(sql, /create trigger coin_ledger_pro before insert on public\.coin_ledger/);
    assert.match(sql, /'earlybird', 'redeem', 'refund', 'admin'/);
  });

  it('adds the Pro menu link, the pages and the scripts', () => {
    const site = read('js/site.js');
    assert.match(site, /\{ label: 'Pro', href: 'pro\/'/);
    assert.ok(site.includes("'js/pro.js'"));
    assert.ok(read('pro/index.html').includes('js/pro-page.js'));
    assert.ok(read('claim/index.html').includes('js/claim.js'));
  });

  it('never asks for a seed phrase or private key, and says so', () => {
    for (const f of ['js/pro-page.js', 'js/claim.js', 'js/pro.js', 'data/pro.json']) {
      const s = read(f);
      assert.ok(!/(enter|paste|type|share) your (seed phrase|private key|recovery phrase)/i.test(s), f);
    }
    assert.ok(/never ask for your seed phrase or private key/i.test(read('js/claim.js')));
    assert.ok(/never ask for your seed phrase or private key/i.test(read('js/pro-page.js')));
  });

  it('Terms and Refunds explain Pro: cancel any time, access until the paid period ends', () => {
    const terms = json('data/legal/terms.json').sections.find((s) => s.id === 'pro');
    const refunds = json('data/legal/refunds.json').sections.find((s) => s.id === 'pro');
    assert.ok(terms && refunds);
    assert.ok(refunds.list.some((l) => /cancelled any time/.test(l) && /until the end of the period you already paid for/.test(l)));
    assert.ok(terms.list.some((l) => /no cash value/.test(l)));
    assert.ok(terms.list.some((l) => /first access to paid testing tasks when available/.test(l)));
  });

  it('free monthly picks are never paid out to affiliates or refunded as money', () => {
    assert.match(read('supabase/025_affiliates.sql'), /new\.currency not in \('INR', 'USD'\)/);
    assert.match(read('supabase/017_ops.sql'), /o\.currency in \('COINS', 'PRO'\)/);
  });

  it('the quiz limit message links to Pro and matches the server', async () => {
    const { createRequire } = await import('node:module');
    const grade = createRequire(import.meta.url)('../api/grade.js');
    assert.equal(grade.LIMIT_MESSAGE, json('data/pro.json').limitMessage);
    assert.ok(read('js/quiz.js').includes(grade.LIMIT_MESSAGE));
    assert.equal(grade.answersHash('scam', { b: 1, a: 2 }), grade.answersHash('scam', { a: 2, b: 1 }), 'same answers, same attempt');
  });
});
