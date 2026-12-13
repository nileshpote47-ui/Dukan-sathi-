-- Competitor features stage 7: renewal reminders by email and phone notification. The owner's email choice (on by
-- default), phones saved only through push_save_subscription() (one owner per phone address, 10 phones at most),
-- the server-only list of shops with a reminder window open, each reminder claimed once per stage and channel, and
-- the "stop emails" switch. Server functions refuse without the server secret.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(36);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('7a111111-1111-1111-1111-111111111111', 'rem-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('7b222222-2222-2222-2222-222222222222', null, null, 'authenticated', 'authenticated', '{}'),
  ('7c333333-3333-3333-3333-333333333333', 'rem-c@test.local', now(), 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', 'Rem A Kirana', 'grocery', now()),
  ('7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '7b222222-2222-2222-2222-222222222222', 'Rem B Mobiles', 'mobile_shop', now()),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '7c333333-3333-3333-3333-333333333333', 'Rem C Medical', 'medical_pharmacy', now());

-- A: Automatic shop, website year ends in 10 days, free Starter month ends in 3 days.
insert into public.business_setup (business_id, owner_id, setup_path) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', 'AUTOMATIC'),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '7c333333-3333-3333-3333-333333333333', 'AUTOMATIC');
insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, amount_paise, currency) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_REM_A', 104900, 'INR'),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '7c333333-3333-3333-3333-333333333333', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_REM_C', 104900, 'INR');
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at, paid_until) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', 'rem-a-kirana', 'PUBLISHED', '{"name": "Rem A"}', now(), now(), now() + interval '10 days'),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '7c333333-3333-3333-3333-333333333333', 'rem-c-medical', 'PUBLISHED', '{"name": "Rem C"}', now(), now(), now() + interval '200 days');
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'starter'), 'ACTIVE', 'free_month', 'free_month_rem_a', now() - interval '27 days', now() + interval '3 days'),
  -- B (mobile sign-in, no email): trial ends in 2 days.
  ('7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '7b222222-2222-2222-2222-222222222222', (select id from public.billing_plans where slug = 'starter'), 'ACTIVE', 'trial', 'trial_rem_b', now() - interval '5 days', now() + interval '2 days'),
  -- C: a paid plan running for weeks, website far away: nothing due.
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '7c333333-3333-3333-3333-333333333333', (select id from public.billing_plans where slug = 'growth'), 'ACTIVE', 'mock', 'sub_rem_c', now() - interval '3 days', now() + interval '27 days');

create temp table secret as select decrypted_secret as v from vault.decrypted_secrets where name = 'publishing_server_secret';
grant select on secret to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Columns, privileges
-- ---------------------------------------------------------------------------
select is((select reminder_emails from public.profiles where user_id = '7a111111-1111-1111-1111-111111111111'), true,
  'reminder emails are on by default');
select ok(has_column_privilege('authenticated', 'public.profiles', 'reminder_emails', 'UPDATE'), 'owners can turn reminder emails off and on');
select ok((select relrowsecurity from pg_class where oid = 'public.push_subscriptions'::regclass), 'notification phones have row-level security');
select ok(not has_table_privilege('authenticated', 'public.push_subscriptions', 'INSERT'), 'phones are saved only through push_save_subscription()');
select ok(not has_table_privilege('authenticated', 'public.reminder_deliveries', 'SELECT'), 'the sent-reminders list is server only');
select ok(not has_function_privilege('anon', 'public.push_save_subscription(text, text, text)', 'EXECUTE'), 'visitors cannot save a phone');

-- ---------------------------------------------------------------------------
-- An owner turns notifications on for a phone
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "7a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ select public.push_save_subscription('https://fcm.googleapis.com/fcm/send/rem-a-phone-1',
  'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab') $$,
  'the owner saves this phone');
select throws_ok($$ select public.push_save_subscription('http://push.example/insecure',
  'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab') $$,
  '23514', null, 'a push address must be https');
select throws_ok($$ select public.push_save_subscription('https://attacker.example/fcm/send/x',
  'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab') $$,
  '23514', null, 'a push address must be at a known push service');
select throws_ok($$ select public.push_save_subscription('https://fcm.googleapis.com/fcm/send/rem-a-phone-2', 'short', 'AuthSecret0123456789ab') $$,
  '23514', null, 'the browser key must look like a key');
select is((select count(*)::int from public.push_subscriptions), 1, 'the owner sees their phone');
select lives_ok($$ update public.profiles set reminder_emails = false where user_id = '7a111111-1111-1111-1111-111111111111' $$,
  'the owner can turn reminder emails off');
update public.profiles set reminder_emails = true where user_id = '7a111111-1111-1111-1111-111111111111';

-- Another account signs in on the same phone: the address moves to them.
select set_config('request.jwt.claims', '{"sub": "7b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.push_subscriptions), 0, 'another owner cannot see the phone');
select lives_ok($$ select public.push_save_subscription('https://fcm.googleapis.com/fcm/send/rem-a-phone-1',
  'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab') $$,
  'the same phone can be turned on by the account now using it');
select is((select count(*)::int from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/rem-a-phone-1'), 1,
  'the phone now belongs to the account using it');
select public.push_save_subscription('https://fcm.googleapis.com/fcm/send/rem-b-' || g, 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab')
from generate_series(1, 12) g;
select is((select count(*)::int from public.push_subscriptions), 10, 'an owner keeps at most 10 phones (the newest)');
select throws_ok($$ select * from public.reminder_deliveries $$, '42501', null, 'owners cannot read the sent-reminders list');

reset role;
select is((select count(*)::int from public.push_subscriptions where owner_id = '7a111111-1111-1111-1111-111111111111'), 0,
  'the old account no longer gets notifications on that phone');
-- Give A a phone again for the server checks below.
insert into public.push_subscriptions (owner_id, endpoint, p256dh, auth_key) values
  ('7a111111-1111-1111-1111-111111111111', 'https://fcm.googleapis.com/fcm/send/rem-a-phone-3', 'BElongPublicKeyOfTheBrowser0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123', 'AuthSecret0123456789ab');

-- ---------------------------------------------------------------------------
-- The server: who has a reminder window open (the daily job runs without a signed-in owner)
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select * from public.reminders_due('not-the-secret-not-the-secret-not-the-secret') $$, '42501', null, 'server functions need the server secret');
select lives_ok($$ select * from public.reminders_due((select v from secret)) $$, 'the daily job reads the list without a signed-in owner');
reset role;
create temp table due as select * from public.reminders_due((select v from secret));
select is((select count(*)::int from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'a shop whose website year and free month end soon is listed');
select ok((select site_paid_until is not null and free_month_end is not null and trial_end is null from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'with its website year end and free month end');
select is((select email from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 'rem-a@test.local', 'with the owner''s confirmed email');
select is((select jsonb_array_length(push) from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1, 'with the owner''s phones');
select ok((select trial_end is not null and email is null from due where business_id = '7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'a trial ending soon is listed; a mobile-only owner has no email');
select is((select count(*)::int from due where business_id = '7ccccccc-cccc-cccc-cccc-cccccccccccc'), 0, 'a shop with nothing ending soon is not listed');

-- Each reminder is claimed once per stage and channel.
create temp table claim as select public.reminders_begin((select v from secret), '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'free_month', (select free_month_end from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 3, 'email') as id;
select ok((select id is not null from claim), 'a reminder is claimed before sending');
select ok(public.reminders_begin((select v from secret), '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'free_month', (select free_month_end from due where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 3, 'email') is null,
  'the same reminder is never sent twice');
grant select on due, claim to anon;
set local role anon;
select lives_ok($$ select public.reminders_finish((select v from secret), (select id from claim), 'sent') $$, 'the server records that it was sent');
select throws_ok($$ select public.reminders_finish((select v from secret), (select id from claim), 'maybe') $$, '22023', null, 'only sent, failed or skipped');
select is((select jsonb_array_length(sent) from public.reminders_due((select v from secret)) where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 1,
  'the list says what was already sent');

-- A phone the push service says is gone is removed; "stop emails" turns emails off.
select lives_ok($$ select public.reminders_push_result((select v from secret), 'https://fcm.googleapis.com/fcm/send/rem-a-phone-3', true) $$, 'a gone phone is forgotten');
select ok(public.reminders_email_off((select v from secret), '7a111111-1111-1111-1111-111111111111'), 'the stop link turns reminder emails off');

reset role;
select ok(not exists (select 1 from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/rem-a-phone-3')
  and not (select reminder_emails from public.profiles where user_id = '7a111111-1111-1111-1111-111111111111'),
  'the phone is gone and emails are off');

-- A paid plan waiting to start (Starter chosen to continue) stops the free month reminder.
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id)
values ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '7a111111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'starter'), 'AUTHENTICATED', 'mock', 'sub_rem_a_next');
select ok((select free_month_end is null and site_paid_until is not null from public.reminders_due((select v from secret)) where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'no free month reminder once Starter is set to continue');

select ok(exists (select 1 from cron.job where jobname = 'reminders-daily'), 'the daily reminder job is scheduled');

select * from finish();
rollback;
