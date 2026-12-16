-- Competitor features stage 32 (owner's report "DukaanSathi + Synqora: अंतिम अहवाल", feature 11 "जत्रा, उत्सवानुसार
-- offer सूचना"; owner's choice "a b c d", 2026-12-16): the shop's own local fairs and festivals (जत्रा, यात्रा, उत्सव,
-- आठवडी बाजार …) that the national festival calendar does not know. The owner notes the name in their own words and
-- the days; from 7 days before until the last day the app offers to prepare an offer picture and message, sent one
-- customer at a time from the owner's own WhatsApp. Nothing is sent by the app.
--
-- Limits mirrored in lib/config/local-events.ts (config-sync test): name 2–40 letters on one line, at most 15 days
-- long, noted only while it is not over and at most 366 days ahead (India time), at most 20 not-yet-over events per
-- shop. An event is added or removed, never changed (change = remove and note again).

create table public.local_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The owner's own words, one line, spaces tidied.
  name text not null check (
    char_length(name) between 2 and 40 and name = btrim(name) and name !~ '\s{2,}' and name !~ '[\r\n\t]'
  ),
  starts_on date not null check (starts_on >= date '2020-01-01'),
  ends_on date not null,
  created_at timestamptz not null default now(),
  constraint local_events_days_check check (ends_on >= starts_on and ends_on - starts_on <= 14),
  constraint local_events_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint local_events_unique unique (business_id, name, starts_on)
);
create index local_events_owner_idx on public.local_events (owner_id);
create index local_events_business_owner_idx on public.local_events (business_id, owner_id);

comment on table public.local_events is
  'A shop''s own local fairs and festivals (जत्रा, उत्सव) with their days, noted by the owner for offers (competitor features stage 32).';

-- Noted only while it is not over and not more than a year ahead, India time (a check constraint cannot use the clock).
create function public.local_events_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if new.ends_on < today then
    raise exception 'A local event that is over cannot be noted' using errcode = '23514';
  end if;
  if new.starts_on > today + 366 then
    raise exception 'A local event can be noted at most 366 days ahead' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.local_events_guard() from public, anon, authenticated;
create trigger local_events_guard
  before insert on public.local_events
  for each row execute function public.local_events_guard();

-- At most 20 events that are not over yet per shop, checked once per statement after it.
create function public.local_events_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
       select 1 from (select distinct n.business_id from new_rows n) as b
       where (
         select count(*) from public.local_events e
         where e.business_id = b.business_id and e.ends_on >= (now() at time zone 'Asia/Kolkata')::date
       ) > 20
     ) then
    raise exception 'A shop can have at most 20 local events ahead' using errcode = '23514';
  end if;
  return null;
end;
$$;
revoke execute on function public.local_events_limit() from public, anon, authenticated;
create trigger local_events_limit
  after insert on public.local_events
  referencing new table as new_rows
  for each statement execute function public.local_events_limit();

-- ---------------------------------------------------------------------------
-- Privileges and row-level security
-- ---------------------------------------------------------------------------
revoke all on public.local_events from anon, authenticated;
grant select, insert, delete on public.local_events to authenticated;

alter table public.local_events enable row level security;

create policy "Owners read their local events" on public.local_events
  for select to authenticated using ((select auth.uid()) = owner_id);
-- The foreign key (business_id, owner_id) makes sure the shop is the owner's own.
create policy "Owners note local events" on public.local_events
  for insert to authenticated with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))
  );
create policy "Owners remove their local events" on public.local_events
  for delete to authenticated using ((select auth.uid()) = owner_id);
