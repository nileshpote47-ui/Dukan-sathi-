-- Launch readiness (2026-12-02): paid prices are final; Autopilot foreign keys have covering indexes.
-- Run locally with: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(4);

select is(
  (select count(*)::int from public.billing_plans where price_paise > 0 and not is_price_final),
  0,
  'every paid plan has a final price'
);
select has_index('public', 'autopilot_settings', 'autopilot_settings_business_owner_idx', array['business_id', 'owner_id'], 'autopilot_settings (business_id, owner_id) is indexed');
select has_index('public', 'autopilot_settings', 'autopilot_settings_owner_idx', array['owner_id'], 'autopilot_settings (owner_id) is indexed');
select has_index('public', 'autopilot_posts', 'autopilot_posts_business_owner_idx', array['business_id', 'owner_id'], 'autopilot_posts (business_id, owner_id) is indexed');

select * from finish();
rollback;
