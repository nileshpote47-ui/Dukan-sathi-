-- Smart Crop Saathi phase 2: the crop knowledge tables (agri_*) are read-only reference data. Signed-in users may read
-- them, nobody may change them through the API, visitors read nothing, and expert approvals stay server-only. The
-- banana seed is checked too: every line names a source, and no line is approved yet.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

-- ---------------------------------------------------------------------------
-- Row-level security and privileges
-- ---------------------------------------------------------------------------
select ok((select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relname like 'agri\_%' and relkind = 'r'), 'every crop knowledge table has row-level security');
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relname like 'agri\_%' and relkind = 'r'), 9, 'nine crop knowledge tables');
select ok((select bool_and(has_table_privilege('authenticated', format('public.%I', relname), 'SELECT')) from pg_class
           where relnamespace = 'public'::regnamespace and relname like 'agri\_%' and relkind = 'r' and relname <> 'agri_expert_approvals'),
          'signed-in users read the reference tables');
select ok((select bool_and(not has_table_privilege('authenticated', format('public.%I', relname), 'INSERT')
                       and not has_table_privilege('authenticated', format('public.%I', relname), 'UPDATE')
                       and not has_table_privilege('authenticated', format('public.%I', relname), 'DELETE'))
           from pg_class where relnamespace = 'public'::regnamespace and relname like 'agri\_%' and relkind = 'r'),
          'nobody changes crop knowledge through the API');
select ok((select bool_and(not has_table_privilege('anon', format('public.%I', relname), 'SELECT'))
           from pg_class where relnamespace = 'public'::regnamespace and relname like 'agri\_%' and relkind = 'r'),
          'visitors read nothing');
select ok(not has_table_privilege('authenticated', 'public.agri_expert_approvals', 'SELECT'), 'expert approvals are server-only');

-- ---------------------------------------------------------------------------
-- Banana seed
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.agri_crop_stages where crop_code = 'banana'), 12, 'banana has 12 stages');
select is((select count(*)::int from public.agri_recommendations where code like 'BAN-R%'), 87, 'banana has 87 lines');
select is((select count(*)::int from public.agri_fertigation_doses where crop_code = 'banana'), 38, 'banana has 38 fertigation rows');
select is((select count(*)::int from public.agri_recommendations where code like 'BAN-R%' and cardinality(source_codes) = 0), 0, 'every banana line names a source');
select is((select count(*)::int from public.agri_recommendations r where code like 'BAN-R%'
           and exists (select 1 from unnest(r.source_codes) c where not exists (select 1 from public.agri_sources s where s.code = c))), 0,
          'every source a line names is in the source list');
select is((select count(*)::int from public.agri_recommendations where verification_status = 'blocked_no_label_claim'), 7, 'seven sprays with no banana label claim are blocked');
select is((select count(*)::int from public.agri_expert_approvals), 0, 'no line is approved yet');

-- A signed-in user can read, and cannot write
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"5c000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*)::int from public.agri_recommendations where code like 'BAN-R%'), 87, 'a signed-in user reads the banana lines');
select throws_ok($$insert into public.agri_crops (code, name_mr, name_en) values ('x', 'x', 'x')$$, '42501', null, 'a signed-in user cannot add a crop');
select throws_ok($$select count(*) from public.agri_expert_approvals$$, '42501', null, 'a signed-in user cannot read approvals');
reset role;

select * from finish();
rollback;
