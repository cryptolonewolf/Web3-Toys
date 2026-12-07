-- web3.toys: the log for the Zealy "claim your web3.toys page" quest.
-- Paste into Supabase: SQL Editor, New query, Run. Safe to run again.
-- Needs 019_pages.sql first.
--
--   - zealy_claims: one row for every call Zealy makes to
--     /api/zealy/page-claimed (api/zealy/page-claimed.js), with the Zealy
--     user id, the X account, the page found and the result:
--       verified    page claimed, published, with a photo and a bio
--       unfinished  page claimed but not published, or no photo or bio
--       no_page     no claimed page for this X account
--       no_x        no X account connected on Zealy
--       bad_key     the X-Api-Key header did not match (not from Zealy)
--       error       the database could not be reached in time
--   - Only the server (service key) writes rows. Admins can read them.
--   - zealy_verified: one row per Zealy player who passed, with their first
--     pass time: the list to grant FOUNDER90 from.

create table if not exists public.zealy_claims (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  zealy_user_id text,
  community_id text,
  subdomain text,
  quest_id text,
  request_id text,
  x_id text,
  x_username text,
  result text not null check (result in ('verified', 'unfinished', 'no_page', 'no_x', 'bad_key', 'error')),
  page_id uuid references public.pages (id) on delete set null,
  page_handle text
);

create index if not exists zealy_claims_time on public.zealy_claims (created_at desc);
create index if not exists zealy_claims_user on public.zealy_claims (zealy_user_id);

alter table public.zealy_claims enable row level security;
drop policy if exists "admins read zealy claims" on public.zealy_claims;
create policy "admins read zealy claims" on public.zealy_claims for select using (public.is_admin());
revoke insert, update, delete on public.zealy_claims from anon, authenticated;

create or replace view public.zealy_verified with (security_invoker = true) as
  select distinct on (zealy_user_id)
    zealy_user_id, x_id, x_username, page_handle, created_at as verified_at
  from public.zealy_claims
  where result = 'verified' and zealy_user_id is not null
  order by zealy_user_id, created_at;
