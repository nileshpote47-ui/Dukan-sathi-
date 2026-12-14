-- Competitor features stage 16 (owner's choice 2026-12-14): "Website ला किती लोक आले" — how many people opened the
-- shop's website, shown only to its owner (today, the last 7 days, this month).
--
-- Only ONE NUMBER PER SHOP PER INDIA-TIME DAY is stored. Nothing about the visitor is kept: no network address, no
-- phone, no browser details, no cookie. The visitor's own browser remembers only the date it was last counted, so a
-- phone is counted once a day (components/site/visit-counter.tsx); the owner's own phone is not counted once they open
-- the website from the app.
--
-- A visit is added only by website_count_visit(slug) (anyone may call it: the visitor is not signed in), only for a
-- website that is PUBLISHED and within its paid year (the same rule as public_shop_website()), at most
-- WEBSITE_VISITS_DAY_CAP (5000) a day per shop so a script cannot inflate the number without limit
-- (lib/config/website-visits.ts mirrors the cap; a unit test keeps both the same). Rows older than about 13 months
-- are removed. Owners can read their own rows and cannot write any.

create table public.shop_website_visits (
  business_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- India-time calendar day.
  day date not null,
  visits integer not null default 0 check (visits between 0 and 5000),

  primary key (business_id, day),
  constraint shop_website_visits_business_owner_fkey
    foreign key (business_id, owner_id) references public.businesses (id, owner_id) on delete cascade
);
comment on table public.shop_website_visits is
  'How many times a shop website was opened per India-time day (one phone once a day). Only the number is stored: nothing about the visitor. Written only by website_count_visit().';

create index shop_website_visits_owner_idx on public.shop_website_visits (owner_id);
create index shop_website_visits_business_owner_idx on public.shop_website_visits (business_id, owner_id);

revoke all on public.shop_website_visits from anon, authenticated;
grant select on public.shop_website_visits to authenticated;

alter table public.shop_website_visits enable row level security;
create policy "Owners read their website visits" on public.shop_website_visits
  for select to authenticated using (owner_id = (select auth.uid()));

-- Adds one visit to today's number of a website that is open to visitors. Returns true when it was counted; false for
-- an unknown, draft, closed or expired website, or when today's cap is reached. Never reveals anything about the shop.
create or replace function public.website_count_visit(p_slug text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_owner uuid;
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_visits integer;
begin
  if p_slug is null or char_length(p_slug) > 64 then
    return false;
  end if;

  select w.business_id, w.owner_id into v_business, v_owner
    from public.shop_websites w
   where w.slug = lower(trim(p_slug))
     and w.status = 'PUBLISHED'
     and (w.paid_until is null or w.paid_until > now());
  if v_business is null then
    return false;
  end if;

  insert into public.shop_website_visits as v (business_id, owner_id, day, visits)
  values (v_business, v_owner, v_day, 1)
  on conflict (business_id, day) do update set visits = v.visits + 1 where v.visits < 5000
  returning v.visits into v_visits;

  if v_visits is null then
    return false;
  end if;
  -- Keep the table small: on the first visit of a day, drop days older than about 13 months.
  if v_visits = 1 then
    delete from public.shop_website_visits where business_id = v_business and day < v_day - 400;
  end if;
  return true;
end;
$$;

revoke execute on function public.website_count_visit(text) from public;
grant execute on function public.website_count_visit(text) to anon, authenticated;
