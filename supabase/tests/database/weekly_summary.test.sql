-- Competitor features stage 18: the weekly summary. Last week's real numbers of one shop (website visits, new posts,
-- posts published through the app, new customers) from week_summary() — owners see only their own — and the
-- server-only list of shops to send it to on Monday (summary on, a notification phone, the shop existed, not sent
-- this week yet), each week claimed once, and the weekly job.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(26);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('9a111111-1111-1111-1111-111111111111', 'week-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9b222222-2222-2222-2222-222222222222', 'week-b@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9c333333-3333-3333-3333-333333333333', 'week-c@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9d444444-4444-4444-4444-444444444444', 'week-d@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('9e555555-5555-5555-5555-555555555555', 'week-e@test.local', now(), 'authenticated', 'authenticated', '{}');
-- D's shop is new (made after last week ended); the others are older.
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at, created_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Week A Kirana', 'grocery', now(), '2026-11-01 00:00:00+00'),
  ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '9b222222-2222-2222-2222-222222222222', 'Week B Mobiles', 'mobile_shop', now(), '2026-11-01 00:00:00+00'),
  ('9ccccccc-cccc-cccc-cccc-cccccccccccc', '9c333333-3333-3333-3333-333333333333', 'Week C Medical', 'medical_pharmacy', now(), '2026-11-01 00:00:00+00'),
  ('9ddddddd-dddd-dddd-dddd-dddddddddddd', '9d444444-4444-4444-4444-444444444444', 'Week D Sweets', 'grocery', now(), '2026-12-14 00:00:00+00'),
  ('9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '9e555555-5555-5555-5555-555555555555', 'Week E Tailor', 'grocery', now(), '2026-11-01 00:00:00+00');

-- Phones with notifications on: A, C, D, E (B has none). C turned the summary off.
insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth_key)
select u, 'https://fcm.googleapis.com/fcm/send/week-' || n, 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab'
from (values ('9a111111-1111-1111-1111-111111111111'::uuid, 'a'), ('9c333333-3333-3333-3333-333333333333'::uuid, 'c'),
             ('9d444444-4444-4444-4444-444444444444'::uuid, 'd'), ('9e555555-5555-5555-5555-555555555555'::uuid, 'e')) as v(u, n);

-- The fixed "now" of the checks: Monday 2026-12-14 09:23 India time (03:53 UTC). Last week = Monday 2026-12-07 00:00
-- to Monday 2026-12-14 00:00 India time = 2026-12-06 18:30 UTC to 2026-12-13 18:30 UTC.

-- A's website and its visits: 3 + 4 last week (the Sunday before and this Monday are outside).
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'week-a-kirana', 'PUBLISHED', '{"name": "Week A"}', now(), now());
insert into public.shop_website_visits (business_id, owner_id, day, visits) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '2026-12-06', 50),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '2026-12-07', 3),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '2026-12-13', 4),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '2026-12-14', 9);

-- A's posts: two made last week, one the week before, one Autopilot draft still waiting (not counted) and one the
-- owner approved (counted).
insert into public.content_items (id, business_id, owner_id, title, content_type, language, description, created_at) values
  ('9a000001-0000-0000-0000-000000000001', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Diwali offer', 'OFFER', 'mr', 'x', '2026-12-08 05:00:00+00'),
  ('9a000002-0000-0000-0000-000000000002', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'New stock', 'POST', 'mr', 'x', '2026-12-13 18:00:00+00'),
  ('9a000003-0000-0000-0000-000000000003', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Old post', 'POST', 'mr', 'x', '2026-12-06 18:00:00+00'),
  ('9a000004-0000-0000-0000-000000000004', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Autopilot waiting', 'POST', 'mr', 'x', '2026-12-09 05:00:00+00'),
  ('9a000005-0000-0000-0000-000000000005', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', 'Autopilot approved', 'POST', 'mr', 'x', '2026-12-09 05:00:00+00');
insert into public.autopilot_posts (business_id, owner_id, content_item_id, week_start, slot, planned_for, status) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000004-0000-0000-0000-000000000004', '2026-12-07', 1, '2026-12-10 05:00:00+00', 'PENDING'),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000005-0000-0000-0000-000000000005', '2026-12-07', 2, '2026-12-11 05:00:00+00', 'SCHEDULED');

-- A's publishing: one post on two accounts last week (counts once), one failed, one published this Monday.
insert into public.publishing_jobs (business_id, owner_id, content_item_id, channel, status, publish_mode, title, published_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000001-0000-0000-0000-000000000001', 'FACEBOOK', 'PUBLISHED', 'NOW', 'Diwali offer', '2026-12-09 06:00:00+00'),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000001-0000-0000-0000-000000000001', 'INSTAGRAM', 'PUBLISHED', 'NOW', 'Diwali offer', '2026-12-09 06:01:00+00'),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000002-0000-0000-0000-000000000002', 'FACEBOOK', 'FAILED', 'NOW', 'New stock', null),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '9a000002-0000-0000-0000-000000000002', 'INSTAGRAM', 'PUBLISHED', 'NOW', 'New stock', '2026-12-14 02:00:00+00');

-- A's customers: two added last week, one before.
insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, name, opt_in_source, created_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '+919876500101', 'Ramesh', 'in_person', '2026-12-08 07:00:00+00'),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '+919876500102', 'Suresh', 'in_person', '2026-12-12 07:00:00+00'),
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '9a111111-1111-1111-1111-111111111111', '+919876500103', 'Mahesh', 'in_person', '2026-12-01 07:00:00+00');

create temp table secret as select decrypted_secret as v from vault.decrypted_secrets where name = 'publishing_server_secret';
grant select on secret to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The owner's choice
-- ---------------------------------------------------------------------------
select ok((select weekly_summary from public.profiles where user_id = '9a111111-1111-1111-1111-111111111111'),
  'the weekly summary is on by default');
select ok(has_column_privilege('authenticated', 'public.profiles', 'weekly_summary', 'UPDATE'), 'owners can turn it off');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "9c333333-3333-3333-3333-333333333333", "role": "authenticated"}', true);
select lives_ok($$ update public.profiles set weekly_summary = false where user_id = '9c333333-3333-3333-3333-333333333333' $$,
  'the owner turns the summary off');
update public.profiles set weekly_summary = false where user_id = '9e555555-5555-5555-5555-555555555555';

-- ---------------------------------------------------------------------------
-- The numbers, as the owner sees them
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "9a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
create temp table mine as
  select * from public.week_summary('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-12-06 18:30:00+00', '2026-12-13 18:30:00+00');
select ok((select has_website from mine), 'the shop has a website');
select is((select visits from mine), 7, 'website visits on last week''s India-time days only');
select is((select posts_made from mine), 3, 'posts made last week, Autopilot drafts only once approved');
select is((select posts_published from mine), 1, 'a post published on two accounts counts once; failed and later ones do not');
select is((select new_customers from mine), 2, 'customers added last week');
select is(
  (select row(has_website, visits, posts_made, posts_published, new_customers)::text
    from public.week_summary('9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2026-12-06 18:30:00+00', '2026-12-13 18:30:00+00')),
  '(f,0,0,0,0)', 'another shop''s numbers stay hidden (row level security)');
select throws_ok($$ select * from public.weekly_summary_due('not-the-secret-not-the-secret-not-the-secret') $$, '42501', null,
  'an owner cannot list the shops to send to');
select ok(not has_function_privilege('authenticated', 'public.weekly_summary_cron_tick()', 'EXECUTE'), 'owners cannot run the weekly job');
reset role;
select is((select weekly_summary from public.profiles where user_id = '9e555555-5555-5555-5555-555555555555'), true,
  'an owner cannot change another owner''s choice');
select ok(not has_function_privilege('anon', 'public.week_summary(uuid, timestamptz, timestamptz)', 'EXECUTE'), 'visitors cannot read shop numbers');
select ok(not has_function_privilege('anon', 'public.weekly_summary_cron_tick()', 'EXECUTE'), 'visitors cannot run the weekly job');
select is((select prosecdef from pg_proc where oid = 'public.week_summary(uuid, timestamptz, timestamptz)'::regprocedure), false,
  'the numbers are read with the caller''s own rights');
update public.profiles set weekly_summary = true where user_id = '9e555555-5555-5555-5555-555555555555';

-- ---------------------------------------------------------------------------
-- The shops to send to on Monday morning
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select * from public.weekly_summary_due('not-the-secret-not-the-secret-not-the-secret', '2026-12-14 03:53:00+00') $$, '42501', null,
  'the list needs the server secret');
select lives_ok($$ select * from public.weekly_summary_due((select v from secret), '2026-12-14 03:53:00+00') $$,
  'the weekly job reads the list without a signed-in owner');
reset role;
create temp table due as select * from public.weekly_summary_due((select v from secret), '2026-12-14 03:53:00+00');
select is(
  (select row(visits, posts_made, posts_published, new_customers)::text from due where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  '(7,3,1,2)', 'a shop with a phone gets last week''s numbers (the same as the owner sees)');
select is((select week_end from due where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), '2026-12-13 18:30:00+00'::timestamptz,
  'the week ends on Monday 00:00 India time');
select is((select count(*)::int from due where business_id = '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'no phone with notifications: nothing to send');
select is((select count(*)::int from due where business_id = '9ccccccc-cccc-cccc-cccc-cccccccccccc'), 0, 'summary turned off: nothing to send');
select is((select count(*)::int from due where business_id = '9ddddddd-dddd-dddd-dddd-dddddddddddd'), 0, 'a shop made after the week: nothing to send');
select is((select row(has_website, visits, posts_made, posts_published, new_customers)::text from due where business_id = '9eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  '(f,0,0,0,0)', 'a quiet week is still sent, with honest zeros');

-- ---------------------------------------------------------------------------
-- Once a week
-- ---------------------------------------------------------------------------
select ok(public.reminders_begin((select v from secret), '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'weekly_summary', '2026-12-13 18:30:00+00', 0, 'push') is not null,
  'the server claims this week''s summary');
select is((select count(*)::int from public.weekly_summary_due((select v from secret), '2026-12-16 03:53:00+00') where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0,
  'a shop sent this week''s summary is not listed again that week');
select ok(exists (select 1 from cron.job where jobname = 'weekly-summary' and schedule = '53 3 * * 1'),
  'the weekly job runs on Monday at 09:23 India time');

select * from finish();
rollback;
