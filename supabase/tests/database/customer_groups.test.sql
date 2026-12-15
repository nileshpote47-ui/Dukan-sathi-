-- Competitor features stage 21: customer groups on whatsapp_contacts — one group of the owner's own words per
-- customer (1–30 characters, tidy spaces), at most 20 groups per shop, and only the shop's owner can read or change them.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(21);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('21a11111-1111-1111-1111-111111111111', 's21-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('21b22222-2222-2222-2222-222222222222', 's21-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', 'S21 A Agro', 'agriculture_agro_input', now()),
  ('21bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '21b22222-2222-2222-2222-222222222222', 'S21 B Kirana', 'grocery', now());
insert into public.whatsapp_contacts (id, business_id, owner_id, phone_e164, name, opt_in_source) values
  ('21c00000-0000-0000-0000-000000000001', '21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', '+919876521001', 'Ramesh', 'in_person'),
  ('21c00000-0000-0000-0000-000000000002', '21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', '+919876521002', 'Ganesh', 'in_person'),
  ('21c00000-0000-0000-0000-000000000003', '21bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '21b22222-2222-2222-2222-222222222222', '+919876521003', 'Suresh', 'whatsapp_message');

-- ---------------------------------------------------------------------------
-- The column and its guard
-- ---------------------------------------------------------------------------
select ok(exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'customer_group'),
  'a customer can have a group');
select is((select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'whatsapp_contacts' and column_name = 'customer_group'),
  'YES', 'a group is optional');
select is((select count(*)::int from pg_trigger where tgrelid = 'public.whatsapp_contacts'::regclass
            and tgname in ('whatsapp_contacts_group_limit_insert', 'whatsapp_contacts_group_limit_update')
            and (tgtype & 1) = 0 and (tgtype & 2) = 0), 2,
  'the group limit is checked by the database once per statement, after it (inserts and updates)');
select ok(not exists (select 1 from pg_trigger where tgrelid = 'public.whatsapp_contacts'::regclass and tgname = 'whatsapp_contacts_group_limit'),
  'the old row-by-row check is gone');
select ok(not has_function_privilege('authenticated', 'public.whatsapp_contacts_group_limit()', 'execute'),
  'owners cannot call the trigger function directly');
select ok((select relrowsecurity from pg_class where oid = 'public.whatsapp_contacts'::regclass), 'customers keep row-level security');

-- ---------------------------------------------------------------------------
-- The owner sets, changes and removes a group; tidy words only
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "21a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ update public.whatsapp_contacts set customer_group = 'शेतकरी' where id = '21c00000-0000-0000-0000-000000000001' $$,
  'the owner can put a customer in a group');
select is((select customer_group from public.whatsapp_contacts where id = '21c00000-0000-0000-0000-000000000001'), 'शेतकरी',
  'the group is saved in the owner''s words');
select throws_ok($$ update public.whatsapp_contacts set customer_group = '' where id = '21c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'an empty group is not a group (no group = null)');
select throws_ok($$ update public.whatsapp_contacts set customer_group = ' घाऊक' where id = '21c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'no space at the start');
select throws_ok($$ update public.whatsapp_contacts set customer_group = 'नेहमीचे  ग्राहक' where id = '21c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'no double spaces');
select throws_ok($$ update public.whatsapp_contacts set customer_group = repeat('क', 31) where id = '21c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'at most 30 characters');
select lives_ok($$ update public.whatsapp_contacts set customer_group = null where id = '21c00000-0000-0000-0000-000000000001' $$,
  'the owner can take a customer out of a group');

-- 20 groups per shop: the 20th is fine, a 21st is refused, an existing group is still fine.
select lives_ok($$
  insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, name, opt_in_source, customer_group)
  select '21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', '+91987652' || lpad(g::text, 4, '0'), 'C' || g, 'in_person', 'Group ' || g
  from generate_series(100, 119) as g
$$, 'a shop can have 20 groups');
select throws_ok($$ update public.whatsapp_contacts set customer_group = 'Group 21' where id = '21c00000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a 21st group is refused');
select lives_ok($$ update public.whatsapp_contacts set customer_group = 'Group 105' where id = '21c00000-0000-0000-0000-000000000002' $$,
  'an existing group can still be used');
-- Renaming a group with several customers is one update of all its rows: fine for a shop that has 20 groups.
select lives_ok($$ update public.whatsapp_contacts set customer_group = 'Renamed 105' where customer_group = 'Group 105' $$,
  'a group with several customers can be renamed at 20 groups');
select is((select count(distinct customer_group)::int from public.whatsapp_contacts where customer_group is not null), 20,
  'renaming keeps 20 groups');
select throws_ok($$
  insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, name, opt_in_source, customer_group) values
    ('21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', '+919876529998', 'D1', 'in_person', 'Group 110'),
    ('21aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '21a11111-1111-1111-1111-111111111111', '+919876529999', 'D2', 'in_person', 'Group 22')
$$, '23514', null, 'a 21st group is refused when customers are added too');

-- ---------------------------------------------------------------------------
-- Another owner can neither see nor change them
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "21b22222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.whatsapp_contacts where customer_group is not null), 0,
  'another owner sees none of these groups');
update public.whatsapp_contacts set customer_group = 'Hacked' where id = '21c00000-0000-0000-0000-000000000002';
reset role;
select is((select customer_group from public.whatsapp_contacts where id = '21c00000-0000-0000-0000-000000000002'), 'Renamed 105',
  'another owner cannot change a customer''s group');

select * from finish();
rollback;
