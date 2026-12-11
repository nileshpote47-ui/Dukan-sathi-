-- Phase 10, Stage E: one-time products (Lite setup ₹1,049, yearly website ₹199), paid orders only through the signed
-- webhook (Automatic path, the website's paid year, reopening), and the free Starter month (server-only, once, only
-- after a complete Automatic setup, only on the Free plan, ends exactly).
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back (including the test Vault secrets).

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(43);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('e1111111-1111-1111-1111-111111111111', 'lp-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('e2222222-2222-2222-2222-222222222222', 'lp-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'LP A Kirana', 'grocery', now()),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'LP B Mobiles', 'mobile_shop', now());
insert into public.business_setup (business_id, owner_id, setup_path) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'MANUAL');

-- Test secrets (rolled back): the mock webhook secret and the server secret.
select vault.create_secret('test-webhook-secret', 'mock_webhook_secret');
do $$
begin
  if exists (select 1 from vault.secrets where name = 'publishing_server_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'publishing_server_secret'), 'test-server-secret-0123456789abcdef0123456789');
  else
    perform vault.create_secret('test-server-secret-0123456789abcdef0123456789', 'publishing_server_secret');
  end if;
end $$;

-- Signed order events.
create temp table ev (name text primary key, event_id text, body text, sig text);
grant select on ev to anon, authenticated;
create function pg_temp.order_event(p_order text, p_amount integer, p_paid integer, p_business text, p_owner text, p_product text, p_price text, p_payment text)
returns text language sql as $$
  select jsonb_build_object('event', 'order.paid', 'created_at', extract(epoch from now())::bigint,
    'payload', jsonb_build_object(
      'order', jsonb_build_object('entity', jsonb_build_object('id', p_order, 'amount', p_amount, 'amount_paid', p_paid, 'currency', 'INR', 'status', 'paid',
        'notes', jsonb_build_object('business_id', p_business, 'owner_id', p_owner, 'product_slug', p_product, 'price_paise', p_price))),
      'payment', jsonb_build_object('entity', jsonb_build_object('id', p_payment, 'amount', p_amount, 'currency', 'INR', 'status', 'captured'))))::text
$$;
insert into ev (name, event_id, body) values
  ('lite', 'evt_l1', pg_temp.order_event('order_L1', 104900, 104900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'lite-setup', '104900', 'pay_L1')),
  ('lite_again', 'evt_l1b', pg_temp.order_event('order_L1', 104900, 104900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'lite-setup', '104900', 'pay_L1')),
  ('wrong_amount', 'evt_l2', pg_temp.order_event('order_L2', 100, 100, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'lite-setup', '104900', 'pay_L2')),
  ('not_fully_paid', 'evt_l3', pg_temp.order_event('order_L3', 104900, 100, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'lite-setup', '104900', 'pay_L3')),
  ('wrong_owner', 'evt_l4', pg_temp.order_event('order_L4', 104900, 104900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e2222222-2222-2222-2222-222222222222', 'lite-setup', '104900', 'pay_L4')),
  ('unknown_product', 'evt_l5', pg_temp.order_event('order_L5', 104900, 104900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'gold-plan', '104900', 'pay_L5')),
  ('yearly', 'evt_y1', pg_temp.order_event('order_Y1', 19900, 19900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'website-yearly', '19900', 'pay_Y1')),
  ('yearly_2', 'evt_y2', pg_temp.order_event('order_Y2', 19900, 19900, 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'website-yearly', '19900', 'pay_Y2'));
update ev set sig = encode(extensions.hmac(convert_to(body, 'UTF8'), convert_to('test-webhook-secret', 'UTF8'), 'sha256'), 'hex');

create temp table secret as select 'test-server-secret-0123456789abcdef0123456789'::text as v;
grant select on secret to authenticated;

-- ---------------------------------------------------------------------------
-- Products (public reference data)
-- ---------------------------------------------------------------------------
set local role anon;
select results_eq(
  $$ select slug, price_paise, free_plan_slug, free_plan_months, website_months from public.billing_products order by sort_order $$,
  $$ values ('lite-setup'::text, 104900, 'starter'::text, 1, 12), ('website-yearly', 19900, null, 0, 12) $$,
  'anyone can read the two one-time products: ₹1,049 (1 free Starter month, first website year) and ₹199 a year'
);
select throws_ok($$ update public.billing_products set price_paise = 1 $$, '42501', null, 'anonymous users cannot change prices');
reset role;

-- ---------------------------------------------------------------------------
-- Owners cannot write payments, orders or free months themselves
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select throws_ok($$ update public.billing_products set price_paise = 1 where slug = 'lite-setup' $$, '42501', null, 'owners cannot change product prices');
select throws_ok(
  $$ insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, amount_paise, currency)
     values ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'fake', 104900, 'INR') $$,
  '42501', null, 'owners cannot mark an order as paid'
);
select throws_ok(
  $$ insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
     values ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', (select id from public.billing_plans where slug = 'starter'), 'ACTIVE', 'free_month', 'fake', now(), now() + interval '1 month') $$,
  '42501', null, 'owners cannot give themselves a free month'
);
select throws_ok($$ select public.billing_apply_order_event('mock', '{}'::jsonb) $$, '42501', null, 'internal order logic is not callable');
select throws_ok(
  $$ update public.business_setup set setup_path = 'AUTOMATIC' $$,
  '42501', null, 'owners cannot switch to Automatic without paying'
);
reset role;

-- ---------------------------------------------------------------------------
-- The signed webhook: Lite setup paid
-- ---------------------------------------------------------------------------
set local role anon;
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'result' from ev where name = 'lite'),
  'processed', 'a signed "order.paid" for the Lite setup is processed'
);
select is(
  (select public.billing_process_webhook('mock', 'evt_forged', body, repeat('0', 64)) ->> 'result' from ev where name = 'yearly'),
  'invalid_signature', 'an order event with a wrong signature changes nothing'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'result' from ev where name = 'lite'),
  'duplicate', 'the same event twice is applied once'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'note' from ev where name = 'lite_again'),
  'order already recorded', 'the same order under another event id is not applied twice'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'reason' from ev where name = 'wrong_amount'),
  'amount mismatch', 'an order for a different amount than the price is ignored'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'reason' from ev where name = 'not_fully_paid'),
  'amount mismatch', 'a partly paid order is ignored'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'reason' from ev where name = 'wrong_owner'),
  'unknown business', 'an order whose shop and owner do not match is ignored'
);
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'reason' from ev where name = 'unknown_product'),
  'unknown product', 'an order for an unknown product is ignored'
);
reset role;

select is(
  (select setup_path from public.business_setup where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'AUTOMATIC', 'the paid Lite setup moves the shop to Automatic setup (from Manual)'
);
select results_eq(
  $$ select o.amount_paise, o.provider_order_id, p.payment_type, p.status, p.amount_paise
       from public.billing_orders o join public.billing_payments p on p.order_id = o.id
      where o.business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values (104900, 'order_L1'::text, 'ONE_TIME'::text, 'CAPTURED'::text, 104900) $$,
  'exactly one paid order and one one-time payment are recorded'
);

-- Owners see only their own orders.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is_empty($$ select 1 from public.billing_orders $$, 'another owner cannot see the order');
select is_empty($$ select 1 from public.billing_payments where payment_type = 'ONE_TIME' $$, 'another owner cannot see the payment');
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select count(*)::int from public.billing_orders), 1, 'the owner sees their own paid order');

-- ---------------------------------------------------------------------------
-- The website's paid year
-- ---------------------------------------------------------------------------
select lives_ok(
  $$ insert into public.shop_websites (business_id, slug, template, status, snapshot, approved_at, published_at)
     values ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'lp-a-kirana', 'classic', 'PUBLISHED', '{"name": "LP A Kirana"}', now(), now()) $$,
  'on the paid Automatic path the owner can put the approved website online'
);
select ok(
  (select paid_until between now() + interval '12 months' - interval '1 minute' and now() + interval '12 months' + interval '1 minute' from public.shop_websites where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'the first paid year starts the day the website first goes online'
);
select throws_ok(
  $$ update public.shop_websites set paid_until = now() + interval '10 years' $$,
  '42501', null, 'the owner cannot change the paid year'
);
reset role;

set local role anon;
select results_eq(
  $$ select status, snapshot ->> 'name' from public.public_shop_website('lp-a-kirana') $$,
  $$ values ('PUBLISHED'::text, 'LP A Kirana'::text) $$,
  'visitors see the website within its paid year'
);
reset role;

-- The paid year is over.
update public.shop_websites set paid_until = now() - interval '1 hour' where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role anon;
select results_eq(
  $$ select status, snapshot, template from public.public_shop_website('lp-a-kirana') $$,
  $$ values ('CLOSED'::text, null::jsonb, null::text) $$,
  'after the paid year visitors see only "closed", no shop details'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$ update public.shop_websites set snapshot = '{"name": "LP A Kirana 2"}', approved_at = now() $$,
  '42501', 'website:renew', 'after the paid year the owner must pay the yearly charge before changing what visitors see'
);
reset role;

set local role anon;
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'product' from ev where name = 'yearly'),
  'website-yearly', 'a signed yearly website payment is processed'
);
reset role;
select ok(
  (select paid_until between now() + interval '12 months' - interval '1 minute' and now() + interval '12 months' + interval '1 minute' from public.shop_websites where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'paying after the year ended gives one year from today'
);
set local role anon;
select is(
  (select status from public.public_shop_website('lp-a-kirana')), 'PUBLISHED', 'paying reopens the website for visitors'
);
reset role;

-- Closed by the server, then paid again: one more year on top of the paid year, and it reopens.
update public.shop_websites set status = 'CLOSED' where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role anon;
select is(
  (select public.billing_process_webhook('mock', event_id, body, sig) ->> 'result' from ev where name = 'yearly_2'),
  'processed', 'a second yearly payment is processed'
);
reset role;
select ok(
  (select status = 'PUBLISHED' and paid_until > now() + interval '23 months' from public.shop_websites where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'a closed website reopens, and an early payment adds a year to the end of the paid year'
);

-- ---------------------------------------------------------------------------
-- The free Starter month (server-only)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.billing_grant_free_month('not-the-server-secret-0123456789abcdef', 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', null, 'without the server secret nobody can grant a free month'
);
select is(
  (select public.billing_grant_free_month((select v from secret), 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') ->> 'reason'),
  'setup', 'no free month before the Automatic setup is really complete'
);
reset role;

-- Every Automatic step done, from saved proof.
update public.businesses set google_business_url = 'https://maps.app.goo.gl/lpA' where id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.business_setup set google_review_url = 'https://g.page/r/lpA/review' where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
insert into public.social_accounts (business_id, owner_id, channel, provider, external_account_id, status) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'FACEBOOK', 'mock', 'lp-page', 'CONNECTED'),
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'INSTAGRAM', 'mock', 'lp-ig', 'CONNECTED');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.billing_grant_free_month((select v from secret), 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', 'billing:forbidden', 'another owner cannot take this shop''s free month'
);
select is(
  (select public.billing_grant_free_month((select v from secret), 'ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') ->> 'reason'),
  'no_order', 'no free month without a paid Lite setup'
);
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(
  (select public.billing_grant_free_month((select v from secret), 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') ->> 'granted'),
  'true', 'after a complete Automatic setup on the Free plan the free month is granted'
);
select results_eq(
  $$ select p.slug, s.status, s.provider, s.cancel_at_period_end,
            s.current_period_end between s.current_period_start + interval '1 month' - interval '1 second' and s.current_period_start + interval '1 month' + interval '1 second'
       from public.business_subscriptions s join public.billing_plans p on p.id = s.plan_id $$,
  $$ values ('starter'::text, 'ACTIVE'::text, 'free_month'::text, true, true) $$,
  'it is Starter for exactly 1 month, with nothing to charge at the end'
);
select is(
  (select public.billing_grant_free_month((select v from secret), 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') ->> 'reason'),
  'already', 'the free month is given only once'
);
select is((select count(*)::int from public.billing_free_months), 1, 'the owner sees the record of their free month');
reset role;

select is(
  (select p.slug from public.billing_plans p where p.id = public.billing_current_plan_id('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  'starter', 'during the free month the shop is on Starter'
);
update public.business_subscriptions set current_period_start = now() - interval '1 month', current_period_end = now() - interval '1 minute'
 where provider = 'free_month' and business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is(
  (select p.slug from public.billing_plans p where p.id = public.billing_current_plan_id('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  'free', 'when the free month ends the shop is back on Free at once (no extra day, no charge)'
);

-- A shop on a paid plan does not get the free month (owner's decision 2026-12-11).
insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, amount_paise, currency)
values ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_B1', 104900, 'INR');
insert into public.business_setup (business_id, owner_id, setup_path, google_review_url) values
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'AUTOMATIC', 'https://g.page/r/lpB/review');
update public.businesses set google_business_url = 'https://maps.app.goo.gl/lpB' where id = 'ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at) values
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'lp-b-mobiles', 'PUBLISHED', '{"name": "LP B"}', now(), now());
insert into public.social_accounts (business_id, owner_id, channel, provider, external_account_id, status) values
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'FACEBOOK', 'mock', 'lpb-page', 'CONNECTED'),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'INSTAGRAM', 'mock', 'lpb-ig', 'CONNECTED');
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
values ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', (select id from public.billing_plans where slug = 'growth'), 'ACTIVE', 'mock', 'sub_B1', now(), now() + interval '30 days');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is(
  (select public.billing_grant_free_month((select v from secret), 'ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') ->> 'reason'),
  'paid_plan', 'a shop already on a paid plan does not get the free month'
);

-- The team's list of Automatic setups is for admins only.
select throws_ok($$ select public.admin_automatic_setups(20, 0) $$, '42501', null, 'owners cannot read the team''s list of Automatic setups');
reset role;

select * from finish();
rollback;
