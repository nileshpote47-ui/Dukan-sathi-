-- Premium AI video clips (owner's decision, 2026-12-03): metered feature 'ai_video', Premium 12 clips a month,
-- every other plan 0. Reserve → commit on a stored clip, release when it fails.
-- AI video in parts (owner's request, 2026-12-05): content_items.ai_video_plan holds 1-8 parts, REEL items only,
-- and only its owner can change it.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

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

-- AI video parts on the reel (content_items.ai_video_plan) --------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok(
  $$ insert into public.content_items (id, business_id, owner_id, title, content_type) values
       ('7c000000-0000-0000-0000-000000000001', '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', 'Cashew reel', 'REEL'),
       ('7c000000-0000-0000-0000-000000000002', '7aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '71111111-1111-1111-1111-111111111111', 'Cashew post', 'POST') $$,
  'owner A creates a reel and a post'
);
select lives_ok(
  $$ update public.content_items set ai_video_plan = '{"version": 1, "parts": [{"summary": "भाग 1"}, {"summary": "भाग 2"}]}'
     where id = '7c000000-0000-0000-0000-000000000001' $$,
  'the owner saves AI video parts on a reel'
);
select throws_ok(
  $$ update public.content_items set ai_video_plan = '{"version": 1, "parts": [{"summary": "भाग 1"}]}' where id = '7c000000-0000-0000-0000-000000000002' $$,
  '23514', null, 'only reels can store AI video parts'
);
select throws_ok(
  $$ update public.content_items set ai_video_plan = '{"version": 1, "parts": []}' where id = '7c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'AI video parts need at least one part'
);
select throws_ok(
  $$ update public.content_items set ai_video_plan = jsonb_build_object('parts', (select jsonb_agg(jsonb_build_object('n', g)) from generate_series(1, 9) g))
     where id = '7c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a reel has at most 8 AI video parts'
);
select set_config('request.jwt.claims', '{"sub": "72222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.content_items where ai_video_plan is not null), 0, 'another owner sees no AI video parts');
update public.content_items set ai_video_plan = null where id = '7c000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claims', '{"sub": "71111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(
  (select jsonb_array_length(ai_video_plan -> 'parts') from public.content_items where id = '7c000000-0000-0000-0000-000000000001'), 2,
  'another owner cannot remove the AI video parts'
);

select * from finish();
rollback;
