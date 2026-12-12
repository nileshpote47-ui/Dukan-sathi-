-- Competitor features stage 3: the shop's UPI ID, referral codes and claims, the referral reward (only from a paid
-- Lite setup order, data-driven amount, yearly limit, next month in the last days), and a trial's end keeping it.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(53);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('3a111111-1111-1111-1111-111111111111', 's3-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('3b222222-2222-2222-2222-222222222222', 's3-b@test.local', 'authenticated', 'authenticated', '{}'),
  ('3c333333-3333-3333-3333-333333333333', 's3-c@test.local', 'authenticated', 'authenticated', '{}'),
  ('3d444444-4444-4444-4444-444444444444', 's3-d@test.local', 'authenticated', 'authenticated', '{}'),
  ('3e555555-5555-5555-5555-555555555555', 's3-e@test.local', 'authenticated', 'authenticated', '{}'),
  ('3f666666-6666-6666-6666-666666666666', 's3-f@test.local', 'authenticated', 'authenticated', '{}'),
  ('30777777-7777-7777-7777-777777777777', 's3-g@test.local', 'authenticated', 'authenticated', '{}'),
  ('30888888-8888-8888-8888-888888888888', 's3-h@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '3a111111-1111-1111-1111-111111111111', 'S3 A Kirana', 'grocery', now()),
  ('3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '3b222222-2222-2222-2222-222222222222', 'S3 B Mobiles', 'mobile_shop', now()),
  ('3ccccccc-cccc-cccc-cccc-cccccccccccc', '3c333333-3333-3333-3333-333333333333', 'S3 C Kirana', 'grocery', now()),
  ('3ddddddd-dddd-dddd-dddd-dddddddddddd', '3d444444-4444-4444-4444-444444444444', 'S3 D Kirana', 'grocery', now()),
  ('3eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '3e555555-5555-5555-5555-555555555555', 'S3 E Kirana', 'grocery', now()),
  ('3fffffff-ffff-ffff-ffff-ffffffffffff', '3f666666-6666-6666-6666-666666666666', 'S3 F Kirana', 'grocery', now()),
  ('30000000-0000-0000-0000-000000000007', '30777777-7777-7777-7777-777777777777', 'S3 G Kirana', 'grocery', now());
-- H has an account but no shop yet.

-- A paid Lite setup event at a given moment (the price comes from the product data).
create function pg_temp.paid(p_order text, p_business text, p_owner text, p_at timestamptz)
returns jsonb language sql as $$
  select jsonb_build_object('event', 'order.paid', 'created_at', extract(epoch from p_at)::bigint,
    'payload', jsonb_build_object(
      'order', jsonb_build_object('entity', jsonb_build_object('id', p_order, 'amount', p.price_paise, 'amount_paid', p.price_paise,
        'currency', 'INR', 'status', 'paid',
        'notes', jsonb_build_object('business_id', p_business, 'owner_id', p_owner, 'product_slug', 'lite-setup', 'price_paise', p.price_paise::text))),
      'payment', jsonb_build_object('entity', jsonb_build_object('id', 'pay_' || p_order, 'amount', p.price_paise, 'currency', 'INR', 'status', 'captured'))))
  from public.billing_products p where p.slug = 'lite-setup'
$$;

create temp table codes (name text primary key, code text);
grant select on codes to authenticated;

-- ---------------------------------------------------------------------------
-- UPI ID
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ update public.businesses set upi_id = 'shree.ganesh-01@okaxis' where id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'the owner can save a UPI ID');
select throws_ok($$ update public.businesses set upi_id = 'not a upi id' where id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a UPI ID must look like name@bank');
select throws_ok($$ update public.businesses set upi_id = 'Shop@OKAXIS' where id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a UPI ID is stored in lower case');
select throws_ok($$ update public.businesses set upi_id = '9876543210@' where id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a UPI ID needs the bank part');

-- ---------------------------------------------------------------------------
-- Rules are data, read only through the summary
-- ---------------------------------------------------------------------------
select throws_ok($$ select * from public.referral_rules $$, '42501', null, 'owners cannot read the rules table directly');
select throws_ok($$ update public.referral_rules set bonus_credits = 1000 $$, '42501', null, 'owners cannot change the reward');
select throws_ok($$ select public.referral_reward('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null, now()) $$, '42501', null,
  'the reward step is internal (not callable by owners)');
select throws_ok($$ select public.billing_apply_order_event('mock', '{}'::jsonb) $$, '42501', null,
  'owners cannot apply an order event');
reset role;
select results_eq($$ select feature_key, bonus_credits, max_per_year, next_month_in_last_days from public.referral_rules $$,
  $$ values ('ai_text_generation'::text, 20, 5, 10) $$, 'the reward is data: 20 AI post credits, at most 5 a year, next month in the last 10 days');

-- ---------------------------------------------------------------------------
-- Codes
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select public.referral_my_code() $$, '42501', null, 'signed-out visitors get no code');
select throws_ok($$ select public.referral_claim('ABCDEF') $$, '42501', null, 'signed-out visitors cannot claim');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select ok(public.referral_my_code() ~ '^[A-HJ-NP-Z2-9]{6}$', 'a shop gets a 6-character code that is easy to read out');
select is(public.referral_my_code(), (select code from public.referral_codes), 'asking again gives the same code');
select is((select count(*)::int from public.referral_codes), 1, 'the owner sees only their own code');
select throws_ok($$ insert into public.referral_codes (business_id, owner_id, code) values ('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '3a111111-1111-1111-1111-111111111111', 'ABCDEF') $$,
  '42501', null, 'owners cannot write codes themselves');
reset role;
insert into codes select 'a', code from public.referral_codes where business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
insert into codes values ('missing', (select case when code = 'ZZZZZZ' then 'YYYYYY' else 'ZZZZZZ' end from codes where name = 'a'));

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "30888888-8888-8888-8888-888888888888", "role": "authenticated"}', true);
select throws_ok($$ select public.referral_my_code() $$, 'P0001', null, 'no code before the shop is set up');
select is(public.referral_claim((select code from codes where name = 'a')), 'no_shop', 'no claim before the shop exists');

-- ---------------------------------------------------------------------------
-- Claims
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "3b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.referral_codes), 0, 'another owner cannot see the code table rows of others');
select is(public.referral_claim('abc'), 'invalid', 'a badly written code is refused');
select is(public.referral_claim((select code from codes where name = 'missing')), 'invalid', 'a code nobody has is refused');
select is(public.referral_claim('  ' || lower((select code from codes where name = 'a')) || ' '), 'claimed',
  'a shop can say who told it (spaces and small letters are fine)');
select is(public.referral_claim((select code from codes where name = 'a')), 'already', 'only once per shop');
select is((select count(*)::int from public.referrals), 1, 'the told shop sees its referral');
select results_eq($$ select referred_by_someone, can_claim from public.referral_summary() $$, $$ values (true, false) $$,
  'after claiming, the shop cannot claim again');
select throws_ok($$ insert into public.referrals (referrer_business_id, referrer_owner_id, referred_business_id, referred_owner_id, code)
  values ('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '3a111111-1111-1111-1111-111111111111', '3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '3b222222-2222-2222-2222-222222222222', 'ABCDEF') $$,
  '42501', null, 'owners cannot write referrals themselves');
select throws_ok($$ update public.referrals set status = 'REWARDED' $$, '42501', null, 'owners cannot change a referral');

select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.referral_claim((select code from codes where name = 'a')), 'own', 'a shop cannot use its own code');
select is((select count(*)::int from public.referrals), 1, 'the shop that told sees the referral too');

select set_config('request.jwt.claims', '{"sub": "3d444444-4444-4444-4444-444444444444", "role": "authenticated"}', true);
select is((select count(*)::int from public.referrals), 0, 'other shops cannot see it');
reset role;

-- C, E, F and G were told by A too.
do $$
declare
  v_owner text;
begin
  foreach v_owner in array array['3c333333-3333-3333-3333-333333333333', '3e555555-5555-5555-5555-555555555555',
                                 '3f666666-6666-6666-6666-666666666666', '30777777-7777-7777-7777-777777777777'] loop
    perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
    if public.referral_claim((select code from codes where name = 'a')) <> 'claimed' then
      raise exception 'claim failed for %', v_owner;
    end if;
  end loop;
end $$;
select is((select count(*)::int from public.referrals where status = 'PENDING'), 5, 'five shops said A told them');

-- ---------------------------------------------------------------------------
-- The reward: only when the told shop's Lite setup is paid
-- ---------------------------------------------------------------------------
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3B', '3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '3b222222-2222-2222-2222-222222222222', '2025-11-12 12:00+05:30')) ->> 'referral',
  'rewarded', 'when B pays its Lite setup, A is rewarded');
select results_eq(
  $$ select amount, transaction_type, period_start, state from public.usage_ledger
     where business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and reference_type = 'referral' $$,
  $$ values (20, 'BONUS'::text, '2025-11-01'::date, 'COMMITTED'::text) $$,
  'A gets 20 bonus AI post credits for the month of the payment');
select results_eq(
  $$ select status, reward_credits, reward_period, order_id is not null, decided_at from public.referrals where referred_business_id = '3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  $$ values ('REWARDED'::text, 20, '2025-11-01'::date, true, '2025-11-12 12:00+05:30'::timestamptz) $$,
  'the referral is marked rewarded with the order');
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3B', '3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '3b222222-2222-2222-2222-222222222222', '2025-11-12 12:00+05:30')) ->> 'note',
  'order already recorded', 'the same order again is not applied twice');
select is((select count(*)::int from public.usage_ledger where business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and reference_type = 'referral'),
  1, 'no second reward for the same order');
select is((select count(*)::int from public.usage_ledger where business_id = '3bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and transaction_type = 'BONUS'),
  0, 'the shop that paid gets no credits from the referral');

-- 11 days left in the month (21 Dec): this month. 10 days left (22 Dec): next month.
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3C', '3ccccccc-cccc-cccc-cccc-cccccccccccc', '3c333333-3333-3333-3333-333333333333', '2025-12-21 23:30+05:30')) ->> 'referral',
  'rewarded', 'C pays on 21 December');
select is((select reward_period from public.referrals where referred_business_id = '3ccccccc-cccc-cccc-cccc-cccccccccccc'),
  '2025-12-01'::date, 'with 11 days left the credits are for this month');
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3E', '3eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '3e555555-5555-5555-5555-555555555555', '2025-12-22 00:30+05:30')) ->> 'referral',
  'rewarded', 'E pays on 22 December (India time)');
select is((select period_start from public.usage_ledger where reference_type = 'referral'
           and reference_id = (select id::text from public.referrals where referred_business_id = '3eeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')),
  '2026-01-01'::date, 'in the last 10 days of the month the credits are for next month');

-- The yearly limit (data): with the limit at 3, the 4th paying shop in the same year gives nothing.
update public.referral_rules set max_per_year = 3;
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3F', '3fffffff-ffff-ffff-ffff-ffffffffffff', '3f666666-6666-6666-6666-666666666666', '2025-12-30 10:00+05:30')) ->> 'referral',
  'over_limit', 'over the yearly limit there is no reward');
select results_eq($$ select status, reward_credits from public.referrals where referred_business_id = '3fffffff-ffff-ffff-ffff-ffffffffffff' $$,
  $$ values ('OVER_LIMIT'::text, null::integer) $$, 'the referral is closed as over the limit, with no credits');
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3G', '30000000-0000-0000-0000-000000000007', '30777777-7777-7777-7777-777777777777', '2026-01-05 10:00+05:30')) ->> 'referral',
  'rewarded', 'a new year starts a new count');
select is((select coalesce(sum(amount), 0)::int from public.usage_ledger where business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and reference_type = 'referral'),
  80, 'A got 4 rewards of 20 credits in all');

-- A paid order without a referral changes nothing, and after paying it is too late to claim.
select is(public.billing_apply_order_event('mock', pg_temp.paid('order_S3D', '3ddddddd-dddd-dddd-dddd-dddddddddddd', '3d444444-4444-4444-4444-444444444444', now())) ->> 'referral',
  'no_referral', 'a shop nobody told pays normally');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "3d444444-4444-4444-4444-444444444444", "role": "authenticated"}', true);
select is(public.referral_claim((select code from codes where name = 'a')), 'too_late', 'after paying, a shop cannot add who told it');
select results_eq($$ select referred_by_someone, can_claim from public.referral_summary() $$, $$ values (false, false) $$,
  'the page does not offer the box after paying');

select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select results_eq($$ select code, joined, paid, rewarded_this_year, max_per_year, bonus_credits from public.referral_summary() $$,
  $$ select (select code from codes where name = 'a'), 5, 5,
       (select count(*)::int from public.referrals where referrer_business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and status = 'REWARDED'
          and extract(year from decided_at at time zone 'Asia/Kolkata') = extract(year from now() at time zone 'Asia/Kolkata')),
       3, 20 $$,
  'the shop that told sees its code, how many joined and paid, and this year''s rewards');
reset role;

-- ---------------------------------------------------------------------------
-- A trial's end keeps the referral credits
-- ---------------------------------------------------------------------------
update public.referral_rules set max_per_year = 5;
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
values ('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '3a111111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'growth'),
        'ACTIVE', 'trial', 'trial_s3_a', now() - interval '1 day', now() + interval '6 days');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 1 during the trial');
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 2 during the trial');
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 3 during the trial');
reset role;
insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
values ('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '3a111111-1111-1111-1111-111111111111', 'ai_text_generation', public.billing_period_start(), 20, 'BONUS',
        'referral', (select id::text from public.referrals where referred_business_id = '30000000-0000-0000-0000-000000000007'), 'Referral reward (test)');
update public.business_subscriptions set current_period_start = now() - interval '7 days', current_period_end = now() - interval '1 second'
where provider = 'trial' and business_id = '3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "3a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ select public.billing_settle_my_trial() $$, 'the trial ends');
reset role;
select is(public.billing_balance('3aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ai_text_generation', public.billing_period_start()),
  (select e.monthly_limit - 3 + 20 from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id
   where p.slug = 'free' and e.feature_key = 'ai_text_generation'),
  'after the trial the shop keeps the Free allowance minus its use, plus its 20 referral credits');

select * from finish();
rollback;
