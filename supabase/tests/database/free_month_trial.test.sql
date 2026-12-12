-- Free Starter month and the 7-day free trial (owner's decision 2026-12-12): a trial is not a paid plan. When a shop
-- in its trial finishes the Automatic setup, the free month starts at once and the trial ends; its extra credits end
-- with it. A real paid plan still gets no free month.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back (including the test Vault secret).

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(11);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('e1111111-1111-1111-1111-111111111111', 'fmt-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('e2222222-2222-2222-2222-222222222222', 'fmt-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at, google_business_url) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'FMT Trial Kirana', 'grocery', now(), 'https://maps.app.goo.gl/fmtA'),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'FMT Paid Mobiles', 'mobile_shop', now(), 'https://maps.app.goo.gl/fmtB');

-- Both shops: a paid Lite order and an Automatic setup that is complete (website online, Maps link, review link).
insert into public.business_setup (business_id, owner_id, setup_path, google_review_url) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'AUTOMATIC', 'https://g.page/r/fmtA/review'),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'AUTOMATIC', 'https://g.page/r/fmtB/review');
insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, amount_paise, currency) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_FMT_A', 104900, 'INR'),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_FMT_B', 104900, 'INR');
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at, paid_until) values
  ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'fmt-trial-kirana', 'PUBLISHED', '{"name": "FMT A"}', now(), now(), now() + interval '12 months'),
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', 'fmt-paid-mobiles', 'PUBLISHED', '{"name": "FMT B"}', now(), now(), now() + interval '12 months');
-- B is on a real paid plan.
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end) values
  ('ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'e2222222-2222-2222-2222-222222222222', (select id from public.billing_plans where slug = 'growth'), 'ACTIVE', 'mock', 'sub_fmt_b', now() - interval '3 days', now() + interval '27 days');

do $$
begin
  if exists (select 1 from vault.secrets where name = 'publishing_server_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'publishing_server_secret'), 'test-server-secret-0123456789abcdef0123456789');
  else
    perform vault.create_secret('test-server-secret-0123456789abcdef0123456789', 'publishing_server_secret');
  end if;
end $$;
create temp table secret as select 'test-server-secret-0123456789abcdef0123456789'::text as v;
grant select on secret to authenticated;

-- A starts a Growth trial and uses 3 of its AI posts.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select isnt(public.billing_start_trial('growth'), null, 'the shop starts its 7-day Growth trial');
reset role;
create temp table trial_row as
  select id from public.business_subscriptions where business_id = 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and provider = 'trial';
select is((select provider from public.billing_entitling_subscription('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')), 'trial', 'the trial gives the plan now');
select public.billing_ensure_allocation('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'ai_text_generation', public.billing_period_start());
insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, state, reference_type, reference_id, description)
values ('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'ai_text_generation', public.billing_period_start(), -3, 'USAGE', 'COMMITTED', 'test', 'fmt', 'test use');

-- Finishing the Automatic setup during the trial: the free month starts, the trial ends.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
create temp table grant_a as select public.billing_grant_free_month((select v from secret), 'eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false) as r;
reset role;
select is((select r ->> 'granted' from grant_a), 'true', 'a shop in its trial gets the free month it was promised');
select is((select r ->> 'ended_trial' from grant_a), 'true', 'the answer says the trial was ended');
select results_eq(
  $$ select status, current_period_end <= now(), cancel_at_period_end from public.business_subscriptions where id = (select id from trial_row) $$,
  $$ values ('CANCELLED'::text, true, true) $$,
  'the trial ends at that moment'
);
select is((select provider from public.billing_entitling_subscription('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')), 'free_month', 'the free Starter month is now the plan');
select is(
  (select b.slug from public.billing_plans b where b.id = public.billing_current_plan_id('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')),
  'starter', 'the shop is on Starter'
);

-- The trial's extra credits end with it: what Starter would leave this month (its limit minus the 3 used).
select public.billing_ensure_allocation('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'e1111111-1111-1111-1111-111111111111', 'ai_text_generation', public.billing_period_start());
select is(
  public.billing_balance('eaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ai_text_generation', public.billing_period_start()),
  (select e.monthly_limit - 3 from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id
    where p.slug = 'starter' and e.feature_key = 'ai_text_generation'),
  'credits left = Starter limit minus what was used in the trial'
);

-- No second trial after the free month.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "e1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok($$ select public.billing_start_trial('starter') $$, 'P0001', 'billing:trial_used', 'no new trial after the trial and the free month');

-- A real paid plan still gets no free month, and its plan is not touched.
select set_config('request.jwt.claims', '{"sub": "e2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is(
  (select public.billing_grant_free_month((select v from secret), 'ebbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', false) ->> 'reason'),
  'paid_plan', 'a shop on a paid plan gets no free month'
);
reset role;
select is((select status from public.business_subscriptions where provider_subscription_id = 'sub_fmt_b'), 'ACTIVE', 'the paid plan keeps going as it is');

select * from finish();
rollback;
