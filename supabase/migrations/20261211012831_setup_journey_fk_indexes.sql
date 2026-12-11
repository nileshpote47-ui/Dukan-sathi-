-- Phase 10, Stage D: cover the composite (business_id, owner_id) foreign keys of the setup tables (performance advisor).
create index if not exists business_setup_business_owner_idx on public.business_setup (business_id, owner_id);
create index if not exists shop_websites_business_owner_idx on public.shop_websites (business_id, owner_id);
drop index if exists public.setup_questions_business_idx;
create index if not exists setup_questions_business_owner_idx on public.setup_questions (business_id, owner_id, asked_at);
