-- Competitor features stage 28: a customer's last visit on whatsapp_contacts — an India-time day noted by the owner,
-- not before 2020 and never after today, and only the shop's owner can read or change it.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(14);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('28a11111-1111-1111-1111-111111111111', 's28-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('28b22222-2222-2222-2222-222222222222', 's28-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('28aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '28a11111-1111-1111-1111-111111111111', 'S28 A Agro', 'agriculture_agro_input', now()),
  ('28bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '28b22222-2222-2222-2222-222222222222', 'S28 B Kirana', 'grocery', now());
insert into public.whatsapp_contacts (id, business_id, owner_id, phone_e164, name, opt_in_source) values
  ('28c00000-0000-0000-0000-000000000001', '28aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '28a11111-1111-1111-1111-111111111111', '+919876528001', 'Ramesh', 'in_person'),
  ('28c00000-0000-0000-0000-000000000002', '28bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '28b22222-2222-2222-2222-222222222222', '+919876528002', 'Suresh', 'whatsapp_message');

-- ---------------------------------------------------------------------------
-- The column and its guards
-- ---------------------------------------------------------------------------
select is((select data_type from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'last_visit_on'),
  'date', 'a customer''s last visit is a day (no time)');
select is((select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'last_visit_on'),
  'YES', 'a last visit is optional');
select is((select last_visit_on from public.whatsapp_contacts where id = '28c00000-0000-0000-0000-000000000001'), null::date,
  'customers start with no visit noted');
select ok(exists (select 1 from pg_trigger where tgrelid = 'public.whatsapp_contacts'::regclass and tgname = 'whatsapp_contacts_last_visit_guard'),
  'the database refuses a last visit after today');
select ok(not has_function_privilege('authenticated', 'public.whatsapp_contacts_last_visit_guard()', 'execute'),
  'owners cannot call the trigger function directly');

-- ---------------------------------------------------------------------------
-- The owner notes, changes and removes a visit; never in the future or before 2020
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "28a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ update public.whatsapp_contacts set last_visit_on = (now() at time zone 'Asia/Kolkata')::date where id = '28c00000-0000-0000-0000-000000000001' $$,
  'the owner can note that a customer came today (India time)');
select is((select last_visit_on from public.whatsapp_contacts where id = '28c00000-0000-0000-0000-000000000001'), (now() at time zone 'Asia/Kolkata')::date,
  'today is saved');
select lives_ok($$ update public.whatsapp_contacts set last_visit_on = date '2026-11-01' where id = '28c00000-0000-0000-0000-000000000001' $$,
  'the owner can note an earlier day');
select throws_ok($$ update public.whatsapp_contacts set last_visit_on = (now() at time zone 'Asia/Kolkata')::date + 1 where id = '28c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a day after today is refused');
select throws_ok($$ update public.whatsapp_contacts set last_visit_on = date '2019-12-31' where id = '28c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a day before 2020 is refused');
select throws_ok($$
  insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, name, opt_in_source, last_visit_on)
  values ('28aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '28a11111-1111-1111-1111-111111111111', '+919876528003', 'Ganesh', 'in_person', (now() at time zone 'Asia/Kolkata')::date + 3)
$$, '23514', null, 'a new customer cannot be added with a future visit');
select lives_ok($$ update public.whatsapp_contacts set last_visit_on = null where id = '28c00000-0000-0000-0000-000000000001' $$,
  'the owner can remove a visit');

-- ---------------------------------------------------------------------------
-- Only the shop's owner
-- ---------------------------------------------------------------------------
update public.whatsapp_contacts set last_visit_on = date '2026-11-01' where id = '28c00000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.whatsapp_contacts where id = '28c00000-0000-0000-0000-000000000002'), 0,
  'another shop''s customers stay hidden');
reset role;
select is((select last_visit_on from public.whatsapp_contacts where id = '28c00000-0000-0000-0000-000000000002'), null::date,
  'another owner cannot note a visit for someone else''s customer');

select * from finish();
rollback;
