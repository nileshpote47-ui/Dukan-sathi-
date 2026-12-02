-- Launch readiness (2026-12-02)
-- 1. The owner approved the current paid prices (Starter ₹199, Growth ₹499, Premium ₹999) as final:
--    the "Introductory price — not final yet" note disappears from /pricing and Billing.
-- 2. Covering indexes for the Autopilot foreign keys (Supabase performance advisor
--    "unindexed_foreign_keys"): deleting a business or user no longer scans these tables.

update public.billing_plans
   set is_price_final = true
 where price_paise > 0
   and is_price_final = false;

create index if not exists autopilot_settings_business_owner_idx on public.autopilot_settings (business_id, owner_id);
create index if not exists autopilot_settings_owner_idx on public.autopilot_settings (owner_id);
create index if not exists autopilot_posts_business_owner_idx on public.autopilot_posts (business_id, owner_id);
