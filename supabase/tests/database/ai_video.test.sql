-- Premium AI video clips (owner's decision, 2026-12-03): metered feature 'ai_video', Premium 12 clips a month,
-- every other plan 0. Reserve → commit on a stored clip, release when it fails.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('71111111-1111-1111-1111-111111111111', 'av-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('72222222-2222-2222-2222-222222222222', 'av-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', 'AV A Kirana', 'grocery', now()),
  ('7bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '72222222-2222-2222-2222-222222222222', 'AV B Mobiles', 'mobile_shop', now());
-- Owner A is on Premium; owner B stays on Free.
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
select '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', id, 'ACTIVE', 'mock', 'pgtap-ai-video', now(), now() + interval '30 days'
from public.billing_plans where slug = 'premium';

select results_eq(
  $$ select p.slug, e.monthly_limit from public.plan_entitlements e join public.billing_plans p on p.id = e.plan_id
     where e.feature_key = 'ai_video' order by p.sort_order $$,
  $$ values ('free'::text, 0), ('starter'::text, 0), ('growth'::text, 0), ('premium'::text, 12) $$,
  'AI video clips per plan: Premium 12, every other plan 0'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select remaining from public.billing_usage_summary() where feature_key = 'ai_video'), 12, 'a Premium shop starts the month with 12 AI clips');
select lives_ok($$ select public.billing_commit_usage(public.billing_reserve_usage('ai_video', 'media_asset', 'c1')) $$, 'a stored clip is reserved and committed');
select lives_ok($$ select public.billing_release_usage(public.billing_reserve_usage('ai_video', 'media_asset', 'c2')) $$, 'a failed clip releases its credit');
select is((select remaining from public.billing_usage_summary() where feature_key = 'ai_video'), 11, 'only the stored clip is counted');
select lives_ok($$ select public.billing_reserve_usage('ai_video', 'media_asset', 'c' || g) from generate_series(3, 13) g $$, 'the other 11 clips can be reserved');
select throws_ok($$ select public.billing_reserve_usage('ai_video') $$, 'P0001', 'billing:limit_reached', 'the 13th clip in a month is refused');

-- Owner B (Free) has no AI clips.
select set_config('request.jwt.claims', '{"sub": "72222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select throws_ok($$ select public.billing_reserve_usage('ai_video') $$, 'P0001', 'billing:limit_reached', 'a Free shop cannot make AI clips');
select is(coalesce((select remaining from public.billing_usage_summary() where feature_key = 'ai_video'), 0), 0, 'a Free shop sees none left');

select * from finish();
rollback;
