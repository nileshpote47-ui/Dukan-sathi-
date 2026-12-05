-- Carousels (owner's request, 2026-12-04): CAROUSEL content type, content_items.carousel (2–10 slides, CAROUSEL
-- items only, owner-only through RLS) and a manual retry that re-signs every slide link of a carousel post.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back (including the test Vault secret).

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(15);

insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('81111111-1111-1111-1111-111111111111', 'car-a@test.local', 'authenticated', 'authenticated', '{}'),
  ('82222222-2222-2222-2222-222222222222', 'car-b@test.local', 'authenticated', 'authenticated', '{}');
insert into public.businesses (id, owner_id, business_name, business_category, onboarding_completed_at) values
  ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'Car A Kirana', 'grocery', now()),
  ('8bbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '82222222-2222-2222-2222-222222222222', 'Car B Mobiles', 'mobile_shop', now());

do $$
begin
  if exists (select 1 from vault.secrets where name = 'publishing_server_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'publishing_server_secret'), 'test-server-secret-0123456789abcdef0123456789');
  else
    perform vault.create_secret('test-server-secret-0123456789abcdef0123456789', 'publishing_server_secret');
  end if;
end $$;

create temp table ids (name text primary key, id uuid);
grant select, insert, update on ids to anon, authenticated;

-- Content type and the stored carousel -------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "81111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.content_items (id, business_id, owner_id, title, content_type, description) values
       ('8c000000-0000-0000-0000-000000000001', '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'Diwali carousel', 'CAROUSEL', 'Sweets 10% off'),
       ('8c000000-0000-0000-0000-000000000002', '8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'Diwali post', 'POST', 'Sweets 10% off') $$,
  'an owner can create carousel content'
);
select throws_ok(
  $$ insert into public.content_items (business_id, owner_id, title, content_type)
     values ('8aaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '81111111-1111-1111-1111-111111111111', 'x', 'SLIDESHOW') $$,
  '23514', null, 'unknown content types are still refused'
);
select lives_ok(
  $$ update public.content_items set carousel = '{"version": 1, "slides": [{"render_id": "a"}, {"render_id": "b"}]}'
     where id = '8c000000-0000-0000-0000-000000000001' $$,
  'a carousel with two slides is stored on carousel content'
);
select throws_ok(
  $$ update public.content_items set carousel = '{"version": 1, "slides": [{"render_id": "a"}, {"render_id": "b"}]}'
     where id = '8c000000-0000-0000-0000-000000000002' $$,
  '23514', null, 'only carousel content can store a carousel'
);
select throws_ok(
  $$ update public.content_items set carousel = '{"version": 1, "slides": [{"render_id": "a"}]}' where id = '8c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a carousel needs at least two slides'
);
select throws_ok(
  $$ update public.content_items set carousel = jsonb_build_object('slides', (select jsonb_agg(jsonb_build_object('render_id', g)) from generate_series(1, 11) g))
     where id = '8c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'a carousel has at most ten slides'
);
select throws_ok(
  $$ update public.content_items set carousel = '[1, 2]' where id = '8c000000-0000-0000-0000-000000000001' $$,
  '23514', null, 'the carousel must be an object with a slides list'
);

-- Another owner cannot read or change it.
select set_config('request.jwt.claims', '{"sub": "82222222-2222-2222-2222-222222222222", "role": "authenticated"}', true);
select is((select count(*)::int from public.content_items where carousel is not null), 0, 'another owner sees no carousel');
update public.content_items set carousel = null where id = '8c000000-0000-0000-0000-000000000001';

-- Retry with fresh slide links ---------------------------------------------------------------------
reset role;
select isnt((select carousel from public.content_items where id = '8c000000-0000-0000-0000-000000000001'), null, 'another owner cannot remove the carousel');
select ok(not has_function_privilege('anon', 'public.publishing_retry_job(text, uuid, text, jsonb)', 'execute'), 'signed-out visitors cannot retry jobs');
select ok(not exists (select 1 from pg_proc where proname = 'publishing_retry_job' and pronargs = 3), 'the old three-argument retry is gone');

update public.content_items set status = 'READY' where id in ('8c000000-0000-0000-0000-000000000001', '8c000000-0000-0000-0000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "81111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
insert into ids values ('fb', public.publishing_connect_account('test-server-secret-0123456789abcdef0123456789', 'FACEBOOK', 'mock', 'car_page_1', 'A Page', null,
  '{}', '{"provider_user_id": "car_meta_user"}', 'ciphertext-ciphertext-1', null));

-- A carousel job (slides in its payload) and a single-picture job, both failed with a temporary error.
insert into ids values ('carousel_job', public.publishing_create_job('test-server-secret-0123456789abcdef0123456789', '8c000000-0000-0000-0000-000000000001',
  (select id from ids where name = 'fb'), null, 'slides', null, 'https://s/1-old', '81111111-1111-1111-1111-111111111111/publishing/1.jpg',
  '{"carousel": ["https://s/1-old", "https://s/2-old"]}', '{}', true));
insert into ids values ('single_job', public.publishing_create_job('test-server-secret-0123456789abcdef0123456789', '8c000000-0000-0000-0000-000000000002',
  (select id from ids where name = 'fb'), null, 'one picture', null, 'https://s/p-old', '81111111-1111-1111-1111-111111111111/publishing/p.jpg', '{}', '{}', true));
do $$
declare v_attempt uuid;
begin
  for v_attempt in
    select (public.publishing_begin_attempt('test-server-secret-0123456789abcdef0123456789', id) ->> 'attempt_id')::uuid
    from ids where name in ('carousel_job', 'single_job')
  loop
    perform public.publishing_complete_attempt('test-server-secret-0123456789abcdef0123456789', v_attempt, false,
      null, null, 'PROVIDER_ERROR', 'Meta could not be reached', null, null, null, null, null);
  end loop;
end $$;

select throws_ok(
  $$ select public.publishing_retry_job('test-server-secret-0123456789abcdef0123456789', (select id from ids where name = 'carousel_job'), 'https://s/1-new', '["https://s/1-new"]') $$,
  'P0001', 'publishing:media_not_found', 'a retry cannot change the number of slides'
);
select throws_ok(
  $$ select public.publishing_retry_job('test-server-secret-0123456789abcdef0123456789', (select id from ids where name = 'single_job'), 'https://s/p-new', '["https://s/a", "https://s/b"]') $$,
  'P0001', 'publishing:media_not_found', 'a single-picture job cannot be turned into a carousel'
);
select lives_ok(
  $$ select public.publishing_retry_job('test-server-secret-0123456789abcdef0123456789', (select id from ids where name = 'carousel_job'), 'https://s/1-new', '["https://s/1-new", "https://s/2-new"]') $$,
  'a carousel retry re-signs every slide link'
);
reset role;
select results_eq(
  $$ select media_url, payload -> 'carousel' from public.publishing_job_payloads where job_id = (select id from ids where name = 'carousel_job') $$,
  $$ values ('https://s/1-new'::text, '["https://s/1-new", "https://s/2-new"]'::jsonb) $$,
  'the retried carousel job sends the fresh links'
);

select * from finish();
rollback;
