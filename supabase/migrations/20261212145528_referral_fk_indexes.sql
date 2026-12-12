-- Competitor features stage 3: cover the composite (business_id, owner_id) foreign keys of the referral tables (performance advisor).
create index if not exists referral_codes_business_owner_idx on public.referral_codes (business_id, owner_id);
drop index if exists public.referrals_referrer_idx;
create index if not exists referrals_referrer_business_owner_idx on public.referrals (referrer_business_id, referrer_owner_id, status);
create index if not exists referrals_referred_business_owner_idx on public.referrals (referred_business_id, referred_owner_id);
