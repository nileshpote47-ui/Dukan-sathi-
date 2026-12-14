-- Competitor features stage 9: the daily post reminder. The owner's chosen hour (off by default, 6–22 India time,
-- only their own), the server-only list of shops to remind this hour (chosen hour, a notification phone, not yet
-- reminded today, nothing published today; with today's ready post title like Home), each day claimed once, and
-- the hourly job. Server functions refuse without the server secret.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(25);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('9a111111-1111-1111-1111-111111111111', 'daily-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9b222222-2222-2222-2222-222222222222', 'daily-b@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9c333333-3333-3333-3333-333333333333', 'daily-c@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9d444444-4444-4444-4444-444444444444', 'daily-d@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9e555555-5555-5555-5555-555555555555', 'daily-e@test.local', now(), 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Daily A Kirana', 'grocery', now()),
  ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '9b222222-2222-2222-2222-222222222222', 'Daily B Mobiles', 'mobile_shop', now()),
  ('9ccccccc-cccc-cccc-cccc-cccccccccccc', '9c333333-3333-3333-3333-333333333333', 'Daily C Medical', 'medical_pharmacy', now()),
  ('9ddddddd-dddd-dddd-dddd-dddddddddddd', '9d444444-4444-4444-4444-444444444444', 'Daily D Sweets', 'grocery', now()),
  ('9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '9e555555-5555-5555-5555-555555555555', 'Daily E Tailor', 'grocery', now());

-- Phones with notifications on: A, C, D, E (B has none).
insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth_key)
select u, 'https://fcm.googleapis.com/fcm/send/daily-' || n, 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab'
from (values ('9a111111-1111-1111-1111-111111111111'::uuid, 'a'), ('9c333333-3333-3333-3333-333333333333'::uuid, 'c'),
             ('9d444444-4444-4444-4444-444444444444'::uuid, 'd'), ('9e555555-5555-5555-5555-555555555555'::uuid, 'e')) as v(u, n);

-- Posts. A: a ready post and a newer AI draft (the ready post wins, like Home). C: only an old draft (none ready).
-- E: only a recent AI draft.
insert into public.content_items (id, business_id, owner_id, title, content_type, language, description, generated_copy, created_at, updated_at) values
  ('9a000001-0000-0000-0000-000000000001', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Diwali offer', 'OFFER', 'mr', 'x', '{"headline": "Diwali"}', now() - interval '3 days', now() - interval '3 days'),
  ('9a000002-0000-0000-0000-000000000002', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'New stock draft', 'POST', 'mr', 'x', '{"headline": "Stock"}', now() - interval '1 day', now() - interval '1 day'),
  ('9c000001-0000-0000-0000-000000000001', '9ccccccc-cccc-cccc-cccc-cccccccccccc', '9c333333-3333-3333-3333-333333333333', 'Old draft', 'POST', 'en', 'x', '{"headline": "Old"}', now() - interval '40 days', now() - interval '20 days'),
  ('9e000001-0000-0000-0000-000000000001', '9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '9e555555-5555-5555-5555-555555555555', 'Blouse stitching', 'POST', 'hi', 'x', '{"headline": "Blouse"}', now() - interval '2 days', now() - interval '2 days');
update public.content_items set status = 'READY' where id = '9a000001-0000-0000-0000-000000000001';
update public.content_items set updated_at = now() - interval '3 days' where id = '9a000001-0000-0000-0000-000000000001';

-- The fixed "now" of the checks: 2026-12-14 08:10 India time (02:40 UTC); that India day starts 2026-12-13 18:30 UTC.
-- D published a post earlier that India day.
insert into public.publishing_jobs (business_id, owner_id, channel, status, publish_mode, title, published_at) values
  ('9ddddddd-dddd-dddd-dddd-dddddddddddd', '9d444444-4444-4444-4444-444444444444', 'FACEBOOK', 'PUBLISHED', 'NOW', 'Posted today', '2026-12-13 20:00:00+00');

create temp table secret as select decrypted_secret as v from vault.decrypted_secrets where name = 'publishing_server_secret';
grant select on secret to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The owner's choice
-- ---------------------------------------------------------------------------
select is((select daily_post_hour from public.profiles where user_id = '9a111111-1111-1111-1111-111111111111'), null::smallint,
  'the daily reminder is off by default');
select ok(has_column_privilege('authenticated', 'public.profiles', 'daily_post_hour', 'UPDATE'), 'owners can choose the hour');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "9a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ update public.profiles set daily_post_hour = 8 where user_id = '9a111111-1111-1111-1111-111111111111' $$,
  'the owner picks 8 in the morning');
select throws_ok($$ update public.profiles set daily_post_hour = 3 where user_id = '9a111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'not in the middle of the night');
select throws_ok($$ update public.profiles set daily_post_hour = 23 where user_id = '9a111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'not late at night');
update public.profiles set daily_post_hour = 10 where user_id = '9b222222-2222-2222-2222-222222222222';
select throws_ok($$ select * from public.daily_post_due('not-the-secret-not-the-secret-not-the-secret') $$, '42501', null,
  'an owner cannot list the shops to remind');
select throws_ok($$ select * from public.reminder_deliveries $$, '42501', null, 'owners cannot read the sent list');
select ok(not has_function_privilege('authenticated', 'public.daily_post_cron_tick()', 'EXECUTE'), 'owners cannot run the hourly job');
reset role;
select is((select daily_post_hour from public.profiles where user_id = '9b222222-2222-2222-2222-222222222222'), null::smallint,
  'an owner cannot change another owner''s choice');
select ok(not has_function_privilege('anon', 'public.daily_post_cron_tick()', 'EXECUTE'), 'visitors cannot run the hourly job');

update public.profiles set daily_post_hour = 8 where user_id in
  ('9b222222-2222-2222-2222-222222222222', '9d444444-4444-4444-4444-444444444444', '9e555555-5555-5555-5555-555555555555');
update public.profiles set daily_post_hour = 10 where user_id = '9c333333-3333-3333-3333-333333333333';

-- ---------------------------------------------------------------------------
-- The shops to remind at 08:10 India time
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select * from public.daily_post_due('not-the-secret-not-the-secret-not-the-secret', '2026-12-14 02:40:00+00') $$, '42501', null,
  'the list needs the server secret');
select lives_ok($$ select * from public.daily_post_due((select v from secret), '2026-12-14 02:40:00+00') $$,
  'the hourly job reads the list without a signed-in owner');
reset role;
create temp table due8 as select * from public.daily_post_due((select v from secret), '2026-12-14 02:40:00+00');
select is((select count(*)::int from due8 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'a shop that chose 8 with a phone is reminded at 8');
select is((select count(*)::int from due8 where business_id = '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'no phone with notifications: nothing to send');
select is((select count(*)::int from due8 where business_id = '9ccccccc-cccc-cccc-cccc-cccccccccccc'), 0, 'a shop that chose 10 is not reminded at 8');
select is((select count(*)::int from due8 where business_id = '9ddddddd-dddd-dddd-dddd-dddddddddddd'), 0, 'a shop that already published today is not reminded');
select is((select ready_title from due8 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'Diwali offer', 'the ready post comes first, like Home');
select is((select ready_title from due8 where business_id = '9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'), 'Blouse stitching', 'else the newest recent AI draft');
select is((select day_start from due8 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), '2026-12-13 18:30:00+00'::timestamptz,
  'the day is the India-time day');
select is((select jsonb_array_length(push) from due8 where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'with the owner''s phones');
select is((select count(*)::int from public.daily_post_due((select v from secret), '2026-12-14 04:40:00+00')
  where business_id = '9ccccccc-cccc-cccc-cccc-cccccccccccc' and ready_title is null), 1,
  'at 10: C is reminded, with today''s idea (its only draft is too old)');

-- ---------------------------------------------------------------------------
-- Once a day
-- ---------------------------------------------------------------------------
select ok(public.reminders_begin((select v from secret), '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'daily_post', '2026-12-13 18:30:00+00', 0, 'push') is not null,
  'the server claims today''s reminder');
select ok(public.reminders_begin((select v from secret), '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'daily_post', '2026-12-13 18:30:00+00', 0, 'push') is null,
  'the same day cannot be claimed twice');
select is((select count(*)::int from public.daily_post_due((select v from secret), '2026-12-14 02:55:00+00') where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0,
  'a shop reminded today is not listed again');
select ok(exists (select 1 from cron.job where jobname = 'daily-post-reminder' and schedule = '31 * * * *'),
  'the hourly job runs one minute past each India-time hour');

select * from finish();
rollback;
