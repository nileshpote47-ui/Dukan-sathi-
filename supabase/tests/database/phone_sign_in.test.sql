-- Phase 10, Stage C: mobile sign-in code limits (auth_rate_hit) and phone numbers in admin user lists.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

insert into auth.users (id, email, phone, aud, role, raw_user_meta_data, phone_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', null, '919800000001', 'authenticated', 'authenticated', '{}', now()),
  ('33333333-3333-3333-3333-333333333333', 'ps-admin@test.local', null, 'authenticated', 'authenticated', '{}', null);
insert into public.admin_users (user_id, note) values ('33333333-3333-3333-3333-333333333333', 'test admin');

do $$
begin
  if exists (select 1 from vault.secrets where name = 'publishing_server_secret') then
    perform vault.update_secret((select id from vault.secrets where name = 'publishing_server_secret'), 'test-server-secret-0123456789abcdef0123456789');
  else
    perform vault.create_secret('test-server-secret-0123456789abcdef0123456789', 'publishing_server_secret');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- The counters table is closed to the API
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.auth_rate_counters'::regclass), 'RLS is on for auth_rate_counters');
select ok(not has_table_privilege('anon', 'public.auth_rate_counters', 'select'), 'visitors cannot read the counters');
select ok(not has_table_privilege('authenticated', 'public.auth_rate_counters', 'insert'), 'owners cannot write the counters');
select ok(has_function_privilege('anon', 'public.auth_rate_hit(text, text, text, integer, integer)', 'execute'),
  'the server can count for signed-out visitors');

-- ---------------------------------------------------------------------------
-- Signed-out visitor (the sign-in page)
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select throws_ok($$ select public.auth_rate_hit('wrong-secret-0123456789abcdef0123456789', 'code_send_number', repeat('a', 64), 3, 900) $$,
  '42501', null, 'without the server secret nothing is counted');
select throws_ok($$ select public.auth_rate_hit(null, 'code_send_number', repeat('a', 64), 3, 900) $$,
  '42501', null, 'a missing secret is refused');
select throws_ok($$ select public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'code_send_number', '+919800000001', 3, 900) $$,
  '22023', null, 'a raw phone number is never accepted as the subject (hashes only)');
select throws_ok($$ select public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'Bad-Action', repeat('a', 64), 3, 900) $$,
  '22023', null, 'action names are checked');
select throws_ok($$ select public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'code_send_number', repeat('a', 64), 3, 10) $$,
  '22023', null, 'windows shorter than a minute are refused');

select results_eq($$ select public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'code_send_number', repeat('a', 64), 3, 900)
                    from generate_series(1, 4) $$,
  $$ values (true), (true), (true), (false) $$, 'the fourth code to one number within the window is refused');
select is(public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'code_send_number', repeat('b', 64), 3, 900), true,
  'another number has its own count');
select is(public.auth_rate_hit('test-server-secret-0123456789abcdef0123456789', 'code_check_number', repeat('a', 64), 10, 900), true,
  'checking codes is counted separately from sending them');

reset role;
select is((select count(*)::int from public.auth_rate_counters where subject = repeat('a', 64)), 2, 'one row per subject, action and window');
select is((select hits from public.auth_rate_counters where subject = repeat('a', 64) and action = 'code_send_number'), 4, 'every request is counted, even refused ones');

-- ---------------------------------------------------------------------------
-- Admin: a mobile-only owner is listed and found by number
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}', true);

select is((select r ->> 'phone' from jsonb_array_elements(public.admin_list_users('98000 00001', 20, 0) -> 'rows') r limit 1), '919800000001',
  'admin search finds an owner by mobile number and shows it');
select is((public.admin_user_detail('11111111-1111-1111-1111-111111111111') ->> 'confirmed')::boolean, true,
  'a confirmed mobile number counts as a confirmed account');

select * from finish();
rollback;
