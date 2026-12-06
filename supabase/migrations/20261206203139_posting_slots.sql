-- Dashboard redesign (owner's request 2026-12-06): recurring weekly posting slots, e.g. "every Monday 7 PM".
-- The calendar week view shows each slot as free or taken, and the publish sheet's "Next free slot" picks the
-- next slot with no post yet. A slot never posts anything by itself: it is only a time the owner chose.

create table public.posting_slots (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- ISO weekday in India time: 1 = Monday … 7 = Sunday.
  weekday smallint not null check (weekday between 1 and 7),
  -- India time of day, whole minutes.
  slot_time time(0) not null check (extract(second from slot_time) = 0),
  created_at timestamptz not null default now(),
  constraint posting_slots_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade,
  constraint posting_slots_once unique (business_id, weekday, slot_time)
);
create index posting_slots_owner_id_idx on public.posting_slots (owner_id);
comment on table public.posting_slots is 'Weekly posting times chosen by the owner (India time). Shown in the calendar and used by "Next free slot"; never publishes by itself.';

-- At most 21 slots per shop (three a day): enough for any shop, and no unbounded rows from the API.
create or replace function public.posting_slots_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.posting_slots s where s.business_id = new.business_id) >= 21 then
    raise exception 'posting slot limit reached' using errcode = 'P0001', hint = 'posting_slots_limit';
  end if;
  return new;
end;
$$;
revoke execute on function public.posting_slots_limit() from public, anon, authenticated;

create trigger posting_slots_limit
  before insert on public.posting_slots
  for each row execute function public.posting_slots_limit();

-- Slots are added and removed, never edited (no update policy).
alter table public.posting_slots enable row level security;
create policy "Owners read their posting slots" on public.posting_slots
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owners add posting slots for their business" on public.posting_slots
  for insert to authenticated with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid()))
  );
create policy "Owners remove their posting slots" on public.posting_slots
  for delete to authenticated using ((select auth.uid()) = owner_id);

revoke all on table public.posting_slots from anon;
revoke update on table public.posting_slots from authenticated;
