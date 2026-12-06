-- Brand Kit (dashboard redesign, owner's request 2026-12-06): the shop's logo and two brand colours,
-- used on My Dukaan and on poster templates.
-- The logo is one of the owner's own pictures (media_assets). The composite foreign key makes the
-- database refuse another owner's picture; deleting the picture clears the logo.

alter table public.media_assets
  add constraint media_assets_id_owner_key unique (id, owner_id);

alter table public.businesses
  add column logo_asset_id uuid,
  add column brand_primary_color text,
  add column brand_accent_color text,
  add constraint businesses_logo_asset_owner_fkey foreign key (logo_asset_id, owner_id)
    references public.media_assets (id, owner_id) on delete set null (logo_asset_id),
  add constraint businesses_brand_primary_color_check
    check (brand_primary_color is null or brand_primary_color ~ '^#[0-9a-f]{6}$'),
  add constraint businesses_brand_accent_color_check
    check (brand_accent_color is null or brand_accent_color ~ '^#[0-9a-f]{6}$');

create index businesses_logo_asset_id_idx on public.businesses (logo_asset_id) where logo_asset_id is not null;

comment on column public.businesses.logo_asset_id is 'Brand Kit: the shop logo, one of the owner''s own pictures.';
comment on column public.businesses.brand_primary_color is 'Brand Kit: main colour, #rrggbb (lower case).';
comment on column public.businesses.brand_accent_color is 'Brand Kit: second colour, #rrggbb (lower case).';
