-- Competitor features stage 32: the shop's own local fairs and festivals (local_events) — only the shop's owner reads
-- or writes them, only for their own shop, never over or more than a year ahead, at most 15 days long, at most 20
-- ahead per shop, never changed in place, and they go when the shop goes.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(25);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('32a11111-1111-1111-1111-111111111111', 's32-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('32b22222-2222-2222-2222-222222222222', 's32-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '32a11111-1111-1111-1111-111111111111', 'S32 A Kirana', 'grocery', now()),
  ('32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '32b22222-2222-2222-2222-222222222222', 'S32 B Kirana', 'grocery', now());
insert into public.local_events (id, business_id, owner_id, name, starts_on, ends_on) values
  ('32e00000-0000-0000-0000-000000000002', '32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '32b22222-2222-2222-2222-222222222222', 'B shop jatra',
   (now() at time zone 'Asia/Kolkata')::date + 5, (now() at time zone 'Asia/Kolkata')::date + 6);

-- ---------------------------------------------------------------------------
-- Table, privileges and guards
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.local_events'::regclass), 'local events have row-level security');
select ok(has_table_privilege('authenticated', 'public.local_events', 'SELECT')
      and has_table_privilege('authenticated', 'public.local_events', 'INSERT')
      and has_table_privilege('authenticated', 'public.local_events', 'DELETE'), 'owners note, read and remove local events');
select ok(not has_table_privilege('authenticated', 'public.local_events', 'UPDATE'), 'an event is never changed in place');
select ok(not has_table_privilege('anon', 'public.local_events', 'SELECT')
      and not has_table_privilege('anon', 'public.local_events', 'INSERT'), 'visitors read and write nothing');
select ok(not has_function_privilege('authenticated', 'public.local_events_guard()', 'execute')
      and not has_function_privilege('authenticated', 'public.local_events_limit()', 'execute'), 'owners cannot call the trigger functions');

-- ---------------------------------------------------------------------------
-- Owner A notes the shop's local events
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "32a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok($$ insert into public.local_events (id, business_id, name, starts_on, ends_on) values
  ('32e00000-0000-0000-0000-000000000001', '32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'खंडोबा यात्रा',
   (now() at time zone 'Asia/Kolkata')::date + 3, (now() at time zone 'Asia/Kolkata')::date + 5) $$,
  'the owner notes a three-day jatra starting in 3 days');
select is((select owner_id from public.local_events where id = '32e00000-0000-0000-0000-000000000001'), '32a11111-1111-1111-1111-111111111111'::uuid,
  'the event belongs to the signed-in owner');
select lives_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'गावचा उत्सव', (now() at time zone 'Asia/Kolkata')::date - 2, (now() at time zone 'Asia/Kolkata')::date) $$,
  'an event that is on until today can be noted');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Old fair', (now() at time zone 'Asia/Kolkata')::date - 3, (now() at time zone 'Asia/Kolkata')::date - 1) $$,
  '23514', null, 'an event that is over is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Far fair', (now() at time zone 'Asia/Kolkata')::date + 367, (now() at time zone 'Asia/Kolkata')::date + 367) $$,
  '23514', null, 'an event more than 366 days ahead is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Long fair', (now() at time zone 'Asia/Kolkata')::date, (now() at time zone 'Asia/Kolkata')::date + 15) $$,
  '23514', null, 'an event longer than 15 days is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Backwards', (now() at time zone 'Asia/Kolkata')::date + 5, (now() at time zone 'Asia/Kolkata')::date + 4) $$,
  '23514', null, 'an event that ends before it starts is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '  two  spaces ', (now() at time zone 'Asia/Kolkata')::date, (now() at time zone 'Asia/Kolkata')::date) $$,
  '23514', null, 'an untidy name is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'x', (now() at time zone 'Asia/Kolkata')::date, (now() at time zone 'Asia/Kolkata')::date) $$,
  '23514', null, 'a one-letter name is refused');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'खंडोबा यात्रा', (now() at time zone 'Asia/Kolkata')::date + 3, (now() at time zone 'Asia/Kolkata')::date + 3) $$,
  '23505', null, 'the same event on the same day is noted once');
select throws_ok($$ insert into public.local_events (business_id, owner_id, name, starts_on, ends_on) values
  ('32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '32a11111-1111-1111-1111-111111111111', 'Other shop', (now() at time zone 'Asia/Kolkata')::date, (now() at time zone 'Asia/Kolkata')::date) $$,
  '42501', null, 'an event for another owner''s shop is refused');

-- At most 20 ahead: A has 2; 18 more are fine, one more is not.
select lives_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on)
  select '32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Fair ' || g, (now() at time zone 'Asia/Kolkata')::date + g, (now() at time zone 'Asia/Kolkata')::date + g
  from generate_series(10, 27) g $$, 'up to 20 events ahead');
select throws_ok($$ insert into public.local_events (business_id, name, starts_on, ends_on) values
  ('32aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'One too many', (now() at time zone 'Asia/Kolkata')::date + 40, (now() at time zone 'Asia/Kolkata')::date + 40) $$,
  '23514', 'A shop can have at most 20 local events ahead', 'the 21st event ahead is refused');

select is((select count(*)::int from public.local_events), 20, 'the owner reads only their own events');
select is((select count(*)::int from public.local_events where business_id = '32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'another shop''s events stay hidden');

-- Owner A cannot remove B's event; removing their own works.
delete from public.local_events where id = '32e00000-0000-0000-0000-000000000002';
select lives_ok($$ delete from public.local_events where id = '32e00000-0000-0000-0000-000000000001' $$, 'the owner removes their own event');

-- ---------------------------------------------------------------------------
-- Visitors and the other owner
-- ---------------------------------------------------------------------------
reset role;
select is((select count(*)::int from public.local_events where id = '32e00000-0000-0000-0000-000000000002'), 1, 'another owner''s event cannot be removed');
select is((select count(*)::int from public.local_events where id = '32e00000-0000-0000-0000-000000000001'), 0, 'the removed event is gone');

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select count(*) from public.local_events $$, '42501', null, 'a visitor cannot read local events');
reset role;

-- When the shop goes, its events go.
delete from public.businesses where id = '32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
select is((select count(*)::int from public.local_events where business_id = '32bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'events go with the shop');

select * from finish();
rollback;
