-- 7-day free trial of a paid plan (competitor feature list, stage 1): data-driven trial days, one trial per shop that
-- never paid, no card or provider, exact end, and trial credits end with the trial.
-- Run locally with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('71111111-1111-1111-1111-111111111111', 'trial-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('72222222-2222-2222-2222-222222222222', 'trial-b@test.local', 'authenticated', 'authenticated', '{}'),
  ('73333333-3333-3333-3333-333333333333', 'trial-c@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', 'Trial Kirana', 'grocery', now()),
  ('7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '72222222-2222-2222-2222-222222222222', 'Paid Mobiles', 'mobile_shop', now()),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '73333333-3333-3333-3333-333333333333', 'Started Checkout', 'grocery', now());

-- B once paid (cancelled now); C started a checkout that was never paid.
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end) values
  ('7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '72222222-2222-2222-2222-222222222222', (select id from public.billing_plans where slug = 'starter'), 'CANCELLED', 'razorpay', 'sub_trialtest_b', now() - interval '60 days', now() - interval '30 days'),
  ('7ccccccc-cccc-cccc-cccc-cccccccccccc', '73333333-3333-3333-3333-333333333333', (select id from public.billing_plans where slug = 'growth'), 'AUTHENTICATED', 'razorpay', 'sub_trialtest_c', null, null);

-- Plan data ---------------------------------------------------------------------------------
select results_eq($$ select slug, trial_days from public.billing_plans where slug in ('free', 'starter', 'growth', 'premium') order by sort_order $$,
  $$ values ('free'::text, 0), ('starter', 7), ('growth', 7), ('premium', 0) $$,
  'trial days are data: Starter and Growth 7 days, Free and Premium none');

-- Who may start a trial -----------------------------------------------------------------------
set local role anon;
select throws_ok($$ select public.billing_start_trial('growth') $$, '42501', null, 'signed-out visitors cannot start a trial');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok($$ select public.billing_start_trial('premium') $$, '22023', null, 'no trial for a plan with 0 trial days');
select throws_ok($$ select public.billing_start_trial('free') $$, '22023', null, 'no trial for the Free plan');
select throws_ok($$ select public.billing_start_trial('nope') $$, '22023', null, 'no trial for an unknown plan');
select throws_ok($$ select public.billing_settle_trial('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', 'ai_text_generation', current_date) $$,
  '42501', null, 'the settle step is internal (not callable by owners)');
select lives_ok($$ select public.billing_start_trial('growth') $$, 'a shop that never paid can start a Growth trial');
select results_eq(
  $$ select provider, status, (current_period_end - current_period_start) from public.business_subscriptions where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values ('trial'::text, 'ACTIVE'::text, interval '7 days') $$,
  'the trial is a plain row: provider trial, active for exactly 7 days, no payment provider'
);
select is((select count(*)::int from public.billing_payments where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'starting a trial records no payment');
select is(
  (select monthly_limit from public.billing_usage_summary() where feature_key = 'ai_text_generation'),
  (select e.monthly_limit from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id where p.slug = 'growth' and e.feature_key = 'ai_text_generation'),
  'during the trial the shop has the Growth limits'
);
select throws_ok($$ select public.billing_start_trial('starter') $$, 'P0001', null, 'only one trial per shop');

-- Use three AI texts during the trial.
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 1 during the trial');
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 2 during the trial');
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'AI text 3 during the trial');

select set_config('request.jwt.claims', '{"sub": "72222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select throws_ok($$ select public.billing_start_trial('growth') $$, 'P0001', null, 'a shop that already had a paid plan gets no trial');
select set_config('request.jwt.claims', '{"sub": "73333333-3333-3333-3333-333333333333", "role": "authenticated"}', true);
select lives_ok($$ select public.billing_start_trial('starter') $$, 'a checkout that was never paid does not use up the trial');
reset role;

-- The trial ends (moved into the past) --------------------------------------------------------
update public.business_subscriptions set current_period_start = now() - interval '7 days', current_period_end = now() - interval '1 second'
where provider = 'trial' and business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ select public.billing_settle_my_trial() $$, 'the billing page settles the ended trial');
select results_eq(
  $$ select monthly_limit, used, remaining from public.billing_usage_summary() where feature_key = 'ai_text_generation' $$,
  $$ select e.monthly_limit, 3, e.monthly_limit - 3 from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id
     where p.slug = 'free' and e.feature_key = 'ai_text_generation' $$,
  'right after the end (no extra day) the shop is on Free: Free limit, trial use counted, trial credits gone'
);
select lives_ok($$ select public.billing_settle_my_trial() $$, 'settling again changes nothing');
reset role;
select is(
  (select count(*)::int from public.usage_ledger where business_id = '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and transaction_type = 'EXPIRY' and reference_type = 'trial'),
  1, 'trial credits are taken back once per feature and month'
);

-- Buying a plan after the trial gives that plan's full allowance (minus this month's use).
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
values ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'starter'), 'ACTIVE', 'razorpay', 'sub_trialtest_a', now(), now() + interval '30 days');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok($$ select public.billing_release_usage(public.billing_reserve_usage('ai_text_generation')) $$, 'a reservation after buying tops the allowance up');
select results_eq(
  $$ select monthly_limit, remaining from public.billing_usage_summary() where feature_key = 'ai_text_generation' $$,
  $$ select e.monthly_limit, e.monthly_limit - 3 from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id
     where p.slug = 'starter' and e.feature_key = 'ai_text_generation' $$,
  'after buying Starter: the Starter limit, minus the 3 used this month'
);
reset role;

select * from finish();
rollback;
