-- Competitor features stage 35 (report feature 30, owner's choice 2026-12-16): yearly plans, 12 months for the price of 10.
-- The yearly price is plan data; a subscription's interval is read ONLY from the signed webhook's notes; the paid
-- amount is compared with the price for that interval; allowances stay monthly.
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(22);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('35a11111-1111-1111-1111-111111111111', 'year-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('35b22222-2222-2222-2222-222222222222', 'year-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '35a11111-1111-1111-1111-111111111111', 'Year Kirana', 'grocery', now()),
  ('35bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '35b22222-2222-2222-2222-222222222222', 'Month Mobiles', 'mobile_shop', now());

-- A Razorpay-shaped subscription event (the webhook's signature is checked before this function, in billing_process_webhook).
create function pg_temp.sub_event(p_id text, p_business uuid, p_plan text, p_interval text, p_amount integer, p_pay text,
  p_at timestamptz default now(), p_days integer default 365)
returns jsonb language sql as $$
  select jsonb_build_object('event', 'subscription.activated', 'created_at', extract(epoch from p_at)::bigint,
    'payload', jsonb_build_object(
      'subscription', jsonb_build_object('entity', jsonb_build_object('id', p_id, 'status', 'active',
        'current_start', extract(epoch from p_at)::bigint, 'current_end', extract(epoch from p_at + make_interval(days => p_days))::bigint,
        'notes', jsonb_strip_nulls(jsonb_build_object('business_id', p_business, 'plan_slug', p_plan, 'billing_interval', p_interval)))),
      'payment', jsonb_build_object('entity', jsonb_build_object('id', p_pay, 'amount', p_amount, 'currency', 'INR',
        'status', 'captured', 'created_at', extract(epoch from p_at)::bigint))))
$$;

-- ---------------------------------------------------------------------------
-- Prices are data
-- ---------------------------------------------------------------------------
select is((select yearly_price_paise from public.billing_plans where slug = 'starter'), 199000, 'Starter: 1,990 rupees a year');
select is((select yearly_price_paise from public.billing_plans where slug = 'growth'), 499000, 'Growth: 4,990 rupees a year');
select is((select yearly_price_paise from public.billing_plans where slug = 'premium'), 999000, 'Premium: 9,990 rupees a year');
select is((select yearly_price_paise from public.billing_plans where slug = 'free'), null, 'Free has no yearly price');
select is((select count(*)::int from public.billing_plans where yearly_price_paise is not null and yearly_price_paise <> price_paise * 10), 0,
  'every yearly price is 10 monthly prices');
select throws_ok($$ update public.billing_plans set yearly_price_paise = 0 where slug = 'starter' $$, '23514', null, 'a yearly price must be above zero');

-- ---------------------------------------------------------------------------
-- The webhook writes the interval from the notes
-- ---------------------------------------------------------------------------
select is(public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_Y1', '35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'starter', 'yearly', 199000, 'pay_Y1')) ->> 'note', null,
  'a yearly payment of the yearly price has no note');
select is((select billing_interval from public.business_subscriptions where provider_subscription_id = 'sub_Y1'), 'yearly', 'the subscription is yearly');
select ok((select current_period_end > now() + interval '360 days' from public.business_subscriptions where provider_subscription_id = 'sub_Y1'),
  'its paid period is the year');
select is(public.billing_current_plan_id('35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), (select id from public.billing_plans where slug = 'starter'),
  'the shop is on Starter');

select is(public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_Y2', '35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'growth', 'yearly', 49900, 'pay_Y2', now() + interval '1 minute')) ->> 'note',
  'amount differs from plan price', 'a yearly subscription paid with the monthly amount is noted');
select is((public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_Y2', '35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'growth', 'yearly', 499000, 'pay_Y3', now() + interval '2 minutes')) -> 'cancel'),
  '["sub_Y1"]'::jsonb, 'the newer yearly plan replaces the older one');

-- Monthly: no interval in the notes (older subscriptions) or anything other than "yearly" is monthly.
select is(public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_M1', '35bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'starter', null, 19900, 'pay_M1', now(), 30)) ->> 'note', null,
  'a monthly payment of the monthly price has no note');
select is((select billing_interval from public.business_subscriptions where provider_subscription_id = 'sub_M1'), 'monthly', 'no interval in the notes = monthly');
select is(public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_M2', '35bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'starter', 'weekly', 199000, 'pay_M2', now() + interval '1 minute', 30)) ->> 'note',
  'amount differs from plan price', 'an unknown interval is monthly and compared with the monthly price');
select is((select billing_interval from public.business_subscriptions where provider_subscription_id = 'sub_M2'), 'monthly', 'an unknown interval is stored as monthly');

-- The interval is set once: a later event cannot change it.
select lives_ok($$ select public.billing_apply_subscription_event('razorpay',
  pg_temp.sub_event('sub_Y2', '35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'growth', 'monthly', 499000, 'pay_Y4', now() + interval '3 minutes')) $$,
  'a later event is processed');
select is((select billing_interval from public.business_subscriptions where provider_subscription_id = 'sub_Y2'), 'yearly', 'the interval never changes after the first event');
select throws_ok($$ insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, billing_interval)
  values ('35aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '35a11111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'starter'),
  'ACTIVE', 'razorpay', 'sub_bad', 'weekly') $$, '23514', null, 'only monthly or yearly');

-- ---------------------------------------------------------------------------
-- Owners read their own interval; nobody writes it
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "35a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select count(*)::int from public.business_subscriptions where billing_interval = 'yearly'), 2, 'the owner reads their yearly subscriptions');
select is((select count(*)::int from public.business_subscriptions where business_id = '35bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 0, 'another shop''s subscriptions stay hidden');
select throws_ok($$ update public.business_subscriptions set billing_interval = 'monthly' where provider_subscription_id = 'sub_Y2' $$, '42501', null,
  'an owner cannot change the interval');
reset role;

select * from finish();
rollback;
