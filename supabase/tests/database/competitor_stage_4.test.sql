-- Competitor features stage 4: customers' birthdays (day and month only, no year) on whatsapp_contacts, valid dates
-- only, and only the shop's owner can read or change them.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('4a111111-1111-1111-1111-111111111111', 's4-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('4b222222-2222-2222-2222-222222222222', 's4-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('4aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '4a111111-1111-1111-1111-111111111111', 'S4 A Kirana', 'grocery', now()),
  ('4bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '4b222222-2222-2222-2222-222222222222', 'S4 B Mobiles', 'mobile_shop', now());
insert into public.whatsapp_contacts (id, business_id, owner_id, phone_e164, name, opt_in_source) values
  ('4c000000-0000-0000-0000-000000000001', '4aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '4a111111-1111-1111-1111-111111111111', '+919876500001', 'Ramesh', 'in_person'),
  ('4c000000-0000-0000-0000-000000000002', '4bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '4b222222-2222-2222-2222-222222222222', '+919876500002', 'Suresh', 'whatsapp_message');

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
select ok(exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'birthday_month'),
  'a customer has a birthday month');
select ok(exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'birthday_day'),
  'a customer has a birthday day');
select ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name like 'birth%year%'),
  'no birth year is kept (owner''s decision)');
select is((select data_type from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'birthday_month'),
  'smallint', 'the month is a small number');
select ok((select relrowsecurity from pg_class where oid = 'public.whatsapp_contacts'::regclass), 'customers keep row-level security');

-- ---------------------------------------------------------------------------
-- The owner saves a birthday; only real dates
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "4a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ update public.whatsapp_contacts set birthday_month = 8, birthday_day = 15 where id = '4c000000-0000-0000-0000-000000000001' $$,
  'the owner can save a customer''s birthday');
select is((select birthday_month * 100 + birthday_day from public.whatsapp_contacts where id = '4c000000-0000-0000-0000-000000000001'), 815,
  'the birthday is saved');
select lives_ok($$ update public.whatsapp_contacts set birthday_month = 2, birthday_day = 29 where id = '4c000000-0000-0000-0000-000000000001' $$,
  '29 February is a real birthday');
select throws_ok($$ update public.whatsapp_contacts set birthday_month = 2, birthday_day = 30 where id = '4c000000-0000-0000-0000-000000000001' $$,
  '23514', null, '30 February is not a date');
select throws_ok($$ update public.whatsapp_contacts set birthday_month = 4, birthday_day = 31 where id = '4c000000-0000-0000-0000-000000000001' $$,
  '23514', null, '31 April is not a date');
select throws_ok($$ update public.whatsapp_contacts set birthday_month = 13, birthday_day = 1 where id = '4c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'there are 12 months');
select throws_ok($$ update public.whatsapp_contacts set birthday_month = 5, birthday_day = 0 where id = '4c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a day starts at 1');
select throws_ok($$ update public.whatsapp_contacts set birthday_month = 5, birthday_day = null where id = '4c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a birthday needs both the day and the month');
select lives_ok($$ update public.whatsapp_contacts set birthday_month = null, birthday_day = null where id = '4c000000-0000-0000-0000-000000000001' $$,
  'the owner can remove a birthday');

-- ---------------------------------------------------------------------------
-- Another owner can neither see nor change them
-- ---------------------------------------------------------------------------
update public.whatsapp_contacts set birthday_month = 8, birthday_day = 15 where id = '4c000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claims', '{"sub": "4b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.whatsapp_contacts where id = '4c000000-0000-0000-0000-000000000001'), 0,
  'another owner cannot see this shop''s customers or their birthdays');
update public.whatsapp_contacts set birthday_month = 1, birthday_day = 1 where id = '4c000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claims', '{"sub": "4a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select birthday_month * 100 + birthday_day from public.whatsapp_contacts where id = '4c000000-0000-0000-0000-000000000001'), 815,
  'another owner cannot change a birthday');

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select birthday_month from public.whatsapp_contacts $$, '42501', null, 'visitors cannot read customers');
reset role;
select is((select count(*)::int from public.whatsapp_contacts where birthday_month is not null and owner_id = '4b222222-2222-2222-2222-222222222222'), 0,
  'the other shop''s customer was not touched');

select * from finish();
rollback;
