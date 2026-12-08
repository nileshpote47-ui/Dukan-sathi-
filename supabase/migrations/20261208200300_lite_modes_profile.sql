-- Phase 10, Stage C — Lite and Pro modes, products/services, weekly opening hours.
--
-- * profiles.preferred_mode: the mode the owner last chose with the Lite | Pro switch. Owner-writable on purpose:
--   it is only a preference. Whether the switch is offered at all is decided on the server
--   (lib/modes/mode.ts) from pro_switch_granted_at, a paid plan or a complete setup.
-- * profiles.pro_switch_granted_at: owners who already had posts or a paid plan when Lite was switched on keep
--   Pro (owner's decision 16). Written ONLY by grant_pro_switch_to_active_owners(); owners cannot write it.
-- * businesses.opening_hours_weekly: open/close time per weekday (owner's choice, 2026-12-08). The old free-text
--   opening_hours stays.
-- * business_offerings: the shop's products and services (owner approved the table on 2026-12-08):
--   name, product or service, optional price in the owner's own words, optional photo; at most 50 per shop.
-- Kinds must match lib/config/offerings.ts (tests/unit/config-sync.test.ts).

-- ---------------------------------------------------------------------------
-- profiles: mode preference + the server-only Pro switch grant
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column preferred_mode text check (preferred_mode in ('LITE', 'PRO')),
  add column pro_switch_granted_at timestamptz;

comment on column public.profiles.preferred_mode is 'Mode last chosen with the Lite | Pro switch. A preference only: the server decides whether the switch is offered.';
comment on column public.profiles.pro_switch_granted_at is 'Owner keeps the Lite | Pro switch (had posts or a paid plan when Lite started). Written only by grant_pro_switch_to_active_owners().';

-- Owners may write their own profile, but not the grant (column privileges; RLS still limits rows).
revoke insert, update on public.profiles from authenticated;
grant insert (user_id, full_name, phone, preferred_language, product_update_emails, preferred_mode) on public.profiles to authenticated;
grant update (full_name, phone, preferred_language, product_update_emails, preferred_mode) on public.profiles to authenticated;

-- Gives the switch to every owner who has at least one post or a plan other than Free right now.
-- Run once here, and again (as a migration) right before LITE_MODE is turned on in production, so owners who
-- joined in between keep what they use. Returns how many profiles were granted.
create or replace function public.grant_pro_switch_to_active_owners()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_free uuid := (select id from public.billing_plans where slug = 'free');
  v_count integer;
begin
  update public.profiles p
     set pro_switch_granted_at = now()
   where p.pro_switch_granted_at is null
     and exists (
       select 1 from public.businesses b
        where b.owner_id = p.user_id
          and (
            exists (select 1 from public.content_items c where c.business_id = b.id)
            or public.billing_current_plan_id(b.id) is distinct from v_free
          )
     );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.grant_pro_switch_to_active_owners() from public, anon, authenticated;

select public.grant_pro_switch_to_active_owners();

-- ---------------------------------------------------------------------------
-- businesses: weekly opening hours
-- ---------------------------------------------------------------------------

-- {"mon": {"open": "09:00", "close": "21:00"}, "tue": null, ...}: all seven days, null = closed,
-- 24-hour HH:MM times, closing after opening.
create or replace function public.is_valid_weekly_hours(p_hours jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_day text;
  v_slot jsonb;
begin
  if p_hours is null then
    return true;
  end if;
  if jsonb_typeof(p_hours) <> 'object' then
    return false;
  end if;
  if (select count(*) from jsonb_object_keys(p_hours)) <> 7 then
    return false;
  end if;
  foreach v_day in array array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] loop
    if not p_hours ? v_day then
      return false;
    end if;
    v_slot := p_hours -> v_day;
    if jsonb_typeof(v_slot) = 'null' then
      continue;
    end if;
    if jsonb_typeof(v_slot) <> 'object'
       or (select count(*) from jsonb_object_keys(v_slot)) <> 2
       or coalesce(v_slot ->> 'open', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or coalesce(v_slot ->> 'close', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or (v_slot ->> 'close') <= (v_slot ->> 'open') then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

alter table public.businesses
  add column opening_hours_weekly jsonb check (public.is_valid_weekly_hours(opening_hours_weekly));

comment on column public.businesses.opening_hours_weekly is 'Open/close time per weekday (mon..sun), null day = closed. Checked by is_valid_weekly_hours().';

-- ---------------------------------------------------------------------------
-- business_offerings: products and services
-- ---------------------------------------------------------------------------

create table public.business_offerings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 80),
  kind text not null check (kind in ('PRODUCT', 'SERVICE')),
  -- The owner's own words, e.g. "₹40 / किलो" or "₹150 पासून". Never written by AI.
  price_text text check (char_length(trim(price_text)) between 1 and 40),
  photo_asset_id uuid references public.media_assets (id) on delete set null,
  sort_order integer not null default 0 check (sort_order between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint business_offerings_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);

comment on table public.business_offerings is 'Products and services of a shop (at most 50). Owner-only through RLS.';

create index business_offerings_business_idx on public.business_offerings (business_id, sort_order);
create index business_offerings_owner_idx on public.business_offerings (owner_id);
create index business_offerings_photo_idx on public.business_offerings (photo_asset_id);

create trigger business_offerings_set_updated_at
  before update on public.business_offerings
  for each row execute function public.set_updated_at();

-- At most 50 per shop, and a photo must be one of the owner's own pictures.
create or replace function public.business_offerings_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext('business_offerings:' || new.business_id::text));
    if (select count(*) from public.business_offerings where business_id = new.business_id) >= 50 then
      raise exception 'offerings:limit' using errcode = 'P0001';
    end if;
  end if;
  if new.photo_asset_id is not null
     and (tg_op = 'INSERT' or new.photo_asset_id is distinct from old.photo_asset_id)
     and not exists (
       select 1 from public.media_assets m
        where m.id = new.photo_asset_id and m.owner_id = new.owner_id and m.status = 'READY'
     ) then
    raise exception 'offerings:photo' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.business_offerings_guard() from public, anon, authenticated;

create trigger business_offerings_guard
  before insert or update on public.business_offerings
  for each row execute function public.business_offerings_guard();

revoke all on public.business_offerings from anon, authenticated;
grant select, insert, delete on public.business_offerings to authenticated;
grant update (name, kind, price_text, photo_asset_id, sort_order) on public.business_offerings to authenticated;

alter table public.business_offerings enable row level security;

create policy "Owners can view their offerings"
  on public.business_offerings for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can add offerings to their own shop"
  on public.business_offerings for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can change their offerings"
  on public.business_offerings for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their offerings"
  on public.business_offerings for delete to authenticated
  using ((select auth.uid()) = owner_id);
