-- Cover the (business_id, owner_id) foreign key of nearby_checks with a matching index
-- (performance advisor: unindexed_foreign_keys).
create index if not exists nearby_checks_business_owner_idx on public.nearby_checks (business_id, owner_id);
