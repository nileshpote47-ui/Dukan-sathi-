-- Table privileges across the whole public schema (full check, 2026-12-13): every table has row-level security,
-- visitors can only read the public price lists, nobody signed in can TRUNCATE, add triggers or reference tables,
-- and the Autopilot and posting-slot tables give owners only what the app uses.
-- Run locally with: npx supabase test db
-- Everything happens inside one transaction and is rolled back.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(11);

select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity),
  '', 'every table has row-level security');
select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p')
              and (has_table_privilege('anon', c.oid, 'INSERT') or has_table_privilege('anon', c.oid, 'UPDATE')
                   or has_table_privilege('anon', c.oid, 'DELETE') or has_table_privilege('anon', c.oid, 'TRUNCATE'))),
  '', 'visitors cannot write to any table');
select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p') and has_table_privilege('anon', c.oid, 'SELECT')),
  'billing_plans, billing_products, plan_entitlements', 'visitors can read only the public price lists');
select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '') from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p')
              and (has_table_privilege('authenticated', c.oid, 'TRUNCATE') or has_table_privilege('authenticated', c.oid, 'TRIGGER')
                   or has_table_privilege('authenticated', c.oid, 'REFERENCES')
                   or has_table_privilege('anon', c.oid, 'TRIGGER') or has_table_privilege('anon', c.oid, 'REFERENCES'))),
  '', 'nobody signed in can empty a table, add triggers or reference tables');

-- Autopilot: owners read and change their settings; they read their prepared posts and decide on them.
select ok(has_table_privilege('authenticated', 'public.autopilot_settings', 'SELECT')
      and has_table_privilege('authenticated', 'public.autopilot_settings', 'INSERT')
      and has_table_privilege('authenticated', 'public.autopilot_settings', 'UPDATE')
      and has_table_privilege('authenticated', 'public.autopilot_settings', 'DELETE'), 'owners keep their Autopilot settings');
select ok(has_table_privilege('authenticated', 'public.autopilot_posts', 'SELECT')
      and has_table_privilege('authenticated', 'public.autopilot_posts', 'UPDATE'), 'owners read and decide on prepared posts');
select ok(not has_table_privilege('authenticated', 'public.autopilot_posts', 'INSERT'), 'only the server prepares Autopilot posts');
select ok(not has_table_privilege('authenticated', 'public.autopilot_posts', 'DELETE'), 'owners cannot remove prepared posts');

-- Posting slots: owners add and remove their weekly slots; slots are never edited in place.
select ok(has_table_privilege('authenticated', 'public.posting_slots', 'SELECT')
      and has_table_privilege('authenticated', 'public.posting_slots', 'INSERT')
      and has_table_privilege('authenticated', 'public.posting_slots', 'DELETE'), 'owners add and remove posting slots');
select ok(not has_table_privilege('authenticated', 'public.posting_slots', 'UPDATE'), 'posting slots are not edited in place');
select ok(not has_table_privilege('anon', 'public.autopilot_settings', 'SELECT')
      and not has_table_privilege('anon', 'public.autopilot_posts', 'SELECT'), 'visitors cannot read Autopilot data');

select * from finish();
rollback;
