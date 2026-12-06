-- Dashboard redesign: covering indexes for the two new composite foreign keys (Supabase performance advisor).
-- businesses (logo_asset_id, owner_id) -> media_assets (id, owner_id): replaces the single-column logo index.
drop index if exists public.businesses_logo_asset_id_idx;
create index if not exists businesses_logo_asset_owner_idx on public.businesses (logo_asset_id, owner_id);

-- posting_slots (business_id, owner_id) -> businesses (id, owner_id).
create index if not exists posting_slots_business_owner_idx on public.posting_slots (business_id, owner_id);
