-- web3.toys: Pro membership, and promo codes for campaigns (Zealy, TaskOn).
-- Paste into Supabase: SQL Editor, New query, Run. Safe to run again.
-- Needs 001 to 025 first (run 017_ops.sql again before this one, for the
-- admin to-do tick).
--
--   - memberships: one row per paid subscription or promo claim. A player is
--     Pro while a row is active, has started and has not expired. Checked
--     here, in the database: the browser only shows what this says.
--   - Pro benefits checked on the server: 2x coins (every coin award),
--     unlimited quiz attempts (free players: 1 per quiz per day, counted by
--     /api/grade), paid testing tasks 24 hours early, the Pro badge on
--     certificates earned while Pro and on the leaderboard, one free report
--     or book per calendar month, the Pro Telegram room link. Early access to
--     new toys is checked by /api/pro-pass and middleware.js.
--   - promo_codes and promo_claims: ZEALY30 and TASKON30, 30 days of Pro each,
--     at most 1,000 claims each, 3 to 14 Dec 2026 (India time). Redeeming
--     needs Log in with X, and each X account can redeem one code, ever.
--   - Paid Pro comes from Razorpay subscriptions (the pro-subscribe function
--     and razorpay-webhook, with the service key).

-- ---------- Memberships ----------
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null check (plan in ('monthly', 'yearly', 'promo')),
  source text not null check (source ~ '^[A-Za-z0-9_-]{2,30}$'),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'refunded', 'revoked')),
  auto_renew boolean not null default false,
  razorpay_subscription_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists memberships_user on public.memberships (user_id, expires_at desc);
alter table public.memberships enable row level security;
drop policy if exists "own memberships read" on public.memberships;
create policy "own memberships read" on public.memberships for select using (auth.uid() = user_id or public.is_admin());

-- Is this player Pro right now?
create or replace function public.is_pro(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_user is not null and exists (select 1 from public.memberships m
    where m.user_id = p_user and m.status = 'active' and m.starts_at <= now() and m.expires_at > now());
$$;
revoke all on function public.is_pro(uuid) from public, anon, authenticated;

-- The end of the player's Pro time (memberships follow on from each other).
create or replace function public.pro_until(p_user uuid)
returns timestamptz language sql stable security definer set search_path = '' as $$
  select max(m.expires_at) from public.memberships m where m.user_id = p_user and m.status = 'active' and m.expires_at > now();
$$;
revoke all on function public.pro_until(uuid) from public, anon, authenticated;

-- ---------- Settings: prices shown and the Pro Telegram room ----------
create table if not exists public.pro_settings (
  id int primary key default 1 check (id = 1),
  monthly_usd numeric(10, 2) not null default 4.99,
  yearly_usd numeric(10, 2) not null default 39,
  telegram_url text check (telegram_url is null or telegram_url ~ '^https://t\.me/[A-Za-z0-9_+/-]{3,80}$')
);
insert into public.pro_settings (id) values (1) on conflict (id) do nothing;
alter table public.pro_settings enable row level security;
drop policy if exists "admins read pro settings" on public.pro_settings;
create policy "admins read pro settings" on public.pro_settings for select using (public.is_admin());

-- Email updates: only players who said yes are in the admin export.
alter table public.profiles add column if not exists updates_at timestamptz;
create or replace function public.set_updates(p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Log in first.'; end if;
  update public.profiles set updates_at = case when coalesce(p_ok, false) then now() else null end where id = auth.uid();
end; $$;
revoke all on function public.set_updates(boolean) from public, anon;
grant execute on function public.set_updates(boolean) to authenticated;

-- ---------- Promo codes ----------
create table if not exists public.promo_codes (
  code text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  days int not null check (days between 1 and 365),
  max_claims int not null check (max_claims between 1 and 1000000),
  claims_count int not null default 0,
  active boolean not null default true,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  note text check (length(note) <= 200),
  created_at timestamptz not null default now()
);
insert into public.promo_codes (code, days, max_claims, starts_at, ends_at, note) values
  ('ZEALY30', 30, 1000, '2026-12-03 00:00:00+05:30', '2026-12-14 23:59:59+05:30', 'Zealy campaign'),
  ('TASKON30', 30, 1000, '2026-12-03 00:00:00+05:30', '2026-12-14 23:59:59+05:30', 'TaskOn campaign')
on conflict (code) do nothing;
alter table public.promo_codes enable row level security;
drop policy if exists "admins read promo codes" on public.promo_codes;
create policy "admins read promo codes" on public.promo_codes for select using (public.is_admin());

create table if not exists public.promo_claims (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.promo_codes (code),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  x_id text not null unique,
  membership_id uuid references public.memberships (id) on delete set null,
  claimed_at timestamptz not null default now()
);
alter table public.promo_claims enable row level security;
drop policy if exists "own promo claims read" on public.promo_claims;
create policy "own promo claims read" on public.promo_claims for select using (auth.uid() = user_id or public.is_admin());

-- Redeem a code. Needs Log in with X; one promo claim per X account, ever.
-- Already Pro: the days are added after the current end date.
create or replace function public.claim_promo(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c public.promo_codes;
  xid text;
  start_at timestamptz;
  mid uuid;
begin
  if uid is null then raise exception 'Log in with X first.'; end if;
  select i.provider_id into xid from auth.identities i where i.user_id = uid and i.provider in ('x', 'twitter') limit 1;
  if xid is null then raise exception 'Promo codes need Log in with X. Log out, then log in with X.'; end if;
  select * into c from public.promo_codes where code = upper(btrim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'That code does not exist. Check the spelling.'; end if;
  if not c.active then raise exception 'That code is paused right now.'; end if;
  if now() < c.starts_at then raise exception 'That code opens on %.', to_char(c.starts_at at time zone 'Asia/Kolkata', 'DD Mon YYYY'); end if;
  if now() > c.ends_at then raise exception 'That code has ended.'; end if;
  if c.claims_count >= c.max_claims then raise exception 'All claims for that code are gone.'; end if;
  if exists (select 1 from public.promo_claims where x_id = xid or user_id = uid) then
    raise exception 'This X account has already redeemed a promo code. Each X account can redeem one code.';
  end if;
  start_at := greatest(now(), coalesce(public.pro_until(uid), now()));
  insert into public.memberships (user_id, plan, source, starts_at, expires_at)
  values (uid, 'promo', c.code, start_at, start_at + make_interval(days => c.days)) returning id into mid;
  insert into public.promo_claims (code, user_id, x_id, membership_id) values (c.code, uid, xid, mid);
  update public.promo_codes set claims_count = claims_count + 1 where code = c.code;
  return jsonb_build_object('code', c.code, 'days', c.days, 'until', public.pro_until(uid));
end; $$;
revoke all on function public.claim_promo(text) from public, anon;
grant execute on function public.claim_promo(text) to authenticated;

-- ---------- Paid Pro: Razorpay subscriptions (service key only) ----------
create table if not exists public.pro_payments (
  payment_id text primary key,
  user_id uuid references auth.users (id) on delete set null,
  subscription_id text,
  plan text,
  amount int not null,
  currency text not null,
  paid_at timestamptz not null default now()
);
alter table public.pro_payments enable row level security;
drop policy if exists "pro payments read" on public.pro_payments;
create policy "pro payments read" on public.pro_payments for select using (auth.uid() = user_id or public.is_admin());

-- Called by pro-subscribe (after checkout) and razorpay-webhook (renewals,
-- cancellations). p_current_end: the end of the paid period from Razorpay.
create or replace function public.pro_subscription_sync(p_user uuid, p_subscription text, p_plan text, p_status text, p_current_end timestamptz,
  p_payment_id text default null, p_amount int default null, p_currency text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  renews boolean := p_status in ('active', 'authenticated', 'charged', 'activated', 'pending');
  old_end timestamptz;
  new_end timestamptz;
begin
  if p_user is null or p_subscription is null or p_plan not in ('monthly', 'yearly') then return; end if;
  if p_current_end is not null and p_status in ('active', 'charged', 'activated') then
    perform pg_advisory_xact_lock(hashtext('pro:' || p_user::text));
    select expires_at into old_end from public.memberships where razorpay_subscription_id = p_subscription;
    insert into public.memberships (user_id, plan, source, starts_at, expires_at, auto_renew, razorpay_subscription_id)
    values (p_user, p_plan, 'razorpay', now(), p_current_end, true, p_subscription)
    on conflict (razorpay_subscription_id) do update
      set expires_at = greatest(public.memberships.expires_at, excluded.expires_at), status = 'active', auto_renew = true, updated_at = now()
    returning expires_at into new_end;
    -- Free promo days waiting after the paid period move back by the renewal,
    -- so they still start when the paid Pro ends.
    if old_end is not null and new_end > old_end then
      update public.memberships set starts_at = starts_at + (new_end - old_end), expires_at = expires_at + (new_end - old_end), updated_at = now()
      where user_id = p_user and plan = 'promo' and status = 'active' and starts_at >= old_end - interval '1 minute';
    end if;
  else
    -- Cancelled, halted or completed: no more renewals; access stays until the paid period ends.
    update public.memberships set auto_renew = renews and auto_renew, updated_at = now() where razorpay_subscription_id = p_subscription;
  end if;
  if p_payment_id is not null and p_amount is not null then
    insert into public.pro_payments (payment_id, user_id, subscription_id, plan, amount, currency)
    values (p_payment_id, p_user, p_subscription, p_plan, p_amount, coalesce(p_currency, 'USD')) on conflict (payment_id) do nothing;
  end if;
end; $$;
revoke all on function public.pro_subscription_sync(uuid, text, text, text, timestamptz, text, int, text) from public, anon, authenticated;
grant execute on function public.pro_subscription_sync(uuid, text, text, text, timestamptz, text, int, text) to service_role;

-- For /api/pro-pass (service key): is this player Pro, and until when.
create or replace function public.pro_status_for(p_user uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('pro', public.is_pro(p_user), 'until', public.pro_until(p_user));
$$;
revoke all on function public.pro_status_for(uuid) from public, anon, authenticated;
grant execute on function public.pro_status_for(uuid) to service_role;

-- ---------- 2x coins on every coin award ----------
create or replace function public.coin_pro_double()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.coins > 0 and new.kind not in ('earlybird', 'redeem', 'refund', 'admin') and public.is_pro(new.user_id) then
    new.coins := new.coins * 2;
    new.label := left(coalesce(new.label, '') || ' (2x Pro)', 120);
  end if;
  return new;
end; $$;
drop trigger if exists coin_ledger_pro on public.coin_ledger;
create trigger coin_ledger_pro before insert on public.coin_ledger for each row execute function public.coin_pro_double();

-- claim_coins as in 012_early_bird.sql, now returning the coins actually
-- given (so the browser shows the Pro 2x).
create or replace function public.claim_coins(p_kind text, p_key text, p_label text)
returns int language plpgsql security definer set search_path = '' as $$
declare
  r public.coin_rules;
  uid uuid := auth.uid();
  today_count int;
  claim text;
  amount int;
  given int;
begin
  if uid is null then raise exception 'Not logged in'; end if;
  select * into r from public.coin_rules where kind = p_kind;
  if not found or p_key is null or length(p_key) > 120 then return 0; end if;
  if p_kind = 'daily' and p_key <> to_char(now() at time zone 'utc', 'YYYY-MM-DD') then return 0; end if;
  if p_kind = 'certificate' and not exists (select 1 from public.certificates where user_id = uid and toy = p_key) then return 0; end if;
  select count(*) into today_count from public.coin_ledger
    where user_id = uid and kind = p_kind and created_at > now() - interval '1 day';
  if today_count >= r.daily_cap then return 0; end if;
  amount := r.coins;
  if p_kind in ('finish', 'certificate', 'share', 'x') and exists (
    select 1 from public.early_birds b where b.user_id = uid and public.early_bird_key(b.toy, p_key)
  ) then amount := r.coins * 2; end if;
  claim := p_kind || ':' || p_key;
  insert into public.coin_ledger (user_id, claim_id, kind, coins, label)
  values (uid, claim, p_kind, amount, left(coalesce(p_label, ''), 120) || case when amount > r.coins then ' (Early Bird 2x)' else '' end)
  on conflict (user_id, claim_id) do nothing
  returning coins into given;
  return coalesce(given, 0);
end; $$;
grant execute on function public.claim_coins(text, text, text) to authenticated;

-- ---------- Pro badge on certificates earned while Pro ----------
alter table public.certificates add column if not exists pro boolean not null default false;
create or replace function public.certificate_pro()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_pro(new.user_id) then new.pro := true;
  elsif tg_op = 'UPDATE' then new.pro := old.pro;
  end if;
  return new;
end; $$;
drop trigger if exists certificates_pro on public.certificates;
create trigger certificates_pro before insert or update on public.certificates for each row execute function public.certificate_pro();

-- The leaderboard, now with a Pro flag.
drop function if exists public.leaderboard(int);
create or replace function public.leaderboard(p_limit int default 50)
returns table (display_name text, avatar_seed text, badge_frame text, certificates int, coins int, is_me boolean, is_pro boolean)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.avatar_seed, p.badge_frame,
    (select count(*)::int from public.certificates c where c.user_id = p.id) as certificates,
    public.coin_balance(p.id) as coins,
    p.id = auth.uid() as is_me,
    public.is_pro(p.id) as is_pro
  from public.profiles p
  where p.display_name is not null
  order by certificates desc, coins desc, p.created_at
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;
grant execute on function public.leaderboard(int) to anon, authenticated;

-- ---------- Quiz attempts: free players 1 per quiz per day (India time) ----------
create table if not exists public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  quiz text not null check (length(quiz) <= 80),
  day date not null,
  answers_hash text not null check (length(answers_hash) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists quiz_attempts_lookup on public.quiz_attempts (user_id, quiz, day);
alter table public.quiz_attempts enable row level security;
drop policy if exists "admins read quiz attempts" on public.quiz_attempts;
create policy "admins read quiz attempts" on public.quiz_attempts for select using (public.is_admin());

-- Called by /api/grade with the service key. The same answers again (the
-- "get my certificate" step of the same attempt) are not a new attempt.
create or replace function public.quiz_attempt(p_user uuid, p_quiz text, p_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  pro boolean := public.is_pro(p_user);
begin
  if p_user is null then return jsonb_build_object('allowed', true, 'pro', false); end if;
  perform pg_advisory_xact_lock(hashtext('quiz:' || p_user::text || ':' || p_quiz));
  if exists (select 1 from public.quiz_attempts where user_id = p_user and quiz = p_quiz and day = today and answers_hash = p_hash) then
    return jsonb_build_object('allowed', true, 'pro', pro);
  end if;
  if not pro and exists (select 1 from public.quiz_attempts where user_id = p_user and quiz = p_quiz and day = today) then
    return jsonb_build_object('allowed', false, 'pro', false);
  end if;
  insert into public.quiz_attempts (user_id, quiz, day, answers_hash) values (p_user, left(p_quiz, 80), today, left(p_hash, 80));
  delete from public.quiz_attempts where created_at < now() - interval '30 days';
  return jsonb_build_object('allowed', true, 'pro', pro);
end; $$;
revoke all on function public.quiz_attempt(uuid, text, text) from public, anon, authenticated;
grant execute on function public.quiz_attempt(uuid, text, text) to service_role;

-- ---------- Paid testing tasks: Pro players see them 24 hours early ----------
alter table public.product_tests add column if not exists opened_at timestamptz;
update public.product_tests set opened_at = coalesce(updated_at, created_at) where status = 'open' and opened_at is null;
create or replace function public.product_test_opened()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'open' and (tg_op = 'INSERT' or old.status is distinct from 'open') then new.opened_at := now(); end if;
  return new;
end; $$;
drop trigger if exists product_tests_opened on public.product_tests;
create trigger product_tests_opened before insert or update on public.product_tests for each row execute function public.product_test_opened();

drop function if exists public.open_tests();
create or replace function public.open_tests()
returns table (id uuid, project text, title text, intro text, url text, network_note text, tasks jsonb, reward_usd numeric, coins int, minutes int, spots_left int, my_status text, pro_early boolean)
language sql stable security definer set search_path = '' as $$
  select t.id, t.project, t.title, t.intro, t.url, t.network_note, t.tasks, t.reward_usd, t.coins, t.minutes,
         greatest(0, t.spots - (select count(*) from public.test_runs r where r.test_id = t.id and r.status in ('started', 'submitted', 'approved')))::int,
         (select r.status from public.test_runs r where r.test_id = t.id and r.user_id = auth.uid()),
         coalesce(t.opened_at, t.updated_at) > now() - interval '24 hours'
  from public.product_tests t
  where t.status = 'open' and exists (select 1 from public.tester_profiles p where p.user_id = auth.uid())
    and (public.is_pro(auth.uid()) or coalesce(t.opened_at, t.updated_at) <= now() - interval '24 hours'
      or exists (select 1 from public.test_runs r where r.test_id = t.id and r.user_id = auth.uid()));
$$;
grant execute on function public.open_tests() to authenticated;

-- start_test as in 022_test_funnel.sql, plus the 24 hour Pro window.
create or replace function public.start_test(p_test uuid, p_safety jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  t public.product_tests;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Log in first.'; end if;
  if not exists (select 1 from public.tester_profiles where user_id = auth.uid()) then raise exception 'Join as a tester first.'; end if;
  if not (coalesce((p_safety ->> 'testnet')::boolean, false) and coalesce((p_safety ->> 'noFunds')::boolean, false)
          and coalesce((p_safety ->> 'noSeed')::boolean, false) and coalesce((p_safety ->> 'stop')::boolean, false)
          and coalesce((p_safety ->> 'confidential')::boolean, false)) then
    raise exception 'Please tick all the rules first.';
  end if;
  select * into t from public.product_tests where id = p_test for update;
  if not found or t.status <> 'open' then raise exception 'This test is not open.'; end if;
  select id into v_id from public.test_runs where test_id = p_test and user_id = auth.uid();
  if v_id is not null then return v_id; end if;
  if not public.is_pro(auth.uid()) and coalesce(t.opened_at, t.updated_at) > now() - interval '24 hours' then
    raise exception 'This test opens to everyone 24 hours after Pro players.';
  end if;
  if (select count(*) from public.test_runs r where r.test_id = p_test and r.status in ('started', 'submitted', 'approved')) >= t.spots then
    raise exception 'Sorry, this test is full.';
  end if;
  insert into public.test_runs (test_id, user_id, safety) values (p_test, auth.uid(), p_safety || jsonb_build_object('at', now())) returning id into v_id;
  return v_id;
end; $$;
revoke all on function public.start_test(uuid, jsonb) from public, anon;
grant execute on function public.start_test(uuid, jsonb) to authenticated;

-- ---------- One free report or book per calendar month ----------
alter table public.orders drop constraint if exists orders_currency_check;
alter table public.orders add constraint orders_currency_check check (currency in ('INR', 'USD', 'COINS', 'PRO'));
alter table public.orders drop constraint if exists orders_provider_check;
alter table public.orders add constraint orders_provider_check check (provider in ('razorpay', 'paymento', 'coins', 'pro'));

-- What Pro players can take for free (books join once they are written and on sale).
create table if not exists public.pro_free_products (
  product_id text primary key,
  title text not null,
  per_item boolean not null default false
);
insert into public.pro_free_products (product_id, title, per_item) values
  ('report-full', 'Full report PDF', true),
  ('launch-report', 'Full Launch Readiness Report', true)
on conflict (product_id) do update set title = excluded.title, per_item = excluded.per_item;
alter table public.pro_free_products enable row level security;
drop policy if exists "pro free products public" on public.pro_free_products;
create policy "pro free products public" on public.pro_free_products for select using (true);

create table if not exists public.pro_freebies (
  user_id uuid not null references auth.users (id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  product_id text not null,
  item text,
  order_id uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, month)
);
alter table public.pro_freebies enable row level security;
drop policy if exists "own freebies read" on public.pro_freebies;
create policy "own freebies read" on public.pro_freebies for select using (auth.uid() = user_id or public.is_admin());

create or replace function public.claim_pro_freebie(p_product text, p_item text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  f public.pro_free_products;
  v_item text := nullif(btrim(coalesce(p_item, '')), '');
  m text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM');
  oid uuid := gen_random_uuid();
  mail text;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  if not public.is_pro(uid) then raise exception 'This is a Pro benefit.'; end if;
  select * into f from public.pro_free_products where product_id = p_product;
  if not found then raise exception 'That one is not part of the free monthly pick.'; end if;
  if f.per_item and v_item is null then raise exception 'Which one is this for?'; end if;
  if not f.per_item then v_item := null; end if;
  if v_item is not null and v_item !~ '^[A-Za-z0-9:._-]{1,60}$' then raise exception 'Unknown item'; end if;
  perform pg_advisory_xact_lock(hashtext('freebie:' || uid::text));
  if exists (select 1 from public.pro_freebies where user_id = uid and month = m) then
    raise exception 'You have used this month''s free pick. The next one opens on the 1st.';
  end if;
  if exists (select 1 from public.orders o where o.user_id = uid and o.product_id = p_product and coalesce(o.item, '') = coalesce(v_item, '') and o.status = 'paid') then
    raise exception 'You already have this one.';
  end if;
  select email into mail from auth.users where id = uid;
  insert into public.orders (id, user_id, email, product_id, item, title, currency, amount, status, provider, razorpay_order_id, paid_at)
  values (oid, uid, mail, p_product, v_item, f.title || coalesce(' (' || v_item || ')', '') || ' · Pro free pick', 'PRO', 1, 'paid', 'pro', 'pro_' || oid::text, now());
  insert into public.pro_freebies (user_id, month, product_id, item, order_id) values (uid, m, p_product, v_item, oid);
  return oid;
end; $$;
revoke all on function public.claim_pro_freebie(text, text) from public, anon;
grant execute on function public.claim_pro_freebie(text, text) to authenticated;

-- ---------- What the player sees: my_pro() ----------
create or replace function public.my_pro()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  pro boolean;
  until timestamptz;
  cur public.memberships;
  paid_renews boolean;
  m text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM');
  s public.pro_settings;
begin
  if uid is null then return null; end if;
  pro := public.is_pro(uid);
  until := public.pro_until(uid);
  select * into cur from public.memberships where user_id = uid and status = 'active' and starts_at <= now() and expires_at > now() order by expires_at desc limit 1;
  paid_renews := exists (select 1 from public.memberships where user_id = uid and status = 'active' and auto_renew and expires_at > now());
  select * into s from public.pro_settings where id = 1;
  return jsonb_build_object(
    'pro', pro, 'until', until, 'plan', cur.plan, 'source', cur.source, 'auto_renew', paid_renews,
    'subscription', (select razorpay_subscription_id from public.memberships where user_id = uid and status = 'active' and auto_renew and expires_at > now() order by expires_at desc limit 1),
    'promo', (select code from public.promo_claims where user_id = uid),
    'ending_soon', pro and not paid_renews and until < now() + interval '3 days',
    'telegram', case when pro then s.telegram_url end,
    'freebie', (select jsonb_build_object('product', product_id, 'item', item) from public.pro_freebies where user_id = uid and month = m),
    'free_products', coalesce((select jsonb_agg(product_id) from public.pro_free_products), '[]'),
    'updates', (select updates_at is not null from public.profiles where id = uid),
    'monthly_usd', s.monthly_usd, 'yearly_usd', s.yearly_usd);
end; $$;
revoke all on function public.my_pro() from public, anon;
grant execute on function public.my_pro() to authenticated;

-- ---------- Admin ----------
create or replace function public.admin_pro_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return jsonb_build_object(
    'settings', (select to_jsonb(s) - 'id' from public.pro_settings s where id = 1),
    'by_source', coalesce((select jsonb_agg(x) from (
      select case when m.source = 'razorpay' then 'Paid ' || m.plan else m.source end as label, count(distinct m.user_id) as players
      from public.memberships m where m.status = 'active' and m.starts_at <= now() and m.expires_at > now()
      group by 1 order by 2 desc) x), '[]'),
    'total', (select count(distinct user_id) from public.memberships m where m.status = 'active' and m.starts_at <= now() and m.expires_at > now()),
    'codes', coalesce((select jsonb_agg(x) from (
      select c.code, c.days, c.max_claims, c.claims_count, c.max_claims - c.claims_count as left_count, c.active, c.starts_at, c.ends_at, c.note,
        (select count(*) from public.promo_claims pc where pc.code = c.code and exists (
          select 1 from public.memberships m where m.user_id = pc.user_id and m.source = 'razorpay' and m.created_at > pc.claimed_at)) as then_paid
      from public.promo_codes c order by c.created_at) x), '[]'),
    'revenue', coalesce((select jsonb_agg(x) from (select currency, plan, count(*) as payments, sum(amount) as amount from public.pro_payments group by 1, 2) x), '[]'));
end; $$;
grant execute on function public.admin_pro_overview() to authenticated;

-- Pro players who said yes to email updates (for the CSV).
create or replace function public.admin_pro_export()
returns table (email text, display_name text, x_handle text, plan text, source text, pro_until timestamptz, promo_code text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
  select u.email::text, p.display_name,
    (select coalesce(i.identity_data ->> 'user_name', i.identity_data ->> 'preferred_username') from auth.identities i where i.user_id = u.id and i.provider in ('x', 'twitter') limit 1),
    m.plan, m.source, public.pro_until(u.id), (select pc.code from public.promo_claims pc where pc.user_id = u.id)
  from public.profiles p join auth.users u on u.id = p.id
  join lateral (select * from public.memberships mm where mm.user_id = u.id order by mm.expires_at desc limit 1) m on true
  where p.updates_at is not null
  order by m.expires_at desc;
end; $$;
grant execute on function public.admin_pro_export() to authenticated;

-- Create or edit a code (codes are never deleted: pause them instead).
create or replace function public.admin_save_promo(p_code text, p_days int, p_max int, p_active boolean, p_starts timestamptz, p_ends timestamptz, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_ends <= p_starts then raise exception 'The end must be after the start.'; end if;
  insert into public.promo_codes (code, days, max_claims, active, starts_at, ends_at, note)
  values (upper(btrim(p_code)), p_days, p_max, coalesce(p_active, true), p_starts, p_ends, left(p_note, 200))
  on conflict (code) do update set days = excluded.days, max_claims = excluded.max_claims, active = excluded.active,
    starts_at = excluded.starts_at, ends_at = excluded.ends_at, note = excluded.note;
end; $$;
revoke all on function public.admin_save_promo(text, int, int, boolean, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_save_promo(text, int, int, boolean, timestamptz, timestamptz, text) to authenticated;

create or replace function public.admin_set_pro_telegram(p_url text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if nullif(btrim(coalesce(p_url, '')), '') !~ '^https://t\.me/[A-Za-z0-9_+/-]{3,80}$' then
    raise exception 'Paste a Telegram invite link that starts with https://t.me/';
  end if;
  update public.pro_settings set telegram_url = nullif(btrim(coalesce(p_url, '')), '') where id = 1;
end; $$;
revoke all on function public.admin_set_pro_telegram(text) from public, anon;
grant execute on function public.admin_set_pro_telegram(text) to authenticated;

-- ---------- Page names: pro and claim are now site pages ----------
-- The same list as 019_pages.sql and data/business/pages.json (a test compares them).
create or replace function public.page_reserved(p_handle text) returns boolean language sql immutable as $$
  select lower(p_handle) = any (array[
    'admin', 'api', 'p', 'pages', 'my-page', 'web3toys', 'web3_toys', 'toys', 'support', 'help', 'team', 'official', 'settings', 'login', 'logout', 'signup',
    'about', 'academy', 'advertise', 'assets', 'book-a-call', 'books', 'builder', 'contact', 'crypto-in-5', 'data', 'dead-projects', 'docs', 'dont-lose-money',
    'earn-small', 'getting-started', 'giveaway-rules', 'hall-of-fame', 'images', 'invest-100', 'js', 'launch-your-toy', 'leaderboard', 'marketing', 'privacy', 'progress',
    'quizzes', 'real-toys', 'refunds', 'scam', 'simulator', 'soon', 'styles', 'supabase', 'terms', 'test-your-product', 'testers', 'tests', 'token-split',
    'tools', 'verify', 'web3-hacks', 'web3-roles', 'work-with-us', 'buildwithaki', 'claim', 'pro', 'ledger-dash', 'chain-brawl'])
$$;
