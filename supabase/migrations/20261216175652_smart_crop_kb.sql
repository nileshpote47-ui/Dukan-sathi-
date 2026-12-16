-- Smart Crop Saathi, phase 2 (owner's yes 2026-12-16): the shared crop knowledge base, banana first.
-- Reference data only, the same for every shop: signed-in users may read it, nobody writes it from the app (rows come
-- from migrations, like content_templates). Nothing here is shown to shops or farmers yet (phase 3), and nothing is sent.
-- Every advice line names its sources; a line is sendable only after an expert approval (agri_expert_approvals) and only
-- when its verification_status is source_checked, owner_expert or label_claim_checked.

create table public.agri_sources (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z][0-9]{2}$'),
  source_kind text not null check (source_kind in ('official', 'owner_expert', 'secondary')),
  organisation text not null,
  title text not null,
  url text check (url is null or url ~ '^https://'),
  priority_level smallint check (priority_level between 1 and 6),
  published_on text,
  geography text,
  licence_note text,
  checked_on date,
  status text not null default 'active' check (status in ('active', 'outdated', 'dead_link', 'withdrawn')),
  notes text,
  created_at timestamptz not null default now()
);
comment on table public.agri_sources is 'Smart Crop Saathi: every source the crop knowledge base cites (same codes as the phase 1 source index). Managed by migrations; read-only for users.';

create table public.agri_crops (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_mr text not null,
  name_en text not null,
  scientific_name text,
  created_at timestamptz not null default now()
);
comment on table public.agri_crops is 'Smart Crop Saathi: crops in the knowledge base. code matches customer_crops.crop. Managed by migrations; read-only for users.';

create table public.agri_crop_varieties (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  crop_code text not null references public.agri_crops (code),
  name text not null,
  source_codes text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index agri_crop_varieties_crop_idx on public.agri_crop_varieties (crop_code);
comment on table public.agri_crop_varieties is 'Smart Crop Saathi: varieties per crop. Managed by migrations; read-only for users.';

create table public.agri_crop_stages (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  crop_code text not null references public.agri_crops (code),
  variety_code text references public.agri_crop_varieties (code),
  stage_order smallint not null check (stage_order between 0 and 50),
  name_mr text not null,
  name_en text not null,
  dap_from smallint not null,
  dap_to smallint not null,
  water_l_per_plant_day text,
  timing_source_code text references public.agri_sources (code),
  timing_status text not null check (timing_status in ('source_checked', 'owner_expert', 'needs_expert', 'needs_source')),
  note text,
  created_at timestamptz not null default now(),
  constraint agri_crop_stages_days check (dap_to >= dap_from),
  constraint agri_crop_stages_order_unique unique (crop_code, variety_code, stage_order)
);
create index agri_crop_stages_crop_idx on public.agri_crop_stages (crop_code);
create index agri_crop_stages_variety_idx on public.agri_crop_stages (variety_code);
create index agri_crop_stages_source_idx on public.agri_crop_stages (timing_source_code);
comment on table public.agri_crop_stages is 'Smart Crop Saathi: crop stages by days after planting (DAP). Managed by migrations; read-only for users.';

create table public.agri_recommendations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  stage_code text not null references public.agri_crop_stages (code),
  category text not null check (char_length(category) between 2 and 30),
  text_mr text not null,
  text_en text not null,
  source_codes text[] not null check (cardinality(source_codes) > 0),
  role text not null default 'primary' check (role in ('primary', 'official_cross_check')),
  risk text not null check (risk in ('low', 'high')),
  verification_status text not null check (verification_status in
    ('source_checked', 'owner_expert', 'label_claim_checked', 'label_claim_unverified', 'blocked_no_label_claim', 'conflict', 'needs_expert')),
  note text,
  version integer not null default 1 check (version >= 1),
  valid_until date,
  created_at timestamptz not null default now()
);
create index agri_recommendations_stage_idx on public.agri_recommendations (stage_code);
comment on table public.agri_recommendations is 'Smart Crop Saathi: one advice line = one fact with its sources. Not sendable without an expert approval. Managed by migrations; read-only for users.';

create table public.agri_fertigation_doses (
  id uuid primary key default gen_random_uuid(),
  crop_code text not null references public.agri_crops (code),
  variety_code text references public.agri_crop_varieties (code),
  sort_order smallint not null,
  phase text not null,
  dose text not null,
  dap text,
  products_per_acre text not null,
  main_nutrients text,
  source_code text not null references public.agri_sources (code),
  source_ref text,
  created_at timestamptz not null default now(),
  constraint agri_fertigation_doses_order_unique unique (crop_code, variety_code, sort_order)
);
create index agri_fertigation_doses_crop_idx on public.agri_fertigation_doses (crop_code);
create index agri_fertigation_doses_variety_idx on public.agri_fertigation_doses (variety_code);
create index agri_fertigation_doses_source_idx on public.agri_fertigation_doses (source_code);
comment on table public.agri_fertigation_doses is 'Smart Crop Saathi: drip fertigation schedule per acre (1,250 plants, 200 L per dose). Managed by migrations; read-only for users.';

create table public.agri_pesticide_checks (
  id uuid primary key default gen_random_uuid(),
  crop_code text not null references public.agri_crops (code),
  product text not null,
  use_in_source text,
  cibrc_dose text,
  phi_days text,
  source_code text references public.agri_sources (code),
  status text not null check (status in ('label_claim_checked', 'label_claim_unverified', 'blocked_no_label_claim')),
  note text,
  checked_on date not null,
  created_at timestamptz not null default now(),
  constraint agri_pesticide_checks_unique unique (crop_code, product)
);
create index agri_pesticide_checks_source_idx on public.agri_pesticide_checks (source_code);
comment on table public.agri_pesticide_checks is 'Smart Crop Saathi: hand-checked CIBRC label claims per crop. Only label_claim_checked products may ever be suggested. Managed by migrations; read-only for users.';

create table public.agri_banned_pesticides (
  id uuid primary key default gen_random_uuid(),
  product text not null unique,
  category text not null check (category in ('banned', 'restricted', 'withdrawn', 'refused')),
  note text,
  source_code text not null references public.agri_sources (code),
  checked_on date not null,
  created_at timestamptz not null default now()
);
create index agri_banned_pesticides_source_idx on public.agri_banned_pesticides (source_code);
comment on table public.agri_banned_pesticides is 'Smart Crop Saathi: banned or restricted pesticides (hand-checked). Managed by migrations; read-only for users.';

create table public.agri_expert_approvals (
  id uuid primary key default gen_random_uuid(),
  recommendation_code text not null references public.agri_recommendations (code),
  version integer not null,
  decision text not null check (decision in ('approved', 'rejected', 'withdrawn')),
  reviewer uuid not null references auth.users (id),
  reason text,
  decided_at timestamptz not null default now()
);
create index agri_expert_approvals_rec_idx on public.agri_expert_approvals (recommendation_code);
create index agri_expert_approvals_reviewer_idx on public.agri_expert_approvals (reviewer);
comment on table public.agri_expert_approvals is 'Smart Crop Saathi: expert approval trail. Server only (RLS on, no policies); written by a future admin function.';

-- ---------------------------------------------------------------------------
-- Privileges and row level security
-- ---------------------------------------------------------------------------
revoke all on public.agri_sources, public.agri_crops, public.agri_crop_varieties, public.agri_crop_stages,
  public.agri_recommendations, public.agri_fertigation_doses, public.agri_pesticide_checks,
  public.agri_banned_pesticides, public.agri_expert_approvals from anon, authenticated;
grant select on public.agri_sources, public.agri_crops, public.agri_crop_varieties, public.agri_crop_stages,
  public.agri_recommendations, public.agri_fertigation_doses, public.agri_pesticide_checks,
  public.agri_banned_pesticides to authenticated;

alter table public.agri_sources enable row level security;
alter table public.agri_crops enable row level security;
alter table public.agri_crop_varieties enable row level security;
alter table public.agri_crop_stages enable row level security;
alter table public.agri_recommendations enable row level security;
alter table public.agri_fertigation_doses enable row level security;
alter table public.agri_pesticide_checks enable row level security;
alter table public.agri_banned_pesticides enable row level security;
alter table public.agri_expert_approvals enable row level security;

create policy agri_sources_read on public.agri_sources for select to authenticated using (true);
create policy agri_crops_read on public.agri_crops for select to authenticated using (true);
create policy agri_crop_varieties_read on public.agri_crop_varieties for select to authenticated using (true);
create policy agri_crop_stages_read on public.agri_crop_stages for select to authenticated using (true);
create policy agri_recommendations_read on public.agri_recommendations for select to authenticated using (true);
create policy agri_fertigation_doses_read on public.agri_fertigation_doses for select to authenticated using (true);
create policy agri_pesticide_checks_read on public.agri_pesticide_checks for select to authenticated using (true);
create policy agri_banned_pesticides_read on public.agri_banned_pesticides for select to authenticated using (true);
