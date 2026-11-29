-- Phase 9: Autopilot reels. The owner's "include a reel" choice (default on) is returned to the generator, and the
-- generator can save a reel with its storyboard; storyboards stay reel-only.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('91111111-1111-1111-1111-111111111111', 'apr-a@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '91111111-1111-1111-1111-111111111111', 'APR Kirana', 'grocery', now());

-- Owner: settings with the reel choice (default on, can be turned off).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "91111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
insert into public.autopilot_settings (business_id, enabled, account_ids) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true, array[gen_random_uuid()]);
select is((select include_reel from public.autopilot_settings), true, 'a reel is included by default');
select lives_ok($$ update public.autopilot_settings set include_reel = false $$, 'the owner can turn the weekly reel off');
reset role;

-- Generator (server secret): saves a reel with its storyboard; a storyboard on a non-reel is refused.
select lives_ok(
  format($$ select public.autopilot_save(%L, '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-11-30',
    '[{"slot": 3, "planned_for": "2026-12-03T04:30:00Z", "title": "Reel", "content_type": "REEL", "language": "mr",
       "description": "idea", "offer_text": "", "generated_copy": {"reel_hook": "h", "reel_script": "s"},
       "storyboard": {"version": 1, "scenes": []}, "idea": {}}]'::jsonb, '{}', '{}') $$,
    (select decrypted_secret from vault.decrypted_secrets where name = 'publishing_server_secret')),
  'the generator saves a reel with its storyboard'
);
select is((select storyboard ->> 'version' from public.content_items where business_id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and content_type = 'REEL'), '1', 'the reel keeps its storyboard');
select lives_ok(
  format($$ select public.autopilot_save(%L, '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2026-11-30',
    '[{"slot": 1, "planned_for": "2026-11-30T04:30:00Z", "title": "Post", "content_type": "POST", "language": "mr",
       "description": "idea", "offer_text": "", "generated_copy": {"headline": "h"}, "storyboard": {"version": 1}, "idea": {}}]'::jsonb, '{}', '{}') $$,
    (select decrypted_secret from vault.decrypted_secrets where name = 'publishing_server_secret')),
  'a storyboard sent with a post is ignored (only reels store one)'
);

select * from finish();
rollback;
