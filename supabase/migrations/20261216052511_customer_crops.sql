-- Competitor features stage 29 (owner's report 2026-12-15, features 26 "शेतकरी यादी + पीक + लागवड तारीख" and 27
-- "पिकाच्या अवस्थेनुसार शेतकऱ्याला reminder"; owner's choice 2026-12-16).
--
-- 1. customer_crops: which crop a customer of "माझे ग्राहक" grows and the India-time day it was sown or planted, as
--    the owner noted it. Only a crop from the fixed list and a date: no area, no field, no yield, no money.
-- 2. crop_reminder_steps: the shop's own reminder plan — per crop, after how many days which line goes to the farmer.
--    The line is the owner's own words; the app ships no farming advice. Reminders are sent one farmer at a time from
--    the owner's own WhatsApp (wa.me); nothing here sends anything.
--
-- Both tables are the owner's only (row-level security, owner policies). Limits mirror lib/config/crops.ts.

-- A crop belongs to a customer of the same owner: the pair (id, owner_id) is what customer_crops points at.
alter table public.whatsapp_contacts add constraint whatsapp_contacts_id_owner_key unique (id, owner_id);

-- ---------------------------------------------------------------------------
-- Customers' crops
-- ---------------------------------------------------------------------------
create table public.customer_crops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contact_id uuid not null,
  crop text not null check (crop in ('cotton', 'soybean', 'tur', 'sugarcane', 'onion', 'wheat', 'gram', 'jowar', 'bajra', 'maize', 'rice', 'moong', 'urad', 'groundnut', 'sunflower', 'tomato', 'chilli', 'vegetables', 'pomegranate', 'grapes', 'banana', 'citrus', 'mango', 'turmeric', 'other')),
  sown_on date not null check (sown_on >= date '2020-01-01'),
  created_at timestamptz not null default now(),
  constraint customer_crops_contact_owner_fkey
    foreign key (contact_id, owner_id) references public.whatsapp_contacts (id, owner_id) on delete cascade,
  constraint customer_crops_unique unique (contact_id, crop, sown_on)
);
create index customer_crops_owner_idx on public.customer_crops (owner_id);
create index customer_crops_contact_owner_idx on public.customer_crops (contact_id, owner_id);

comment on table public.customer_crops is
  'A crop a customer grows and the India-time day it was sown or planted, noted by the shop owner (competitor features stage 29).';

-- Never after today in India (a check constraint cannot use the clock).
create function public.customer_crops_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sown_on > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'A sowing day cannot be after today' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.customer_crops_guard() from public, anon, authenticated;
create trigger customer_crops_guard
  before insert on public.customer_crops
  for each row execute function public.customer_crops_guard();

-- At most 5 crops per customer, checked once per statement after it (exact even when several rows are added at once).
create function public.customer_crops_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
       select 1 from (select distinct n.contact_id from new_rows n) as c
       where (select count(*) from public.customer_crops k where k.contact_id = c.contact_id) > 5
     ) then
    raise exception 'A customer can have at most 5 crops' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke execute on function public.customer_crops_limit() from public, anon, authenticated;
create trigger customer_crops_limit
  after insert on public.customer_crops
  referencing new table as new_rows
  for each statement execute function public.customer_crops_limit();

-- ---------------------------------------------------------------------------
-- The shop's reminder plan
-- ---------------------------------------------------------------------------
create table public.crop_reminder_steps (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  crop text not null check (crop in ('cotton', 'soybean', 'tur', 'sugarcane', 'onion', 'wheat', 'gram', 'jowar', 'bajra', 'maize', 'rice', 'moong', 'urad', 'groundnut', 'sunflower', 'tomato', 'chilli', 'vegetables', 'pomegranate', 'grapes', 'banana', 'citrus', 'mango', 'turmeric', 'other')),
  day_after smallint not null check (day_after between 1 and 365),
  -- The owner's own words (never written by AI), one line.
  message text not null check (char_length(message) between 3 and 200 and message = btrim(message) and message !~ '[\r\n]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crop_reminder_steps_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint crop_reminder_steps_unique unique (business_id, crop, day_after)
);
create index crop_reminder_steps_owner_idx on public.crop_reminder_steps (owner_id);
create index crop_reminder_steps_business_owner_idx on public.crop_reminder_steps (business_id, owner_id);

comment on table public.crop_reminder_steps is
  'A shop''s own crop reminder plan: after how many days from sowing which line of the owner''s goes to the farmer (competitor features stage 29).';

create trigger crop_reminder_steps_touch before update on public.crop_reminder_steps
  for each row execute function public.publishing_touch();

-- At most 12 reminders per crop in a shop's plan, checked once per statement after it.
create function public.crop_reminder_steps_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
       select 1 from (select distinct n.business_id, n.crop from new_rows n) as p
       where (
         select count(*) from public.crop_reminder_steps s where s.business_id = p.business_id and s.crop = p.crop
       ) > 12
     ) then
    raise exception 'A crop can have at most 12 reminders' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke execute on function public.crop_reminder_steps_limit() from public, anon, authenticated;
create trigger crop_reminder_steps_limit_insert
  after insert on public.crop_reminder_steps
  referencing new table as new_rows
  for each statement execute function public.crop_reminder_steps_limit();
create trigger crop_reminder_steps_limit_update
  after update on public.crop_reminder_steps
  referencing new table as new_rows
  for each statement execute function public.crop_reminder_steps_limit();

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------
revoke all on public.customer_crops, public.crop_reminder_steps from anon, authenticated;
-- A crop is added or removed, never changed (change = remove and add again).
grant select, insert, delete on public.customer_crops to authenticated;
grant select, insert, update, delete on public.crop_reminder_steps to authenticated;

alter table public.customer_crops enable row level security;
alter table public.crop_reminder_steps enable row level security;

create policy "Owners read their customers' crops" on public.customer_crops
  for select to authenticated using ((select auth.uid()) = owner_id);
-- The foreign key (contact_id, owner_id) makes sure the customer is the owner's own.
create policy "Owners add crops to their customers" on public.customer_crops
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owners remove their customers' crops" on public.customer_crops
  for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "Owners read their crop reminder plan" on public.crop_reminder_steps
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners add to their crop reminder plan" on public.crop_reminder_steps
  for insert to authenticated with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))
  );
create policy "Owners change their crop reminder plan" on public.crop_reminder_steps
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))
  );
create policy "Owners remove from their crop reminder plan" on public.crop_reminder_steps
  for delete to authenticated using ((select auth.uid()) = owner_id);
