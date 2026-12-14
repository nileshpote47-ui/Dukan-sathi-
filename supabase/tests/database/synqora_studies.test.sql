-- "Synqora अभ्यास": the owner's study requests. One per India-time month (a failed or lost one is not counted), only
-- through the server (server secret), Synqora's signed answer only for a request still waiting, owners read only
-- their own and can remove a study's content without getting a second study that month.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(30);

insert into auth.users (id, email, email_confirmed_at, aud, role, raw_user_meta_data) values
  ('5a111111-1111-1111-1111-111111111111', 'study-a@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('5b222222-2222-2222-2222-222222222222', 'study-b@test.local', now(), 'authenticated', 'authenticated', '{}'),
  ('5c333333-3333-3333-3333-333333333333', 'study-c@test.local', now(), 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('5aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '5a111111-1111-1111-1111-111111111111', 'Study A Kirana', 'grocery', now()),
  ('5bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '5b222222-2222-2222-2222-222222222222', 'Study B Mobiles', 'mobile_shop', now());
-- C has no finished shop profile.
insert into public.businesses (id, owner_id, business_name, business_category) values
  ('5ccccccc-cccc-cccc-cccc-cccccccccccc', '5c333333-3333-3333-3333-333333333333', 'Study C Draft', 'grocery');

create temp table secret as select decrypted_secret as v from vault.decrypted_secrets where name = 'publishing_server_secret';
create temp table ids (name text primary key, id uuid);
grant select on secret to anon, authenticated;
grant select, insert, update on ids to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The table
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.synqora_studies'::regclass), 'row level security is on');
select ok(not has_table_privilege('authenticated', 'public.synqora_studies', 'INSERT'), 'owners cannot add studies themselves');
select ok(not has_table_privilege('authenticated', 'public.synqora_studies', 'UPDATE'), 'owners cannot change studies themselves');
select ok(not has_table_privilege('authenticated', 'public.synqora_studies', 'DELETE'), 'owners remove studies only through the app');
select ok(not has_table_privilege('anon', 'public.synqora_studies', 'SELECT'), 'visitors cannot read studies');

-- ---------------------------------------------------------------------------
-- Asking for a study (the signed-in owner, through the server)
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "5a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok($$ select public.synqora_study_begin('not-the-secret-not-the-secret-not-the-secret', 'offline', 'mr') $$, '42501', null,
  'an owner cannot ask for a study without the server');
select throws_ok($$ select public.synqora_study_begin((select v from secret), 'door-to-door', 'mr') $$, '22023', null,
  'only the listed ways of selling');
select throws_ok($$ select public.synqora_study_begin((select v from secret), 'offline', 'ta') $$, '22023', null,
  'only the app''s languages');

insert into ids select 'first', (public.synqora_study_begin((select v from secret), 'offline', 'mr') ->> 'id')::uuid;
select isnt((select id from ids where name = 'first'), null, 'the first study of the month is claimed');
select is(public.synqora_study_begin((select v from secret), 'offline', 'mr') ->> 'reason', 'pending',
  'only one study at a time');
select is((select status from public.synqora_studies where id = (select id from ids where name = 'first')), 'PENDING',
  'the owner sees the study is being made');

-- Synqora did not accept it: given back, and the owner can ask again.
select lives_ok($$ select public.synqora_study_release((select v from secret), (select id from ids where name = 'first')) $$,
  'a request Synqora did not accept is given back');
select is((select count(*)::int from public.synqora_studies), 0, 'nothing is left of it');
insert into ids select 'second', (public.synqora_study_begin((select v from secret), 'both', 'mr') ->> 'id')::uuid;
select isnt((select id from ids where name = 'second'), null, 'the owner can ask again');

-- Another owner sees nothing of it and cannot give it back.
select set_config('request.jwt.claims', '{"sub": "5b222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.synqora_studies), 0, 'another owner cannot see the study');
select public.synqora_study_release((select v from secret), (select id from ids where name = 'second'));
select is(public.synqora_study_forget((select id from ids where name = 'second')), false, 'another owner cannot remove it');
select set_config('request.jwt.claims', '{"sub": "5c333333-3333-3333-3333-333333333333", "role": "authenticated"}', true);
select throws_ok($$ select public.synqora_study_begin((select v from secret), 'offline', 'mr') $$, '42501', null,
  'a shop must finish its profile first');
reset role;
select is((select status from public.synqora_studies where id = (select id from ids where name = 'second')), 'PENDING',
  'the study is untouched by the other owner');

-- ---------------------------------------------------------------------------
-- Synqora's answer (the callback route has no signed-in owner)
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select public.synqora_study_finish('not-the-secret-not-the-secret-not-the-secret', (select id from ids where name = 'second'), 'READY', '{"basis": "estimated"}') $$,
  '42501', null, 'an answer needs the server secret');
select throws_ok($$ select public.synqora_study_finish((select v from secret), (select id from ids where name = 'second'), 'READY', null) $$,
  '22023', null, 'a ready study must have content');
select is(public.synqora_study_finish((select v from secret), gen_random_uuid(), 'READY', '{"basis": "estimated"}'), 'unknown',
  'an answer for a request DukaanSathi never made is refused');
select is(public.synqora_study_finish((select v from secret), (select id from ids where name = 'second'), 'READY', '{"basis": "estimated", "gaps": []}'), 'saved',
  'the study is saved');
select is(public.synqora_study_finish((select v from secret), (select id from ids where name = 'second'), 'FAILED', null), 'not_pending',
  'a study cannot be replaced afterwards');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "5a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is((select study ->> 'basis' from public.synqora_studies where id = (select id from ids where name = 'second')), 'estimated',
  'the owner reads the study');
select is(public.synqora_study_begin((select v from secret), 'offline', 'mr') ->> 'reason', 'month',
  'one study per month');
select ok((public.synqora_study_begin((select v from secret), 'offline', 'mr') ->> 'next_at')::timestamptz
  = (date_trunc('month', now() at time zone 'Asia/Kolkata') + interval '1 month') at time zone 'Asia/Kolkata',
  'the next study is possible from the 1st of next month, India time');

-- Removing a study removes its content but does not give a second study this month.
select is(public.synqora_study_forget((select id from ids where name = 'second')), true, 'the owner removes the study');
select is((select row(status, study is null)::text from public.synqora_studies where id = (select id from ids where name = 'second')),
  '(DELETED,t)', 'its content is gone');
select is(public.synqora_study_begin((select v from secret), 'offline', 'mr') ->> 'reason', 'month',
  'removing a study does not give a second one this month');
reset role;

-- A failed study is not counted.
update public.synqora_studies set status = 'FAILED', study = null, finished_at = now() where id = (select id from ids where name = 'second');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "5a111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select is(public.synqora_study_begin((select v from secret), 'online', 'hi') ->> 'ok', 'true', 'a failed study does not use up the month');
reset role;

select * from finish();
rollback;
