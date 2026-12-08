-- Phase 10, Stage C: cover the (business_id, owner_id) foreign key of business_offerings (performance advisor),
-- keeping the shop's list in its saved order.
drop index if exists public.business_offerings_business_idx;
create index business_offerings_business_idx on public.business_offerings (business_id, owner_id, sort_order);
