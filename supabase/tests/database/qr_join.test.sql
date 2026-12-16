-- Competitor features stage 33: the shop's join page behind the "join for offers" QR. One random code per shop, made
-- only for its owner (a new one stops the old); the page shows only the shop's name, place and number; only the
-- DukaanSathi server (server secret) adds the customer, as 'qr_join', Indian mobiles only, never past 500 customers,
-- never changing a customer already in the list; owners cannot record 'qr_join' themselves.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(35);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('33a11111-1111-1111-1111-111111111111', 's33-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('33b22222-2222-2222-2222-222222222222', 's33-b@test.local', 'authenticated', 'authenticated', '{}'),
  ('33c33333-3333-3333-3333-333333333333', 's33-c@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, village, district, whatsapp_number, content_language, onboarding_completed_at) values
  ('33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33a11111-1111-1111-1111-111111111111', 'S33 A Kirana', 'grocery', 'Karmala', 'solapur', '+919800000301', 'mr', now()),
  ('33bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33b22222-2222-2222-2222-222222222222', 'S33 B Kirana', 'grocery', null, null, null, null, now()),
  ('33cccccc-cccc-cccc-cccc-cccccccccccc', '33c33333-3333-3333-3333-333333333333', 'S33 C Kirana', 'grocery', null, null, null, 'en', null);
-- Shop B has no post language (its owner reads Hindi), a join code and a full list; shop C never finished its profile.
update public.profiles set preferred_language = 'hi' where user_id = '33b22222-2222-2222-2222-222222222222';
insert into public.shop_join_links (business_id, owner_id, code) values
  ('33bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33b22222-2222-2222-2222-222222222222', 'BBBB2222'),
  ('33cccccc-cccc-cccc-cccc-cccccccccccc', '33c33333-3333-3333-3333-333333333333', 'CCCC3333');
insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, opt_in_source)
  select '33bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33b22222-2222-2222-2222-222222222222', '+9197000' || lpad(n::text, 5, '0'), 'in_person'
  from generate_series(1, 500) n;
-- A customer of shop A who said "no".
insert into public.whatsapp_contacts (business_id, owner_id, phone_e164, opt_in_source, opt_in_at, opted_out_at, opted_out_by) values
  ('33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33a11111-1111-1111-1111-111111111111', '+919800000399', 'paper', now() - interval '2 days', now() - interval '1 day', 'customer');

do $$
begin
  if exists (select 1 from vault.secrets where name = 'publishing_server_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'publishing_server_secret'), 'test-server-secret-0123456789abcdef0123456789');
  else
    perform vault.create_secret('test-server-secret-0123456789abcdef0123456789', 'publishing_server_secret');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Table and privileges
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.shop_join_links'::regclass), 'join links have row-level security');
select ok(has_table_privilege('authenticated', 'public.shop_join_links', 'SELECT'), 'owners read their join link');
select ok(not has_table_privilege('authenticated', 'public.shop_join_links', 'INSERT')
      and not has_table_privilege('authenticated', 'public.shop_join_links', 'UPDATE')
      and not has_table_privilege('authenticated', 'public.shop_join_links', 'DELETE'), 'owners never write join links directly');
select ok(not has_table_privilege('anon', 'public.shop_join_links', 'SELECT'), 'visitors cannot list join codes');
select ok(has_function_privilege('anon', 'public.public_join_shop(text)', 'execute')
      and has_function_privilege('anon', 'public.customer_join(text, text, text, text)', 'execute'), 'the join page works signed out');
select ok(not has_function_privilege('anon', 'public.join_link_my_code(boolean)', 'execute'), 'visitors cannot make join codes');
select ok(not has_function_privilege('authenticated', 'public.whatsapp_contacts_qr_join_guard()', 'execute'), 'owners cannot call the guard');

-- ---------------------------------------------------------------------------
-- Owner A makes the shop's join code
-- ---------------------------------------------------------------------------
create temp table s33_codes (label text primary key, code text);
grant all on s33_codes to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "33a11111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

insert into s33_codes values ('first', public.join_link_my_code());
select ok((select code from s33_codes where label = 'first') ~ '^[A-HJ-NP-Z2-9]{8}$', 'the code is 8 letters from the safe alphabet');
select is(public.join_link_my_code(), (select code from s33_codes where label = 'first'), 'the same code comes back next time');
select is((select count(*)::int from public.shop_join_links), 1, 'the owner sees only their own join link');
insert into s33_codes values ('new', public.join_link_my_code(true));
select isnt((select code from s33_codes where label = 'new'), (select code from s33_codes where label = 'first'), 'a new code on request');
select is((select count(*)::int from public.shop_join_links where code = (select code from s33_codes where label = 'first')), 0, 'the old code is gone');

select throws_ok($$ insert into public.whatsapp_contacts (business_id, phone_e164, opt_in_source)
  values ('33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '+919800000302', 'qr_join') $$, '42501', null, 'owners cannot record a QR join themselves');
select lives_ok($$ insert into public.whatsapp_contacts (business_id, phone_e164, opt_in_source)
  values ('33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '+919800000302', 'in_person') $$, 'owners still add customers they met');
select throws_ok($$ update public.whatsapp_contacts set opt_in_source = 'qr_join' where phone_e164 = '+919800000302' $$,
  '42501', null, 'owners cannot turn a customer into a QR join');

-- Owner B sees only their own link.
select set_config('request.jwt.claims', '{"sub": "33b22222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.shop_join_links where business_id = '33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), 0, 'another owner cannot see the code');

-- ---------------------------------------------------------------------------
-- A customer scans the QR (signed out)
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select results_eq($$ select shop_name, village, whatsapp_number, content_language from public.public_join_shop((select code from s33_codes where label = 'new')) $$,
  $$ values ('S33 A Kirana'::text, 'Karmala'::text, '+919800000301'::text, 'mr'::text) $$, 'the join page shows the shop name, place, number and language');
select is((select count(*)::int from public.public_join_shop(lower((select code from s33_codes where label = 'new')))), 1, 'small letters work too');
select is((select count(*)::int from public.public_join_shop((select code from s33_codes where label = 'first'))), 0, 'the old QR no longer opens the page');
select is((select count(*)::int from public.public_join_shop('CCCC3333')), 0, 'a shop that has not finished its profile has no page');
select is((select content_language from public.public_join_shop('BBBB2222')), 'hi', 'without a post language the page speaks the owner''s app language, like the QR picture');

select throws_ok($$ select public.customer_join('wrong-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+919800000333', null) $$,
  '42501', null, 'only the DukaanSathi server adds customers');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', 'ZZZZ9999', '+919800000333', null), 'invalid', 'an unknown code adds nobody');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'first'), '+919800000333', null), 'invalid', 'the old code adds nobody');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', 'CCCC3333', '+919800000333', null), 'invalid', 'an unfinished shop adds nobody');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+15551234567', null), 'bad_phone', 'only Indian mobiles');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+919800000333', repeat('x', 81)), 'bad_name', 'names up to 80 letters');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+919800000333', '  Ramesh   Patil '), 'joined', 'the customer joins');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+919800000333', 'Someone else'), 'joined', 'joining again gives the same answer');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', (select code from s33_codes where label = 'new'), '+919800000399', 'Said no'), 'joined', 'a customer who said no gets the same answer');
select is(public.customer_join('test-server-secret-0123456789abcdef0123456789', 'BBBB2222', '+919800000334', null), 'full', 'never past 500 customers');

reset role;
select results_eq($$ select owner_id, name, opt_in_source, opted_out_at is null from public.whatsapp_contacts
                    where business_id = '33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and phone_e164 = '+919800000333' $$,
  $$ values ('33a11111-1111-1111-1111-111111111111'::uuid, 'Ramesh Patil'::text, 'qr_join'::text, true) $$,
  'the customer is in the shop''s own list once, with their tidied name, as a QR join');
select results_eq($$ select opt_in_source, opted_out_by, name from public.whatsapp_contacts where phone_e164 = '+919800000399' $$,
  $$ values ('paper'::text, 'customer'::text, null::text) $$, 'a customer who said no is never opted back in or changed');
select is((select count(*)::int from public.whatsapp_contacts where business_id = '33bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'), 500, 'the full list did not grow');

delete from public.businesses where id = '33aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
select is((select count(*)::int from public.shop_join_links where owner_id = '33a11111-1111-1111-1111-111111111111'), 0, 'the join link goes with the shop');

select * from finish();
rollback;
