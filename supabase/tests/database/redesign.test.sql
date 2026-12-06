-- Dashboard redesign (owner's request 2026-12-06): Brand Kit (logo + colours on businesses) and weekly posting slots.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('81111111-1111-1111-1111-111111111111', 'rd-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('82222222-2222-2222-2222-222222222222', 'rd-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'RD A Kirana', 'grocery', now()),
  ('8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '82222222-2222-2222-2222-222222222222', 'RD B Mobiles', 'mobile_shop', now());
insert into public.media_assets (id, business_id, owner_id, asset_type, source_type, status, storage_path, mime_type, width, height, file_size) values
  ('8c000000-0000-0000-0000-00000000000a', '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'IMAGE', 'UPLOAD', 'READY',
   '81111111-1111-1111-1111-111111111111/logo.png', 'image/png', 512, 512, 2048),
  ('8c000000-0000-0000-0000-00000000000b', '8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '82222222-2222-2222-2222-222222222222', 'IMAGE', 'UPLOAD', 'READY',
   '82222222-2222-2222-2222-222222222222/logo.png', 'image/png', 512, 512, 2048);

-- ---------------------------------------------------------------------------
-- Brand Kit
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "81111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ update public.businesses set brand_primary_color = '#023f2e', brand_accent_color = '#f59e0b', logo_asset_id = '8c000000-0000-0000-0000-00000000000a'
     where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'the owner can save brand colours and use their own picture as the logo'
);
select throws_ok(
  $$ update public.businesses set brand_primary_color = 'green' where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a colour must be a #rrggbb value'
);
select throws_ok(
  $$ update public.businesses set brand_accent_color = '#F59E0B' where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'colours are stored in lower case'
);
select throws_ok(
  $$ update public.businesses set logo_asset_id = '8c000000-0000-0000-0000-00000000000b' where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23503', null, 'another owner''s picture cannot be the logo'
);
reset role;

-- Deleting the logo picture keeps the shop and clears only the logo.
delete from public.media_assets where id = '8c000000-0000-0000-0000-00000000000a';
select results_eq(
  $$ select logo_asset_id, brand_primary_color from public.businesses where id = '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  $$ values (null::uuid, '#023f2e'::text) $$,
  'deleting the logo picture clears only the logo'
);

-- ---------------------------------------------------------------------------
-- Weekly posting slots
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.posting_slots'::regclass), 'posting_slots has row level security');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "81111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time) values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, '19:00'), ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 5, '19:00') $$,
  'the owner can add weekly posting slots'
);
select is((select owner_id from public.posting_slots where weekday = 1), '81111111-1111-1111-1111-111111111111'::uuid, 'the owner comes from the session');
select throws_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time) values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, '19:00') $$,
  '23505', null, 'the same weekly slot cannot be added twice'
);
select throws_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time) values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 8, '19:00') $$,
  '23514', null, 'weekday is 1 (Monday) to 7 (Sunday)'
);
select throws_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time) values ('8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, '10:00') $$,
  '42501', null, 'nobody can add slots to another owner''s shop'
);
select throws_ok(
  $$ update public.posting_slots set slot_time = '20:00' where weekday = 1 $$,
  '42501', null, 'slots are added and removed, never edited'
);

-- The limit: 21 slots per shop.
select lives_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time)
     select '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, d, make_time(h, 0, 0) from generate_series(1, 7) d, generate_series(6, 7) h
     union all select '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, d, '21:00'::time from generate_series(1, 5) d $$,
  'up to 21 slots per shop'
);
select throws_ok(
  $$ insert into public.posting_slots (business_id, weekday, slot_time) values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 6, '22:00') $$,
  'P0001', 'posting slot limit reached', 'the 22nd slot is refused'
);

-- Another owner sees and removes nothing of A's.
select set_config('request.jwt.claims', '{"sub": "82222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.posting_slots), 0, 'another owner cannot read the slots');
delete from public.posting_slots;
reset role;
select is((select count(*)::int from public.posting_slots where owner_id = '81111111-1111-1111-1111-111111111111'), 21, 'another owner cannot remove the slots');

select * from finish();
rollback;
