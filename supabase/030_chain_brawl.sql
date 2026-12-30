-- web3.toys, part 30: Chain Brawl (chain-brawl/).
-- Run it in Supabase, SQL Editor, after 029_ledger_dash.sql. Safe to run again.
--
-- What it adds:
--   1. Player-made armies. Anyone signed in can send one army a day for review.
--      Only armies we approve show in the public roster.
--   2. Recruits: each player belongs to one official army at a time.
--      The roster ranks armies by recruits.
--   3. Wins: a small, rate-limited count, for fun only.
--   4. 'chain-brawl' added to the names a creator page can't take.
-- Approve an army (admin only):  select public.chain_brawl_review('<slug>', 'approved');

-- ---------- 1. Armies ----------
create table if not exists public.chain_brawl_armies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) between 2 and 16 and name ~ '^[A-Za-z0-9 ''-]+$'),
  color text not null check (color in ('#FF6B6B', '#FFD93D', '#FF8FC7', '#2EC4B6', '#3D3750', '#C8F25C')),
  style text not null check (style in ('swarm', 'golem', 'mage', 'speedster')),
  points int[] not null check (array_length(points, 1) = 4 and 1 <= all (points) and 5 >= all (points)
    and points[1] + points[2] + points[3] + points[4] <= 12),
  created_by uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  wins int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists chain_brawl_armies_by on public.chain_brawl_armies (created_by, created_at desc);
alter table public.chain_brawl_armies enable row level security;
drop policy if exists "read own or approved chain brawl armies" on public.chain_brawl_armies;
create policy "read own or approved chain brawl armies" on public.chain_brawl_armies
  for select using (status = 'approved' or auth.uid() = created_by or public.is_admin());

-- ---------- 2. Recruits ----------
create table if not exists public.chain_brawl_recruits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  army_id uuid not null references public.chain_brawl_armies (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_win_at timestamptz,
  wins_today int not null default 0,
  wins_day date
);
create index if not exists chain_brawl_recruits_army on public.chain_brawl_recruits (army_id);
alter table public.chain_brawl_recruits enable row level security;
drop policy if exists "read own chain brawl recruit" on public.chain_brawl_recruits;
create policy "read own chain brawl recruit" on public.chain_brawl_recruits for select using (auth.uid() = user_id or public.is_admin());

-- Send an army for review. One a day per player. The maker joins it.
create or replace function public.chain_brawl_submit(p_name text, p_color text, p_style text, p_points int[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  base text;
  s text;
  n int := 0;
  aid uuid;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  perform pg_advisory_xact_lock(hashtext('cbrawl:' || uid::text));
  if exists (select 1 from public.chain_brawl_armies where created_by = uid and created_at > now() - interval '1 day') then
    raise exception 'You can send one army a day.';
  end if;
  if clean ~* '(seed|phrase|mnemonic|private|secret|passw|wallet|send|airdrop|claim|giveaway|free|bonus|reward|http|www|admin|support|official|web3 ?toys)' then
    raise exception 'Please pick another name.';
  end if;
  base := trim(both '-' from regexp_replace(lower(clean), '[^a-z0-9]+', '-', 'g'));
  if char_length(base) < 2 then base := 'army'; end if;
  base := left(base, 32);
  s := base;
  while exists (select 1 from public.chain_brawl_armies where slug = s) loop
    n := n + 1;
    s := base || '-' || n;
  end loop;
  insert into public.chain_brawl_armies (slug, name, color, style, points, created_by)
  values (s, clean, p_color, p_style, p_points, uid) returning id into aid;
  insert into public.chain_brawl_recruits (user_id, army_id) values (uid, aid)
  on conflict (user_id) do update set army_id = excluded.army_id, joined_at = now();
  return jsonb_build_object('slug', s, 'status', 'pending');
end; $$;
revoke all on function public.chain_brawl_submit(text, text, text, int[]) from public, anon;
grant execute on function public.chain_brawl_submit(text, text, text, int[]) to authenticated;

-- Join an official army (or your own, while it waits for review).
create or replace function public.chain_brawl_join(p_slug text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  aid uuid;
begin
  if uid is null then raise exception 'Log in first.'; end if;
  select id into aid from public.chain_brawl_armies where slug = p_slug and (status = 'approved' or created_by = uid);
  if aid is null then return false; end if;
  insert into public.chain_brawl_recruits (user_id, army_id) values (uid, aid)
  on conflict (user_id) do update set army_id = excluded.army_id, joined_at = now()
  where public.chain_brawl_recruits.army_id <> excluded.army_id;
  return true;
end; $$;
revoke all on function public.chain_brawl_join(text) from public, anon;
grant execute on function public.chain_brawl_join(text) to authenticated;

-- A conquest win for the army you belong to. For fun: at most 20 a day,
-- and not more than one every 90 seconds (a round takes longer than that).
create or replace function public.chain_brawl_win(p_slug text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  r public.chain_brawl_recruits;
  aid uuid;
begin
  if uid is null then return false; end if;
  select id into aid from public.chain_brawl_armies where slug = p_slug and status = 'approved';
  if aid is null then return false; end if;
  select * into r from public.chain_brawl_recruits where user_id = uid for update;
  if r.user_id is null or r.army_id <> aid then return false; end if;
  if r.last_win_at is not null and r.last_win_at > now() - interval '90 seconds' then return false; end if;
  if r.wins_day = current_date and r.wins_today >= 20 then return false; end if;
  update public.chain_brawl_recruits
     set last_win_at = now(),
         wins_today = case when wins_day = current_date then wins_today + 1 else 1 end,
         wins_day = current_date
   where user_id = uid;
  update public.chain_brawl_armies set wins = wins + 1 where id = aid;
  return true;
end; $$;
revoke all on function public.chain_brawl_win(text) from public, anon;
grant execute on function public.chain_brawl_win(text) to authenticated;

-- ---------- 3. Roster (public) ----------
create or replace function public.chain_brawl_roster()
returns table (slug text, name text, color text, style text, points int[], recruits bigint, wins int)
language sql stable security definer set search_path = '' as $$
  select a.slug, a.name, a.color, a.style, a.points,
         (select count(*) from public.chain_brawl_recruits r where r.army_id = a.id) as recruits, a.wins
    from public.chain_brawl_armies a
   where a.status = 'approved'
   order by recruits desc, a.wins desc, a.created_at
   limit 50;
$$;
revoke all on function public.chain_brawl_roster() from public;
grant execute on function public.chain_brawl_roster() to anon, authenticated;

create or replace function public.chain_brawl_army(p_slug text)
returns table (slug text, name text, color text, style text, points int[], recruits bigint, wins int)
language sql stable security definer set search_path = '' as $$
  select a.slug, a.name, a.color, a.style, a.points,
         (select count(*) from public.chain_brawl_recruits r where r.army_id = a.id), a.wins
    from public.chain_brawl_armies a
   where a.slug = p_slug and a.status = 'approved';
$$;
revoke all on function public.chain_brawl_army(text) from public;
grant execute on function public.chain_brawl_army(text) to anon, authenticated;

-- ---------- 4. Review (admin only) ----------
create or replace function public.chain_brawl_review(p_slug text, p_status text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'Admins only.'; end if;
  if p_status not in ('approved', 'rejected', 'pending') then raise exception 'Use approved, rejected or pending.'; end if;
  update public.chain_brawl_armies set status = p_status where slug = p_slug;
  return found;
end; $$;
revoke all on function public.chain_brawl_review(text, text) from public, anon;
grant execute on function public.chain_brawl_review(text, text) to authenticated;

-- ---------- 5. Reserved page names (same list as 029_ledger_dash.sql) ----------
create or replace function public.page_reserved(p_handle text) returns boolean language sql immutable as $$
  select lower(p_handle) = any (array[
    'admin', 'api', 'p', 'pages', 'my-page', 'web3toys', 'web3_toys', 'toys', 'support', 'help', 'team', 'official', 'settings', 'login', 'logout', 'signup',
    'about', 'academy', 'advertise', 'assets', 'book-a-call', 'books', 'builder', 'contact', 'crypto-in-5', 'data', 'dead-projects', 'docs', 'dont-lose-money',
    'earn-small', 'getting-started', 'giveaway-rules', 'hall-of-fame', 'images', 'invest-100', 'js', 'launch-your-toy', 'leaderboard', 'marketing', 'privacy', 'progress',
    'quizzes', 'real-toys', 'refunds', 'scam', 'simulator', 'soon', 'styles', 'supabase', 'terms', 'test-your-product', 'testers', 'tests', 'token-split',
    'tools', 'verify', 'web3-hacks', 'web3-roles', 'work-with-us', 'buildwithaki', 'claim', 'pro', 'ledger-dash', 'chain-brawl'])
$$;
