-- Competitor features stage 8: comparing the shop with nearby shops on Google. The shop's own Google place is kept as
-- an ID only (format check); every Google search is claimed first in nearby_checks by nearby_begin() (server secret +
-- the signed-in owner): finding the shop at most 10 times a day, the comparison once per India-time calendar month and
-- only after the shop was chosen; nearby_release() gives a search back only to its owner and only within 10 minutes.
-- Owners can read their own rows and cannot write any.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(28);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('8a111111-1111-1111-1111-111111111111', 'near-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('8b222222-2222-2222-2222-222222222222', 'near-b@test.local', now(), 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '8a111111-1111-1111-1111-111111111111', 'Near A Kirana', 'grocery', now()),
  ('8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '8b222222-2222-2222-2222-222222222222', 'Near B Mobiles', 'mobile_shop', now());

create temp table secret as select decrypted_secret as v from vault.decrypted_secrets where name = 'publishing_server_secret';
grant select on secret to anon, authenticated;
create temp table claimed (label text primary key, id uuid);
grant select, insert on claimed to authenticated;

-- ---------------------------------------------------------------------------
-- Column, table, privileges
-- ---------------------------------------------------------------------------
select ok(exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'businesses' and column_name = 'google_place_id'),
  'the shop keeps its Google place ID');
select throws_ok($$ update public.businesses set google_place_id = 'not a place id!' where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a place ID must look like one');
select ok((select relrowsecurity from pg_class where oid = 'public.nearby_checks'::regclass), 'Google searches have row-level security');
select ok(exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'nearby_checks' and indexname = 'nearby_checks_business_owner_idx'),
  'the shop link of a search has its own index');
select ok(not has_table_privilege('authenticated', 'public.nearby_checks', 'INSERT'), 'owners cannot add searches');
select ok(not has_table_privilege('authenticated', 'public.nearby_checks', 'DELETE'), 'owners cannot remove searches');
select ok(not has_table_privilege('authenticated', 'public.nearby_checks', 'UPDATE'), 'owners cannot change searches');
select ok(not has_function_privilege('anon', 'public.nearby_begin(text, text)', 'EXECUTE'), 'visitors cannot claim a search');
select ok(not has_function_privilege('anon', 'public.nearby_release(text, uuid)', 'EXECUTE'), 'visitors cannot give a search back');

-- ---------------------------------------------------------------------------
-- Owner A
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "8a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select throws_ok($$ select public.nearby_begin('wrong-secret-wrong-secret-wrong-secret-00', 'find') $$,
  '42501', null, 'an owner without the server secret cannot claim a search');
select throws_ok($$ select public.nearby_begin((select v from secret), 'everything') $$,
  '22023', null, 'only "find" and "compare" exist');
select throws_ok($$ select public.nearby_begin((select v from secret), 'compare') $$,
  'P0002', null, 'no comparison before the owner chose their shop');

-- Ten finds a day, then "tomorrow".
insert into claimed select 'find-1', (public.nearby_begin((select v from secret), 'find') ->> 'id')::uuid;
select ok((select id from claimed where label = 'find-1') is not null, 'the first find is claimed');
select is((select count(*)::int from (select public.nearby_begin((select v from secret), 'find') from generate_series(2, 10)) s), 9,
  'nine more finds today');
select is((public.nearby_begin((select v from secret), 'find') ->> 'reason'), 'day', 'the eleventh find today is refused');
select is((public.nearby_begin((select v from secret), 'find') ->> 'next_at')::timestamptz,
  (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata',
  'finding works again at midnight India time');
select is((select count(*)::int from public.nearby_checks where kind = 'find'), 10, 'the owner sees their ten finds');

-- A find Google could not answer is given back.
select lives_ok($$ select public.nearby_release((select v from secret), (select id from claimed where label = 'find-1')) $$,
  'the server gives a failed find back');
select is((select count(*)::int from public.nearby_checks where kind = 'find'), 9, 'one find was given back');
select ok((public.nearby_begin((select v from secret), 'find') ->> 'ok')::boolean, 'so one more find works today');

-- The shop is chosen; the comparison works once this month.
update public.businesses set google_place_id = 'ChIJ8aTestPlaceId_0123456789' where owner_id = '8a111111-1111-1111-1111-111111111111';
insert into claimed select 'compare-1', (public.nearby_begin((select v from secret), 'compare') ->> 'id')::uuid;
select ok((select id from claimed where label = 'compare-1') is not null, 'the comparison works once the shop is chosen');
select is((public.nearby_begin((select v from secret), 'compare') ->> 'reason'), 'month', 'a second comparison this month is refused');
select is((public.nearby_begin((select v from secret), 'compare') ->> 'next_at')::timestamptz,
  (date_trunc('month', now() at time zone 'Asia/Kolkata') + interval '1 month') at time zone 'Asia/Kolkata',
  'the next comparison is on the 1st of next month, India time');

-- ---------------------------------------------------------------------------
-- Owner B cannot see or give back A's searches
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "8b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.nearby_checks), 0, 'another owner sees none of these searches');
select lives_ok($$ select public.nearby_release((select v from secret), (select id from claimed where label = 'compare-1')) $$,
  'giving back someone else''s search does nothing');

-- ---------------------------------------------------------------------------
-- Old searches
-- ---------------------------------------------------------------------------
reset role;
select is((select count(*)::int from public.nearby_checks where id = (select id from claimed where label = 'compare-1')), 1,
  'A''s comparison is still counted');

-- Searches older than 10 minutes are never given back; last month's comparison does not count this month.
update public.nearby_checks set checked_at = (date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') - interval '1 day'
 where id = (select id from claimed where label = 'compare-1');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "8a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select public.nearby_release((select v from secret), (select id from claimed where label = 'compare-1'));
select is((select count(*)::int from public.nearby_checks where id = (select id from claimed where label = 'compare-1')), 1,
  'an old search is never given back');
select ok((public.nearby_begin((select v from secret), 'compare') ->> 'ok')::boolean, 'last month''s comparison does not count this month');

select * from finish();
rollback;
