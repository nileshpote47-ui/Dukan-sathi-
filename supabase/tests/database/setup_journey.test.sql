-- Phase 10, Stage D: setup journey (path, later steps, Google review link), one-page website (draft, publish only on
-- the Automatic path, public snapshot, closed), and the AI setup question counter (per IST day and per minute).
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(52);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('d1111111-1111-1111-1111-111111111111', 'sj-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('d2222222-2222-2222-2222-222222222222', 'sj-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'SJ A Kirana', 'grocery', now()),
  ('dbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'd2222222-2222-2222-2222-222222222222', 'SJ B Mobiles', 'mobile_shop', now());

-- ---------------------------------------------------------------------------
-- business_setup
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.business_setup (business_id, setup_path) values ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'MANUAL') $$,
  'the owner can choose Manual setup'
);
select ok(
  (select path_chosen_at is not null and owner_id = 'd1111111-1111-1111-1111-111111111111' from public.business_setup),
  'choosing a path records when, for the signed-in owner'
);
select throws_ok(
  $$ update public.business_setup set setup_path = 'AUTOMATIC' $$,
  '42501', null, 'the owner cannot give themselves Automatic setup'
);
select throws_ok(
  $$ update public.business_setup set path_chosen_at = now() - interval '1 day' $$,
  '42501', null, 'the owner cannot change when the path was chosen'
);
select lives_ok(
  $$ update public.business_setup set later_steps = array['WEBSITE', 'GOOGLE_PROFILE'],
            google_review_url = 'https://g.page/r/sj-a-kirana/review', google_submitted_at = now() $$,
  'the owner can put steps off, add a review link and say the profile was sent to Google'
);
select throws_ok(
  $$ update public.business_setup set later_steps = array['TWITTER'] $$,
  '23514', null, 'only known steps can be put off'
);
select throws_ok(
  $$ update public.business_setup set google_review_url = 'http://g.page/r/sj-a-kirana/review' $$,
  '23514', null, 'the review link must be https'
);
select throws_ok(
  $$ insert into public.business_setup (business_id, setup_path) values ('dbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'MANUAL') $$,
  null, null, 'an owner cannot start setup for another shop'
);

select set_config('request.jwt.claims', '{"sub": "d2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is_empty($$ select 1 from public.business_setup $$, 'another owner cannot see the setup');
select is_empty(
  $$ update public.business_setup set later_steps = '{}' where business_id = 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' returning 1 $$,
  'another owner cannot change the setup'
);
reset role;

-- The payment flow (Stage E) writes AUTOMATIC as the table owner; the owner can then not go back to Manual.
update public.business_setup set setup_path = 'AUTOMATIC' where business_id = 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$ update public.business_setup set setup_path = 'MANUAL' $$,
  '42501', null, 'the owner cannot leave Automatic setup'
);
select lives_ok(
  $$ update public.business_setup set later_steps = '{}' $$,
  'the owner can still change the rest on Automatic'
);
-- Competitor features stage 26: the optional WhatsApp Business step can be put off too.
select lives_ok(
  $$ update public.business_setup set later_steps = array['WHATSAPP']; update public.business_setup set later_steps = '{}' $$,
  'the WhatsApp Business step can be put off'
);
reset role;

set local role anon;
select throws_ok($$ select 1 from public.business_setup $$, '42501', null, 'visitors cannot read setup rows');
reset role;

-- ---------------------------------------------------------------------------
-- shop_websites
-- ---------------------------------------------------------------------------
-- B is on Manual (no Automatic): B's website can be a draft but never public.
insert into public.business_setup (business_id, owner_id, setup_path)
values ('dbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'd2222222-2222-2222-2222-222222222222', 'MANUAL');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select lives_ok(
  $$ insert into public.shop_websites (business_id, slug) values ('dbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'sj-b-mobiles') $$,
  'an owner can start a draft website'
);
select throws_ok(
  $$ update public.shop_websites set status = 'PUBLISHED', snapshot = '{"name": "SJ B"}', approved_at = now(), published_at = now() $$,
  '42501', null, 'a website goes public only on the Automatic path'
);
select throws_ok(
  $$ update public.shop_websites set slug = 'admin' $$,
  '23514', null, 'reserved names cannot be a website address'
);
select throws_ok($$ update public.shop_websites set slug = 'SJ-B' $$, '23514', null, 'addresses are lowercase');
select throws_ok($$ update public.shop_websites set slug = 'sj--b' $$, '23514', null, 'no double hyphens');
select throws_ok($$ update public.shop_websites set slug = 'sj' $$, '23514', null, 'at least 3 characters');
select is(public.shop_website_slug_free('sj-b-mobiles'), true, 'an owner''s own address counts as free for them');
select is(public.shop_website_slug_free('admin'), false, 'reserved names are never free');

select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.shop_website_slug_free('SJ-B-Mobiles '), false, 'another shop''s address is taken (case and spaces ignored)');
select throws_ok(
  $$ insert into public.shop_websites (business_id, slug) values ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'sj-b-mobiles') $$,
  '23505', null, 'two shops cannot share an address'
);
select is_empty($$ select 1 from public.shop_websites $$, 'an owner cannot see another shop''s website row');
select lives_ok(
  $$ insert into public.shop_websites (business_id, slug, template) values ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'sj-a-kirana', 'bright') $$,
  'A starts a draft'
);
select throws_ok(
  $$ update public.shop_websites set status = 'PUBLISHED', published_at = now() $$,
  '23514', null, 'a public website needs an approved snapshot'
);
select lives_ok(
  $$ update public.shop_websites set status = 'PUBLISHED', snapshot = '{"name": "SJ A Kirana", "city": "Pune"}',
            approved_at = now(), published_at = now() $$,
  'on the Automatic path an approved website goes public'
);
select is_empty(
  $$ delete from public.shop_websites returning 1 $$,
  'a public website cannot be deleted by the owner'
);
select throws_ok(
  $$ update public.shop_websites set status = 'CLOSED' $$,
  '42501', null, 'the owner cannot close a website (the server does that)'
);
reset role;

set local role anon;
select results_eq(
  $$ select status, template, snapshot ->> 'name' from public.public_shop_website('SJ-A-Kirana') $$,
  $$ values ('PUBLISHED'::text, 'bright'::text, 'SJ A Kirana'::text) $$,
  'visitors see the approved snapshot of a public website'
);
select is_empty($$ select 1 from public.public_shop_website('sj-b-mobiles') $$, 'visitors see nothing of a draft');
select is_empty($$ select 1 from public.public_shop_website('no-such-shop') $$, 'visitors see nothing of an unknown address');
select throws_ok($$ select 1 from public.shop_websites $$, '42501', null, 'visitors cannot read website rows');
select ok(not has_function_privilege('anon', 'public.shop_website_slug_free(text)', 'execute'), 'visitors cannot check addresses');
reset role;

-- The server closes A's website (Stage E): visitors learn only that it is closed.
update public.shop_websites set status = 'CLOSED' where business_id = 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
set local role anon;
select results_eq(
  $$ select status, template, snapshot, published_at from public.public_shop_website('sj-a-kirana') $$,
  $$ values ('CLOSED'::text, null::text, null::jsonb, null::timestamptz) $$,
  'a closed website shows no shop details'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$ update public.shop_websites set status = 'PUBLISHED' $$,
  '42501', null, 'the owner cannot reopen a closed website'
);
reset role;

select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'shop-websites' $$,
  $$ values (true, 2097152::bigint, array['image/webp']) $$,
  'website pictures: public bucket, 2 MB, WebP only'
);

-- ---------------------------------------------------------------------------
-- setup_questions: 10 per shop per IST day, 3 per minute (limits come from lib/config/setup.ts)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.setup_question_begin('GENERAL', 10, 3) ->> 'remaining', '9', 'the first question of the day leaves 9');
select is(
  (select count(*)::int from (select public.setup_question_begin('FACEBOOK', 10, 3) union all select public.setup_question_begin('WHATSAPP', 10, 3)) q),
  2, 'two more questions (WhatsApp Business is a known step)'
);
select is(public.setup_question_begin('GENERAL', 10, 3) ->> 'reason', 'minute', 'a fourth question in one minute waits');
select is(public.setup_question_begin('GENERAL', 3, 20) ->> 'reason', 'day', 'the day limit stops further questions');
select throws_ok(
  $$ insert into public.setup_questions (business_id, owner_id, step) values ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'GENERAL') $$,
  '42501', null, 'owners cannot write question rows directly'
);
select throws_ok($$ select public.setup_question_begin('TWITTER', 10, 3) $$, '22023', null, 'only known steps');
select throws_ok($$ select id from public.setup_questions $$, '42501', null, 'owners cannot read the question rows (so they cannot learn the ids)');
reset role;
select set_config('test.question_id', (select id::text from public.setup_questions order by id limit 1), true);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d2222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select throws_ok($$ select 1 from public.setup_questions $$, '42501', null, 'another owner cannot see the questions');
select public.setup_question_release(current_setting('test.question_id')::uuid);
reset role;
select is((select count(*)::int from public.setup_questions), 3, 'another owner cannot give back the questions');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select lives_ok(
  $$ select public.setup_question_release(current_setting('test.question_id')::uuid) $$,
  'a failed answer gives the question back'
);
reset role;
select is((select count(*)::int from public.setup_questions), 2, 'the question given back is no longer counted');

-- A question can only be given back soon after it was asked (an answer that fails does so within seconds).
insert into public.setup_questions (id, business_id, owner_id, step, asked_at) values
  ('dddddddd-0000-0000-0000-000000000001', 'daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'GENERAL', now() - interval '3 minutes');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select public.setup_question_release('dddddddd-0000-0000-0000-000000000001');
reset role;
select is(
  (select count(*)::int from public.setup_questions where id = 'dddddddd-0000-0000-0000-000000000001'), 1,
  'an older question cannot be given back'
);
delete from public.setup_questions where id = 'dddddddd-0000-0000-0000-000000000001';

-- Yesterday (IST) does not count today; rows older than two days are cleaned up.
insert into public.setup_questions (business_id, owner_id, step, asked_at) values
  ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'GENERAL',
   (date_trunc('day', now() at time zone 'Asia/Kolkata')) at time zone 'Asia/Kolkata' - interval '1 second'),
  ('daaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'GENERAL', now() - interval '3 days');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "d1111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.setup_question_begin('GENERAL', 3, 20) ->> 'remaining', '0', 'questions from before IST midnight do not count today');
reset role;
select is(
  (select count(*)::int from public.setup_questions where asked_at < now() - interval '2 days'),
  0, 'old question rows are removed'
);

select * from finish();
rollback;
