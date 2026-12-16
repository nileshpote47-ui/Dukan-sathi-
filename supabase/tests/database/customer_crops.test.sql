-- Competitor features stage 29: farmers' crops (customer_crops) and the shop's crop reminder plan
-- (crop_reminder_steps) — only the shop's owner reads or writes them, a crop belongs to the owner's own customer, no
-- sowing day after today or before 2020, at most 5 crops per customer and 12 reminders per crop, and both go when the
-- customer or the shop goes.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(32);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('29a11111-1111-1111-1111-111111111111', 's29-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('29b22222-2222-2222-2222-222222222222', 's29-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '29a11111-1111-1111-1111-111111111111', 'S29 A Krushi Seva', 'agriculture_agro_input', now()),
  ('29bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '29b22222-2222-2222-2222-222222222222', 'S29 B Krushi', 'agriculture_agro_input', now());
insert into public.whatsapp_contacts (id, business_id, owner_id, phone_e164, name, opt_in_source) values
  ('29c00000-0000-0000-0000-000000000001', '29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '29a11111-1111-1111-1111-111111111111', '+919876529001', 'Ramesh', 'in_person'),
  ('29c00000-0000-0000-0000-000000000003', '29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '29a11111-1111-1111-1111-111111111111', '+919876529003', 'Ganesh', 'in_person'),
  ('29c00000-0000-0000-0000-000000000002', '29bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '29b22222-2222-2222-2222-222222222222', '+919876529002', 'Suresh', 'in_person');
insert into public.customer_crops (id, owner_id, contact_id, crop, sown_on) values
  ('29d00000-0000-0000-0000-000000000002', '29b22222-2222-2222-2222-222222222222', '29c00000-0000-0000-0000-000000000002', 'soybean', date '2026-07-01');
insert into public.crop_reminder_steps (id, business_id, owner_id, crop, day_after, message) values
  ('29e00000-0000-0000-0000-000000000002', '29bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '29b22222-2222-2222-2222-222222222222', 'soybean', 30, 'B shop line');

-- ---------------------------------------------------------------------------
-- Tables, privileges and guards
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.customer_crops'::regclass), 'customer crops have row-level security');
select ok((select relrowsecurity from pg_class where oid = 'public.crop_reminder_steps'::regclass), 'the reminder plan has row-level security');
select ok(has_table_privilege('authenticated', 'public.customer_crops', 'SELECT')
      and has_table_privilege('authenticated', 'public.customer_crops', 'INSERT')
      and has_table_privilege('authenticated', 'public.customer_crops', 'DELETE'), 'owners add, read and remove crops');
select ok(not has_table_privilege('authenticated', 'public.customer_crops', 'UPDATE'), 'a crop is never changed in place');
select ok(not has_table_privilege('anon', 'public.customer_crops', 'SELECT')
      and not has_table_privilege('anon', 'public.crop_reminder_steps', 'SELECT'), 'visitors read nothing');
select ok(not has_function_privilege('authenticated', 'public.customer_crops_guard()', 'execute')
      and not has_function_privilege('authenticated', 'public.customer_crops_limit()', 'execute')
      and not has_function_privilege('authenticated', 'public.crop_reminder_steps_limit()', 'execute'), 'owners cannot call the trigger functions');

-- ---------------------------------------------------------------------------
-- Owner A notes crops for their own customers
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "29a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok($$ insert into public.customer_crops (id, contact_id, crop, sown_on) values
  ('29d00000-0000-0000-0000-000000000001', '29c00000-0000-0000-0000-000000000001', 'cotton', (now() at time zone 'Asia/Kolkata')::date - 45) $$,
  'the owner notes a crop sown 45 days ago');
select is((select owner_id from public.customer_crops where id = '29d00000-0000-0000-0000-000000000001'), '29a11111-1111-1111-1111-111111111111'::uuid,
  'the crop belongs to the signed-in owner');
select lives_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000001', 'tur', (now() at time zone 'Asia/Kolkata')::date) $$, 'a crop sown today is fine');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000001', 'onion', (now() at time zone 'Asia/Kolkata')::date + 1) $$,
  '23514', null, 'a sowing day after today is refused');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000001', 'onion', date '2019-12-31') $$, '23514', null, 'a sowing day before 2020 is refused');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000001', 'coffee', date '2026-06-01') $$, '23514', null, 'only crops from the list');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000001', 'cotton', (now() at time zone 'Asia/Kolkata')::date - 45) $$,
  '23505', null, 'the same crop and day is not noted twice');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000002', 'wheat', date '2026-11-01') $$,
  '23503', null, 'a crop cannot be added to another shop''s customer');
select throws_ok($$ insert into public.customer_crops (owner_id, contact_id, crop, sown_on) values
  ('29b22222-2222-2222-2222-222222222222', '29c00000-0000-0000-0000-000000000002', 'wheat', date '2026-11-01') $$,
  '42501', null, 'nor in another owner''s name');
select throws_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000003', 'wheat', date '2026-11-01'), ('29c00000-0000-0000-0000-000000000003', 'gram', date '2026-11-02'),
  ('29c00000-0000-0000-0000-000000000003', 'onion', date '2026-11-03'), ('29c00000-0000-0000-0000-000000000003', 'maize', date '2026-11-04'),
  ('29c00000-0000-0000-0000-000000000003', 'tomato', date '2026-11-05'), ('29c00000-0000-0000-0000-000000000003', 'chilli', date '2026-11-06') $$,
  '23514', null, 'at most 5 crops per customer, even added at once');
select lives_ok($$ insert into public.customer_crops (contact_id, crop, sown_on) values
  ('29c00000-0000-0000-0000-000000000003', 'wheat', date '2026-11-01'), ('29c00000-0000-0000-0000-000000000003', 'gram', date '2026-11-02'),
  ('29c00000-0000-0000-0000-000000000003', 'onion', date '2026-11-03'), ('29c00000-0000-0000-0000-000000000003', 'maize', date '2026-11-04'),
  ('29c00000-0000-0000-0000-000000000003', 'tomato', date '2026-11-05') $$, 'five crops are fine');
select is((select count(*)::int from public.customer_crops), 7, 'the owner sees only their own crops');

-- ---------------------------------------------------------------------------
-- Owner A's reminder plan
-- ---------------------------------------------------------------------------
select lives_ok($$ insert into public.crop_reminder_steps (id, business_id, crop, day_after, message) values
  ('29e00000-0000-0000-0000-000000000001', '29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cotton', 45, 'Second dose time. Stock is in the shop.') $$,
  'the owner adds a reminder to their plan');
select throws_ok($$ insert into public.crop_reminder_steps (business_id, crop, day_after, message) values
  ('29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cotton', 45, 'Another line') $$, '23505', null, 'one reminder per crop and day');
select throws_ok($$ insert into public.crop_reminder_steps (business_id, crop, day_after, message) values
  ('29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cotton', 366, 'Too late') $$, '23514', null, 'a reminder is within 365 days');
select throws_ok($$ insert into public.crop_reminder_steps (business_id, crop, day_after, message) values
  ('29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cotton', 10, E'Two\nlines') $$, '23514', null, 'a reminder line is one line');
select throws_ok($$ insert into public.crop_reminder_steps (business_id, crop, day_after, message)
  select '29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cotton', d, 'Line ' || d from generate_series(1, 12) as d $$,
  '23514', null, 'at most 12 reminders per crop');
select throws_ok($$ insert into public.crop_reminder_steps (business_id, crop, day_after, message) values
  ('29bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cotton', 20, 'Into the other shop') $$, '42501', null, 'never into another shop''s plan');
select lives_ok($$ update public.crop_reminder_steps set message = 'Second dose time.' where id = '29e00000-0000-0000-0000-000000000001' $$,
  'the owner changes their line');
select is((select count(*)::int from public.crop_reminder_steps), 1, 'the owner sees only their own plan');

-- ---------------------------------------------------------------------------
-- Owner A cannot touch owner B's rows
-- ---------------------------------------------------------------------------
delete from public.customer_crops where id = '29d00000-0000-0000-0000-000000000002';
update public.crop_reminder_steps set message = 'Changed by A' where id = '29e00000-0000-0000-0000-000000000002';
delete from public.crop_reminder_steps where id = '29e00000-0000-0000-0000-000000000002';
select lives_ok($$ delete from public.customer_crops where id = '29d00000-0000-0000-0000-000000000001' $$, 'the owner removes their own crop');
reset role;
select is((select count(*)::int from public.customer_crops where id = '29d00000-0000-0000-0000-000000000002'), 1, 'another owner''s crop stays');
select is((select message from public.crop_reminder_steps where id = '29e00000-0000-0000-0000-000000000002'), 'B shop line', 'another owner''s plan stays as it was');
select is((select count(*)::int from public.customer_crops where id = '29d00000-0000-0000-0000-000000000001'), 0, 'the removed crop is gone');

-- ---------------------------------------------------------------------------
-- Removing the customer or the shop removes their crops and plan
-- ---------------------------------------------------------------------------
delete from public.whatsapp_contacts where id = '29c00000-0000-0000-0000-000000000003';
select is((select count(*)::int from public.customer_crops where contact_id = '29c00000-0000-0000-0000-000000000003'), 0, 'a removed customer''s crops go with them');
delete from public.businesses where id = '29aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from public.customer_crops where owner_id = '29a11111-1111-1111-1111-111111111111')
        + (select count(*)::int from public.crop_reminder_steps where owner_id = '29a11111-1111-1111-1111-111111111111'), 0,
  'a removed shop leaves no crops or plan');

select * from finish();
rollback;
