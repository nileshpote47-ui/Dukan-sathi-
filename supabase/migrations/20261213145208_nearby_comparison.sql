-- Competitor features, stage 8 (owner's decisions 2026-12-13): comparing the shop with nearby shops on Google.
--
-- The owner finds their own shop on Google once ("हे माझं दुकान"); after that, once a month, the app asks Google
-- (Places API) for the shop's rating and number of reviews and for the same kind of shops within 2 km (5 km when
-- fewer than 3 are found), and shows the list with names, stars and reviews. Everyone gets it (Lite and Pro, every
-- plan); no credits are used.
--
-- Google's terms allow keeping a place ID for good, and nothing else: names, ratings, review counts, addresses and
-- coordinates are fetched fresh for each comparison, shown only in that answer and never stored. So:
--
-- 1. businesses.google_place_id: the shop's own place on Google, chosen by the owner from a Google search.
-- 2. nearby_checks: one row per Google search the server made for a shop, to keep to the owner's limits (each search
--    costs money after Google's free monthly calls): the comparison once per India-time calendar month, and finding
--    the shop on Google at most 10 times a day. The limits live here, not in the app (lib/config/nearby.ts mirrors
--    them; a unit test keeps both the same). Rows are written and given back (when Google failed) only by the
--    functions below, which need the server secret, so an owner cannot reset their own count.

-- ---------------------------------------------------------------------------
-- 1. The shop's own Google place (an ID only)
-- ---------------------------------------------------------------------------

alter table public.businesses
  add column google_place_id text
  constraint businesses_google_place_id_format check (
    google_place_id is null
    or (char_length(google_place_id) between 16 and 512 and google_place_id ~ '^[A-Za-z0-9_-]+$'));
comment on column public.businesses.google_place_id is
  'The shop''s own place on Google (Places API place ID), chosen by the owner. Google allows keeping place IDs; nothing else from Google is stored.';

-- ---------------------------------------------------------------------------
-- 2. Google searches made for a shop (for the limits)
-- ---------------------------------------------------------------------------

create table public.nearby_checks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- find: looking for the shop itself on Google; compare: the monthly comparison with nearby shops.
  kind text not null check (kind in ('find', 'compare')),
  checked_at timestamptz not null default now(),

  constraint nearby_checks_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);
comment on table public.nearby_checks is
  'One row per Google search made for a shop (find the shop, monthly comparison), to keep to the limits. No Google data is stored. Written only by nearby_begin() / nearby_release().';

create index nearby_checks_business_idx on public.nearby_checks (business_id, kind, checked_at);
create index nearby_checks_owner_idx on public.nearby_checks (owner_id);

revoke all on public.nearby_checks from anon, authenticated;
-- Owners may see when their shop was last compared ("next check on 1 January"); they cannot write.
grant select on public.nearby_checks to authenticated;

alter table public.nearby_checks enable row level security;
create policy "Owners read their nearby checks" on public.nearby_checks
  for select to authenticated using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 3. Server functions (server secret + the signed-in owner)
-- ---------------------------------------------------------------------------

-- Claims one Google search for the signed-in owner's shop, before the server makes it.
--   find:    at most 10 per India-time day.
--   compare: once per India-time calendar month, and only after the owner chose their shop.
-- Returns {ok: true, id} or {ok: false, reason: 'day' | 'month', next_at}.
create or replace function public.nearby_begin(p_secret text, p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_business uuid;
  v_place text;
  v_local timestamp := now() at time zone 'Asia/Kolkata';
  v_day_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
  v_month_start timestamptz := (date_trunc('month', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata';
  v_count integer;
  v_id uuid;
begin
  perform public.publishing_assert_server(p_secret);
  if v_uid is null then
    raise exception 'nearby:unauthenticated' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('find', 'compare') then
    raise exception 'nearby:invalid' using errcode = '22023';
  end if;

  select id, google_place_id into v_business, v_place from public.businesses where owner_id = v_uid;
  if v_business is null then
    raise exception 'nearby:no_business' using errcode = '42501';
  end if;
  if p_kind = 'compare' and v_place is null then
    raise exception 'nearby:no_place' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtext('nearby_checks:' || v_business::text));

  -- Keep the table small: only this month and last month are ever looked at.
  delete from public.nearby_checks where business_id = v_business and checked_at < v_month_start - interval '40 days';

  if p_kind = 'compare' then
    select count(*) into v_count from public.nearby_checks
     where business_id = v_business and kind = 'compare' and checked_at >= v_month_start;
    if v_count >= 1 then
      return jsonb_build_object('ok', false, 'reason', 'month',
        'next_at', (date_trunc('month', v_local) + interval '1 month') at time zone 'Asia/Kolkata');
    end if;
  else
    select count(*) into v_count from public.nearby_checks
     where business_id = v_business and kind = 'find' and checked_at >= v_day_start;
    if v_count >= 10 then
      return jsonb_build_object('ok', false, 'reason', 'day',
        'next_at', (date_trunc('day', v_local) + interval '1 day') at time zone 'Asia/Kolkata');
    end if;
  end if;

  insert into public.nearby_checks (business_id, owner_id, kind) values (v_business, v_uid, p_kind) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- Gives a search back when Google could not answer (only the owner's own, only within 10 minutes).
create or replace function public.nearby_release(p_secret text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.publishing_assert_server(p_secret);
  delete from public.nearby_checks
   where id = p_id and owner_id = auth.uid() and checked_at > now() - interval '10 minutes';
end;
$$;

-- Server-only: they need the server secret and act only on the signed-in owner.
revoke execute on function public.nearby_begin(text, text) from public, anon;
grant execute on function public.nearby_begin(text, text) to authenticated;
revoke execute on function public.nearby_release(text, uuid) from public, anon;
grant execute on function public.nearby_release(text, uuid) to authenticated;
