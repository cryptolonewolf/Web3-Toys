-- web3.toys creator Pro code (giveaway-rules/#creators).
-- NOT LIVE until someone runs this file. This repository is public, so the
-- real code is never written here: replace REPLACE_ME first (capital letters
-- and numbers, 3 to 20). Left as it is, the database refuses it. Run it in Supabase, SQL Editor, after
-- 026_pro.sql, once the giveaway is approved. Safe to run again.
--
-- 30 days of Pro, 100 claims, 30 December 2026 to 31 January 2027 India time.
-- claim_promo (026_pro.sql) enforces the dates, the limit and one code per X
-- account, ever. Keep the numbers the same as data/legal/giveaway-rules.json.

insert into public.promo_codes (code, days, max_claims, starts_at, ends_at, note) values
  ('REPLACE_ME', 30, 100, '2026-12-30 00:00:00+05:30', '2027-01-31 23:59:59+05:30', 'Creator giveaway')
on conflict (code) do nothing;

-- To pause it: Admin, promo codes, or
-- update public.promo_codes set active = false where code = 'REPLACE_ME';
