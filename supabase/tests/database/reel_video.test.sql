-- Phase 9: reel videos are VIDEO media assets (MP4 in the owner's videos/ folder, up to 50 MB); pictures stay
-- small and are never MP4; MP4 uploads are accepted only in the owner's videos/ or publishing/ folder.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(11);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('81111111-1111-1111-1111-111111111111', 'rv-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('82222222-2222-2222-2222-222222222222', 'rv-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'RV A Kirana', 'grocery', now()),
  ('8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '82222222-2222-2222-2222-222222222222', 'RV B Mobiles', 'mobile_shop', now());
insert into public.content_items (id, business_id, owner_id, title, content_type) values
  ('8c000000-0000-0000-0000-000000000001', '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'Diwali reel', 'REEL');

select ok(
  (select 'video/mp4' = any(allowed_mime_types) and file_size_limit = 50000000 from storage.buckets where id = 'business-media'),
  'the private bucket accepts MP4 files up to 50 MB'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "81111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.media_assets (business_id, content_item_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '8c000000-0000-0000-0000-000000000001', 'VIDEO', 'TEMPLATE_RENDERED',
             '81111111-1111-1111-1111-111111111111/videos/8c000000-0000-0000-0000-000000000001/a.mp4', 'video/mp4', 720, 1280, 40000000) $$,
  'a 40 MB MP4 in the owner''s videos folder is a valid reel video'
);
select throws_ok(
  $$ insert into public.media_assets (business_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'VIDEO', 'TEMPLATE_RENDERED', '81111111-1111-1111-1111-111111111111/b.mp4', 'video/mp4', 720, 1280, 1000) $$,
  '23514', null, 'a video outside the videos folder is refused'
);
select throws_ok(
  $$ insert into public.media_assets (business_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'VIDEO', 'TEMPLATE_RENDERED', '81111111-1111-1111-1111-111111111111/videos/c.png', 'image/png', 720, 1280, 1000) $$,
  '23514', null, 'a video must be an MP4'
);
select throws_ok(
  $$ insert into public.media_assets (business_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'IMAGE', 'UPLOAD', '81111111-1111-1111-1111-111111111111/videos/d.mp4', 'video/mp4', 720, 1280, 1000) $$,
  '23514', null, 'a picture can never be an MP4'
);
select throws_ok(
  $$ insert into public.media_assets (business_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'IMAGE', 'UPLOAD', '81111111-1111-1111-1111-111111111111/e.png', 'image/png', 720, 1280, 4000000) $$,
  '23514', null, 'pictures stay limited to 3.5 MB'
);
select throws_ok(
  $$ insert into public.media_assets (business_id, content_item_id, asset_type, source_type, storage_path, mime_type, width, height, file_size)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '8c000000-0000-0000-0000-000000000001', 'VIDEO', 'TEMPLATE_RENDERED',
             '81111111-1111-1111-1111-111111111111/videos/f.mp4', 'video/mp4', 720, 1280, 60000000) $$,
  '23514', null, 'videos are limited to 50 MB'
);

-- Storage: MP4 uploads only in the owner's own videos/ or publishing/ folder.
select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('business-media', '81111111-1111-1111-1111-111111111111/videos/x/g.mp4', '81111111-1111-1111-1111-111111111111') $$,
  'the owner may upload an MP4 into their videos folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('business-media', '81111111-1111-1111-1111-111111111111/h.mp4', '81111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'an MP4 outside the videos/publishing folders is refused'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner_id) values ('business-media', '82222222-2222-2222-2222-222222222222/videos/x/i.mp4', '81111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'nobody can upload into another owner''s folder'
);

-- Owner B sees none of A's videos.
select set_config('request.jwt.claims', '{"sub": "82222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.media_assets where asset_type = 'VIDEO'), 0, 'another owner sees no videos');

select * from finish();
rollback;
