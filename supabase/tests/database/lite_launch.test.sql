-- Phase 10, Lite launch (owner's decisions 2026-12-11): the finish mark ("सगळं तयार!" seen, keeps the Lite | Pro
-- switch) is written only by the server through setup_mark_finished(); while the Meta app is not Live the free
-- Starter month does not need Facebook and Instagram (p_social_required = false, passed by the server).
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back (including the test Vault secret).

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('f1111111-1111-1111-1111-111111111111', 'll-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('f2222222-2222-2222-2222-222222222222', 'll-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at, google_business_url) values
  ('faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f1111111-1111-1111-1111-111111111111', 'LL A Kirana', 'grocery', now(), 'https://maps.app.goo.gl/llA'),
  ('fbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'f2222222-2222-2222-2222-222222222222', 'LL B Mobiles', 'mobile_shop', now(), null);
insert into public.business_setup (business_id, owner_id, setup_path, google_review_url) values
  ('faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f1111111-1111-1111-1111-111111111111', 'MANUAL', 'https://g.page/r/llA/review');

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

-- ---------------------------------------------------------------------------
-- The finish mark: owners cannot write it themselves
-- ---------------------------------------------------------------------------
select ok(not has_column_privilege('authenticated', 'public.business_setup', 'completed_at', 'UPDATE'), 'owners cannot update the finish mark');
select ok(not has_column_privilege('authenticated', 'public.business_setup', 'completed_at', 'INSERT'), 'owners cannot set the finish mark on insert');
select ok(not has_function_privilege('anon', 'public.setup_mark_finished(text)', 'execute'), 'visitors cannot run the finish mark');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "f1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$ update public.business_setup set completed_at = now() $$,
  '42501', null, 'an owner cannot give themselves the finish mark'
);
select lives_ok(
  $$ update public.business_setup set later_steps = '{INSTAGRAM}' $$,
  'the owner can still change the rest of the setup'
);
select throws_ok(
  $$ select public.setup_mark_finished('not-the-server-secret-0123456789abcdef') $$,
  '42501', null, 'without the server secret nobody can write the finish mark'
);
select isnt(public.setup_mark_finished((select v from secret)), null, 'the server writes the finish mark for the signed-in owner');
reset role;
select isnt((select completed_at from public.business_setup where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'), null, 'the finish mark is saved');
update public.business_setup set completed_at = '2026-12-01T10:00:00Z' where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "f1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.setup_mark_finished((select v from secret)), '2026-12-01T10:00:00Z'::timestamptz, 'finishing again keeps the first time');
select set_config('request.jwt.claims', '{"sub": "f2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select throws_ok(
  $$ select public.setup_mark_finished((select v from secret)) $$,
  'P0002', 'setup:not_started', 'an owner who has not chosen a setup path cannot be marked finished'
);
reset role;

-- ---------------------------------------------------------------------------
-- The free Starter month while the Meta app is not Live
-- ---------------------------------------------------------------------------
-- A paid Lite order and an Automatic setup with the website online, the Maps link and the review link, but no
-- Facebook or Instagram (only Meta's testers can connect them before the app is Live).
update public.business_setup set setup_path = 'AUTOMATIC' where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
insert into public.billing_orders (business_id, owner_id, product_id, provider, provider_order_id, amount_paise, currency)
values ('faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f1111111-1111-1111-1111-111111111111', (select id from public.billing_products where slug = 'lite-setup'), 'mock', 'order_LL1', 104900, 'INR');
insert into public.shop_websites (business_id, owner_id, slug, status, snapshot, approved_at, published_at, paid_until) values
  ('faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f1111111-1111-1111-1111-111111111111', 'll-a-kirana', 'PUBLISHED', '{"name": "LL A"}', now(), now(), now() + interval '12 months');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "f1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(
  (select public.billing_grant_free_month((select v from secret), 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') ->> 'reason'),
  'setup', 'by default (Meta app Live) Facebook and Instagram are still needed'
);
select is(
  (select public.billing_grant_free_month((select v from secret), 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true) ->> 'reason'),
  'setup', 'with Facebook and Instagram required, the month waits for them'
);
select throws_ok(
  $$ select public.billing_grant_free_month('not-the-server-secret-0123456789abcdef', 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false) $$,
  '42501', null, 'without the server secret nobody can skip the Facebook and Instagram check'
);
select is(
  (select public.billing_grant_free_month((select v from secret), 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false) ->> 'granted'),
  'true', 'while the Meta app is not Live the month is given without Facebook and Instagram'
);
reset role;

-- The other required steps still count: no website online, no month.
delete from public.billing_free_months where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
delete from public.business_subscriptions where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.shop_websites set status = 'DRAFT' where business_id = 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "f1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(
  (select public.billing_grant_free_month((select v from secret), 'faaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false) ->> 'reason'),
  'setup', 'skipping Facebook and Instagram never skips the website, Google or the review link'
);
reset role;
select ok(not has_function_privilege('anon', 'public.billing_grant_free_month(text, uuid, boolean)', 'execute'), 'visitors cannot run the free month grant');

select * from finish();
rollback;
