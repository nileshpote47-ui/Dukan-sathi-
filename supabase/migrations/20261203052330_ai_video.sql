-- Premium AI video clips (owner's decision, 2026-12-03): Google Veo (Lite) makes an 8-second 9:16 clip from a reel
-- scene's visual direction (visuals only: no text, prices or logos; the reel maker adds the owner's text and voice).
-- A new metered feature: Premium 12 clips a month, other plans 0.

alter table public.plan_entitlements drop constraint plan_entitlements_feature_key_check;
alter table public.plan_entitlements add constraint plan_entitlements_feature_key_check
  check (feature_key in ('ai_text_generation', 'image_generation', 'reel_generation', 'media_export', 'social_publishing', 'direct_poster', 'voiceover', 'ai_video'));
alter table public.usage_ledger drop constraint usage_ledger_feature_key_check;
alter table public.usage_ledger add constraint usage_ledger_feature_key_check
  check (feature_key in ('ai_text_generation', 'image_generation', 'reel_generation', 'media_export', 'social_publishing', 'direct_poster', 'voiceover', 'ai_video'));

insert into public.plan_entitlements (plan_id, feature_key, monthly_limit)
select p.id, v.feature_key, v.monthly_limit
from (values ('free', 'ai_video', 0), ('starter', 'ai_video', 0), ('growth', 'ai_video', 0), ('premium', 'ai_video', 12))
  as v (slug, feature_key, monthly_limit)
join public.billing_plans p on p.slug = v.slug
on conflict do nothing;

-- Same body as before, with the new feature allowed.
create or replace function public.billing_reserve_for(p_business_id uuid, p_owner_id uuid, p_feature text, p_reference_type text, p_reference_id text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_period date := public.billing_period_start();
  v_id uuid;
begin
  if p_feature not in ('ai_text_generation', 'image_generation', 'reel_generation', 'media_export', 'social_publishing', 'direct_poster', 'voiceover', 'ai_video') then
    raise exception 'billing:unknown_feature' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_business_id::text || ':' || p_feature, 0));
  perform public.billing_ensure_allocation(p_business_id, p_owner_id, p_feature, v_period);
  if public.billing_balance(p_business_id, p_feature, v_period) < 1 then
    raise exception 'billing:limit_reached' using errcode = 'P0001';
  end if;
  insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, state, reference_type, reference_id, description)
  values (p_business_id, p_owner_id, p_feature, v_period, -1, 'USAGE', 'PENDING', left(p_reference_type, 40), left(p_reference_id, 100), 'Reserved')
  returning id into v_id;
  return v_id;
end;
$$;
