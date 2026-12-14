-- Competitor features stage 16: how many people opened a shop's website. One number per shop per India-time day,
-- added only by website_count_visit(slug) (visitors are not signed in), only for a website that is PUBLISHED and
-- within its paid year, at most 5000 a day. Nothing about the visitor is stored. Owners read only their own rows and
-- cannot write any.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(24);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('9a111111-1111-1111-1111-111111111111', 'visits-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9b222222-2222-2222-2222-222222222222', 'visits-b@test.local', now(), 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Visits A Kirana', 'grocery', now()),
  ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '9b222222-2222-2222-2222-222222222222', 'Visits B Mobiles', 'mobile_shop', now());
-- A: open to visitors. B: approved but still a draft.
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'visits-a-kirana', 'PUBLISHED', '{"name": "Visits A"}', now(), now());
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at) values
  ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '9b222222-2222-2222-2222-222222222222', 'visits-b-mobiles', 'DRAFT', '{"name": "Visits B"}', now());

-- ---------------------------------------------------------------------------
-- Table and privileges
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.shop_website_visits'::regclass), 'website visits have row-level security');
select is(
  (select array_agg(column_name::text order by column_name::text) from information_schema.columns
    where table_schema = 'public' and table_name = 'shop_website_visits'),
  array['business_id', 'day', 'owner_id', 'visits'],
  'only the shop, the day and the number are kept (nothing about visitors)'
);
select ok(exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'shop_website_visits' and indexname = 'shop_website_visits_business_owner_idx'),
  'the shop link has its own index');
select ok(not has_table_privilege('anon', 'public.shop_website_visits', 'SELECT'), 'visitors cannot read visit numbers');
select ok(not has_table_privilege('authenticated', 'public.shop_website_visits', 'INSERT'), 'owners cannot add visits');
select ok(not has_table_privilege('authenticated', 'public.shop_website_visits', 'UPDATE'), 'owners cannot change visits');
select ok(not has_table_privilege('authenticated', 'public.shop_website_visits', 'DELETE'), 'owners cannot remove visits');
select ok(has_function_privilege('anon', 'public.website_count_visit(text)', 'EXECUTE'), 'a visitor (not signed in) can be counted');
select ok((select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid = 'public.website_count_visit(text)'::regprocedure),
  'counting runs as the database with a fixed search path');

-- ---------------------------------------------------------------------------
-- Counting (as a visitor)
-- ---------------------------------------------------------------------------
set local role anon;
select is(public.website_count_visit('visits-a-kirana'), true, 'a visit to an open website is counted');
select is(public.website_count_visit('  Visits-A-Kirana '), true, 'the address is matched like the website itself');
select is(public.website_count_visit('visits-b-mobiles'), false, 'a draft website is not counted');
select is(public.website_count_visit('no-such-shop'), false, 'an unknown address is not counted');
select is(public.website_count_visit(null), false, 'no address, no count');
select is(public.website_count_visit(repeat('a', 65)), false, 'a far too long address is not counted');
select throws_ok($$ select * from public.shop_website_visits $$, '42501', null, 'a visitor cannot read the numbers');
reset role;

select is((select visits from public.shop_website_visits where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
            and day = (now() at time zone 'Asia/Kolkata')::date), 2, 'today has two visits, on the India-time day');
select is((select count(*)::int from public.shop_website_visits where business_id = '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0,
  'nothing is kept for the draft website');

-- The daily cap.
update public.shop_website_visits set visits = 5000 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is(public.website_count_visit('visits-a-kirana'), false, 'no more than 5000 a day');
select is((select visits from public.shop_website_visits where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 5000, 'the number stays at the cap');

-- A website whose paid year is over is not counted (visitors see "closed").
update public.shop_website_visits set visits = 3 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.shop_websites set paid_until = now() - interval '1 day' where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is(public.website_count_visit('visits-a-kirana'), false, 'a website past its paid year is not counted');
update public.shop_websites set paid_until = now() + interval '1 year' where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Old days are removed on the first visit of a new day.
delete from public.shop_website_visits;
insert into public.shop_website_visits (business_id, owner_id, day, visits) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', (now() at time zone 'Asia/Kolkata')::date - 500, 4),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', (now() at time zone 'Asia/Kolkata')::date - 20, 7);
select public.website_count_visit('visits-a-kirana');
select is((select array_agg(visits order by day) from public.shop_website_visits where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  array[7, 1], 'days older than about 13 months are removed; recent days stay');

-- ---------------------------------------------------------------------------
-- Owners read only their own numbers
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "9a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select coalesce(sum(visits), 0)::int from public.shop_website_visits), 8, 'owner A sees their own visits');
select set_config('request.jwt.claims', '{"sub": "9b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.shop_website_visits), 0, 'owner B cannot see shop A''s visits');
reset role;

select * from finish();
rollback;
