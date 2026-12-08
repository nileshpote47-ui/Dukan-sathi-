-- Phase 10, Stage C: Lite/Pro mode on profiles, weekly opening hours, products and services.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(37);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('91111111-1111-1111-1111-111111111111', 'lp-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('92222222-2222-2222-2222-222222222222', 'lp-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '91111111-1111-1111-1111-111111111111', 'LP A Kirana', 'grocery', now()),
  ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '92222222-2222-2222-2222-222222222222', 'LP B Mobiles', 'mobile_shop', now());
insert into public.media_assets (id, business_id, owner_id, asset_type, source_type, status, storage_path, mime_type, width, height, file_size) values
  ('9c000000-0000-0000-0000-00000000000a', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '91111111-1111-1111-1111-111111111111', 'IMAGE', 'UPLOAD', 'READY',
   '91111111-1111-1111-1111-111111111111/rice.png', 'image/png', 512, 512, 2048),
  ('9c000000-0000-0000-0000-00000000000c', '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '91111111-1111-1111-1111-111111111111', 'IMAGE', 'UPLOAD', 'FAILED',
   '91111111-1111-1111-1111-111111111111/broken.png', 'image/png', 512, 512, 2048),
  ('9c000000-0000-0000-0000-00000000000b', '9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '92222222-2222-2222-2222-222222222222', 'IMAGE', 'UPLOAD', 'READY',
   '92222222-2222-2222-2222-222222222222/phone.png', 'image/png', 512, 512, 2048);

-- ---------------------------------------------------------------------------
-- Mode preference and the Pro switch grant
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "91111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ update public.profiles set preferred_mode = 'LITE' where user_id = '91111111-1111-1111-1111-111111111111' $$,
  'the owner can save their mode preference'
);
select throws_ok(
  $$ update public.profiles set preferred_mode = 'BASIC' where user_id = '91111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'the mode is LITE or PRO'
);
select throws_ok(
  $$ update public.profiles set pro_switch_granted_at = now() where user_id = '91111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'the owner cannot give themselves the Pro switch'
);
select lives_ok(
  $$ update public.profiles set full_name = 'LP Owner A', phone = '9876543210', preferred_language = 'mr', product_update_emails = false
     where user_id = '91111111-1111-1111-1111-111111111111' $$,
  'the owner can still change the rest of their profile'
);
select throws_ok(
  $$ select public.grant_pro_switch_to_active_owners() $$,
  '42501', null, 'owners cannot run the Pro switch grant'
);
reset role;

select ok(not has_column_privilege('authenticated', 'public.profiles', 'pro_switch_granted_at', 'INSERT'), 'the grant column cannot be set on insert');
select ok(not has_function_privilege('anon', 'public.grant_pro_switch_to_active_owners()', 'execute'), 'visitors cannot run the Pro switch grant');

-- A has a paid plan, B is on Free with no posts: only A keeps the switch.
insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id, current_period_start, current_period_end)
select '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '91111111-1111-1111-1111-111111111111', id, 'ACTIVE', 'mock', 'lp-test-sub-a', now(), now() + interval '30 days'
from public.billing_plans where slug = 'starter';
select ok(public.grant_pro_switch_to_active_owners() >= 1, 'the grant runs');
select isnt((select pro_switch_granted_at from public.profiles where user_id = '91111111-1111-1111-1111-111111111111'), null, 'an owner with a paid plan keeps the switch');
select is((select pro_switch_granted_at from public.profiles where user_id = '92222222-2222-2222-2222-222222222222'), null, 'a new Free owner with no posts starts in Lite');

-- ---------------------------------------------------------------------------
-- Weekly opening hours
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "91111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ update public.businesses set opening_hours_weekly =
       '{"mon": {"open": "08:00", "close": "21:00"}, "tue": {"open": "08:00", "close": "21:00"}, "wed": null,
         "thu": {"open": "08:00", "close": "13:30"}, "fri": {"open": "08:00", "close": "21:00"},
         "sat": {"open": "07:00", "close": "22:00"}, "sun": null}'
     where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'the owner can save open and close times per day, with closed days'
);
select throws_ok(
  $$ update public.businesses set opening_hours_weekly = '{"mon": {"open": "08:00", "close": "21:00"}}' where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'all seven days must be there'
);
select throws_ok(
  $$ update public.businesses set opening_hours_weekly =
       '{"mon": {"open": "21:00", "close": "08:00"}, "tue": null, "wed": null, "thu": null, "fri": null, "sat": null, "sun": null}'
     where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'closing must be after opening'
);
select throws_ok(
  $$ update public.businesses set opening_hours_weekly =
       '{"mon": {"open": "8:00", "close": "21:00"}, "tue": null, "wed": null, "thu": null, "fri": null, "sat": null, "sun": null}'
     where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'times are HH:MM'
);
select throws_ok(
  $$ update public.businesses set opening_hours_weekly =
       '{"mon": {"open": "08:00", "close": "21:00", "note": "x"}, "tue": null, "wed": null, "thu": null, "fri": null, "sat": null, "sun": null}'
     where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'a day holds only open and close'
);
select throws_ok(
  $$ update public.businesses set opening_hours_weekly = '[]' where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '23514', null, 'the hours are an object of days'
);
select is(
  (select opening_hours_weekly -> 'sat' ->> 'close' from public.businesses where id = '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  '22:00', 'the saved hours are kept'
);

-- ---------------------------------------------------------------------------
-- Products and services
-- ---------------------------------------------------------------------------
reset role;
select ok((select relrowsecurity from pg_class where oid = 'public.business_offerings'::regclass), 'business_offerings has row level security');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "91111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.business_offerings (business_id, name, kind, price_text, photo_asset_id)
     values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Basmati rice', 'PRODUCT', '₹90 / kg', '9c000000-0000-0000-0000-00000000000a') $$,
  'the owner can add a product with their own price words and picture'
);
select is((select owner_id from public.business_offerings where name = 'Basmati rice'), '91111111-1111-1111-1111-111111111111'::uuid, 'the owner comes from the session');
select lives_ok(
  $$ insert into public.business_offerings (business_id, name, kind) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Home delivery', 'SERVICE') $$,
  'price and picture are optional'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sugar', 'THING') $$,
  '23514', null, 'the kind is PRODUCT or SERVICE'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', ' S ', 'PRODUCT') $$,
  '23514', null, 'a name has at least two letters'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind, price_text) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sugar', 'PRODUCT', '  ') $$,
  '23514', null, 'an empty price is stored as no price, not blanks'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind, photo_asset_id)
     values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sugar', 'PRODUCT', '9c000000-0000-0000-0000-00000000000b') $$,
  '42501', 'offerings:photo', 'another owner''s picture cannot be used'
);
select throws_ok(
  $$ update public.business_offerings set photo_asset_id = '9c000000-0000-0000-0000-00000000000c' where name = 'Home delivery' $$,
  '42501', 'offerings:photo', 'a picture that failed cannot be used'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind) values ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Planted', 'PRODUCT') $$,
  '23503', null, 'nobody can add to another owner''s shop'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, owner_id, name, kind)
     values ('9bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '92222222-2222-2222-2222-222222222222', 'Planted', 'PRODUCT') $$,
  '42501', null, 'nobody can add in another owner''s name'
);
select throws_ok(
  $$ update public.business_offerings set owner_id = '92222222-2222-2222-2222-222222222222' where name = 'Home delivery' $$,
  '42501', null, 'an item cannot be given to another owner'
);
select lives_ok(
  $$ update public.business_offerings set price_text = '₹95 / kg', sort_order = 1 where name = 'Basmati rice' $$,
  'the owner can change price words and order'
);

-- The limit: 50 per shop.
select lives_ok(
  $$ insert into public.business_offerings (business_id, name, kind)
     select '9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'Item ' || n, 'PRODUCT' from generate_series(1, 48) n $$,
  'up to 50 items per shop'
);
select throws_ok(
  $$ insert into public.business_offerings (business_id, name, kind) values ('9aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Item 51', 'PRODUCT') $$,
  'P0001', 'offerings:limit', 'the 51st item is refused'
);

-- Another owner sees, changes and removes nothing of A's.
select set_config('request.jwt.claims', '{"sub": "92222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.business_offerings), 0, 'another owner cannot read the items');
select is_empty(
  $$ update public.business_offerings set name = 'Hacked' returning id $$,
  'another owner cannot change the items'
);
select is_empty(
  $$ delete from public.business_offerings returning id $$,
  'another owner cannot remove the items'
);

select set_config('request.jwt.claims', '{"sub": "91111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select count(*)::int from public.business_offerings), 50, 'the owner''s items are untouched');
reset role;

-- Deleting the picture keeps the item and clears only its picture.
delete from public.media_assets where id = '9c000000-0000-0000-0000-00000000000a';
select results_eq(
  $$ select photo_asset_id, price_text from public.business_offerings where name = 'Basmati rice' $$,
  $$ values (null::uuid, '₹95 / kg'::text) $$,
  'deleting the picture clears only the item''s picture'
);

select * from finish();
rollback;
