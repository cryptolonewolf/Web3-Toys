-- web3.toys, part 29: Ledger Dash (ledger-dash/).
-- Run it in Supabase, SQL Editor, after 026_pro.sql. Safe to run again.
--
-- What it adds:
--   1. Saved progress: how many levels each player has cleared.
--   2. Fastest full runs, timed by the database itself (start and finish
--      times are written here, never sent by the browser).
--   3. Badges, starting with "Ledger Dash Champion".
--   4. One free month of Pro per account, once, for players who beat the
--      boss AND hold the Ledger Dash certificate (the certificate is only
--      written by /api/save-cert after the server checks its code).
--   5. 'ledger-dash' added to the names a creator page can't take.

-- ---------- 1. Progress ----------
create table if not exists public.ledger_dash_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  levels_done int not null default 0 check (levels_done between 0 and 7),
  updated_at timestamptz not null default now()
);
alter table public.ledger_dash_progress enable row level security;
drop policy if exists "read own ledger dash progress" on public.ledger_dash_progress;
create policy "read own ledger dash progress" on public.ledger_dash_progress for select using (auth.uid() = user_id);

-- Saves the furthest level reached (0 to 7; 7 = boss beaten). Never goes down.
create or replace function public.ledger_dash_save(p_levels int)
returns int language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  n int := least(greatest(coalesce(p_levels, 0), 0), 7);
  out_n int;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  insert into public.ledger_dash_progress (user_id, levels_done) values (uid, n)
  on conflict (user_id) do update set levels_done = greatest(public.ledger_dash_progress.levels_done, excluded.levels_done), updated_at = now()
  returning levels_done into out_n;
  return out_n;
end; $$;
revoke all on function public.ledger_dash_save(int) from public, anon;
grant execute on function public.ledger_dash_save(int) to authenticated;

-- ---------- 2. Fastest full runs ----------
create table if not exists public.ledger_dash_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  ms int check (ms is null or ms > 0)
);
create index if not exists ledger_dash_runs_user on public.ledger_dash_runs (user_id, started_at desc);
create index if not exists ledger_dash_runs_best on public.ledger_dash_runs (ms) where ms is not null;
alter table public.ledger_dash_runs enable row level security;
drop policy if exists "read own ledger dash runs" on public.ledger_dash_runs;
create policy "read own ledger dash runs" on public.ledger_dash_runs for select using (auth.uid() = user_id or public.is_admin());

-- A full run starts at level 1. The clock starts here, on the server.
create or replace function public.ledger_dash_start()
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  rid uuid;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  perform pg_advisory_xact_lock(hashtext('ldash:' || uid::text));
  if (select count(*) from public.ledger_dash_runs where user_id = uid and started_at > now() - interval '1 hour') >= 30 then
    raise exception 'Too many runs in an hour. Take a short break.';
  end if;
  -- Old runs that never finished are not needed.
  delete from public.ledger_dash_runs where user_id = uid and finished_at is null and started_at < now() - interval '1 day';
  insert into public.ledger_dash_runs (user_id) values (uid) returning id into rid;
  return rid;
end; $$;
revoke all on function public.ledger_dash_start() from public, anon;
grant execute on function public.ledger_dash_start() to authenticated;

-- The boss is beaten: the clock stops here. Runs faster than 3 minutes are
-- not possible in the game, so they are not counted.
create or replace function public.ledger_dash_finish(p_run uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.ledger_dash_runs;
  took int;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  select * into r from public.ledger_dash_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'That run was not found.'; end if;
  if r.finished_at is not null then raise exception 'That run is already finished.'; end if;
  took := (extract(epoch from (now() - r.started_at)) * 1000)::int;
  if took > 3 * 3600 * 1000 then raise exception 'That run took too long to count.'; end if;
  if took < 180000 then raise exception 'That run was too fast to count.'; end if;
  update public.ledger_dash_runs set finished_at = now(), ms = took where id = r.id;
  return jsonb_build_object('ms', took, 'best', (select min(ms) from public.ledger_dash_runs where user_id = uid and ms is not null));
end; $$;
revoke all on function public.ledger_dash_finish(uuid) from public, anon;
grant execute on function public.ledger_dash_finish(uuid) to authenticated;

-- ---------- 3. Badges ----------
create table if not exists public.user_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge text not null check (badge ~ '^[a-z0-9-]{2,40}$'),
  awarded_at timestamptz not null default now(),
  primary key (user_id, badge)
);
alter table public.user_badges enable row level security;
drop policy if exists "read own badges" on public.user_badges;
create policy "read own badges" on public.user_badges for select using (auth.uid() = user_id or public.is_admin());

create or replace function public.my_badges()
returns setof text language sql stable security definer set search_path = '' as $$
  select badge from public.user_badges where user_id = auth.uid() order by awarded_at;
$$;
revoke all on function public.my_badges() from public, anon;
grant execute on function public.my_badges() to authenticated;

-- Fastest full run per player, for the Ledger Dash leaderboard.
create or replace function public.ledger_dash_board(p_limit int default 20)
returns table (display_name text, avatar_seed text, best_ms int, champion boolean, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.avatar_seed, b.best_ms,
    exists (select 1 from public.user_badges u where u.user_id = p.id and u.badge = 'ledger-dash-champion') as champion,
    p.id = auth.uid() as is_me
  from (select user_id, min(ms) as best_ms from public.ledger_dash_runs where ms is not null group by user_id) b
  join public.profiles p on p.id = b.user_id
  where p.display_name is not null
  order by b.best_ms, p.created_at
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;
grant execute on function public.ledger_dash_board(int) to anon, authenticated;

-- ---------- 4. Champion reward: badge + 1 month Pro, once per account ----------
create table if not exists public.ledger_dash_rewards (
  user_id uuid primary key references auth.users (id) on delete cascade,
  membership_id uuid references public.memberships (id) on delete set null,
  claimed_at timestamptz not null default now()
);
alter table public.ledger_dash_rewards enable row level security;
drop policy if exists "read own ledger dash reward" on public.ledger_dash_rewards;
create policy "read own ledger dash reward" on public.ledger_dash_rewards for select using (auth.uid() = user_id or public.is_admin());

create or replace function public.ledger_dash_claim()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  start_at timestamptz;
  mid uuid;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  if not exists (select 1 from public.certificates where user_id = uid and toy = 'ledger-dash') then
    raise exception 'Beat the Rug Kraken and pass the Ledger Dash quiz first.';
  end if;
  perform pg_advisory_xact_lock(hashtext('ldash-reward:' || uid::text));
  insert into public.user_badges (user_id, badge) values (uid, 'ledger-dash-champion') on conflict do nothing;
  if exists (select 1 from public.ledger_dash_rewards where user_id = uid) then
    return jsonb_build_object('badge', true, 'pro_days', 0, 'already', true, 'until', public.pro_until(uid));
  end if;
  start_at := greatest(now(), coalesce(public.pro_until(uid), now()));
  insert into public.memberships (user_id, plan, source, starts_at, expires_at)
  values (uid, 'promo', 'ledger-dash', start_at, start_at + interval '30 days') returning id into mid;
  insert into public.ledger_dash_rewards (user_id, membership_id) values (uid, mid);
  return jsonb_build_object('badge', true, 'pro_days', 30, 'already', false, 'until', public.pro_until(uid));
end; $$;
revoke all on function public.ledger_dash_claim() from public, anon;
grant execute on function public.ledger_dash_claim() to authenticated;

-- ---------- 5. Reserved page names (same list as 026_pro.sql) ----------
create or replace function public.page_reserved(p_handle text) returns boolean language sql immutable as $$
  select lower(p_handle) = any (array[
    'admin', 'api', 'p', 'pages', 'my-page', 'web3toys', 'web3_toys', 'toys', 'support', 'help', 'team', 'official', 'settings', 'login', 'logout', 'signup',
    'about', 'academy', 'advertise', 'assets', 'book-a-call', 'books', 'builder', 'contact', 'crypto-in-5', 'data', 'dead-projects', 'docs', 'dont-lose-money',
    'earn-small', 'getting-started', 'giveaway-rules', 'hall-of-fame', 'images', 'invest-100', 'js', 'launch-your-toy', 'leaderboard', 'marketing', 'privacy', 'progress',
    'quizzes', 'real-toys', 'refunds', 'scam', 'simulator', 'soon', 'styles', 'supabase', 'terms', 'test-your-product', 'testers', 'tests', 'token-split',
    'tools', 'verify', 'web3-hacks', 'web3-roles', 'work-with-us', 'buildwithaki', 'claim', 'pro', 'ledger-dash', 'chain-brawl'])
$$;
