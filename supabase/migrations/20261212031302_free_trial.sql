-- 7-day free trial of a paid plan (owner's request 2026-12-12, competitor feature list, stage 1).
--
-- How it works:
--   * Which plans can be tried, and for how many days, is DATA: billing_plans.trial_days (0 = no trial).
--     Starter and Growth: 7 days. Premium: 0 (its AI video clips cost real money per clip).
--   * A trial is a plain subscription row with provider 'trial': no payment provider, no card or UPI mandate,
--     no Razorpay subscription, no webhook, nothing to cancel. It is written ONLY by billing_start_trial()
--     (security definer; owners still cannot insert subscriptions themselves). This is another owner-approved
--     exception, like the free Starter month, to "subscription state changes only in billing_process_webhook()" (see CLAUDE.md).
--   * One trial per shop, only for shops that never had a paid plan (unique (provider, provider_subscription_id)
--     with 'trial_<business id>' also guarantees it).
--   * A trial gives the plan's limits until the exact end (no extra day: nothing renews it).
--   * When it ends the shop is back on Free (or on the plan it bought meanwhile). Nothing is charged, ever:
--     to keep the plan the owner buys it through the normal Razorpay checkout.
--   * Credits given for the trial end with it: billing_settle_trial() leaves the shop what its current plan would
--     have left this month (plan limit minus what was used), recorded as an EXPIRY row (reference 'trial').

alter table public.business_subscriptions drop constraint business_subscriptions_provider_check;
alter table public.business_subscriptions add constraint business_subscriptions_provider_check
  check (provider in ('razorpay', 'mock', 'complimentary', 'free_month', 'trial'));

alter table public.billing_plans
  add column trial_days integer not null default 0 check (trial_days between 0 and 31);
comment on column public.billing_plans.trial_days is 'Days of free trial a shop that never paid can take once (0 = no trial). No card, no automatic charge.';

update public.billing_plans set trial_days = 7 where slug in ('starter', 'growth');

-- A trial ends at its exact end, like the free Starter month (paid plans keep one extra day for the renewal webhook).
create or replace function public.billing_entitling_subscription(p_business_id uuid)
returns public.business_subscriptions
language sql
stable
security definer
set search_path = ''
as $$
  select s.*
  from public.business_subscriptions s
  where s.business_id = p_business_id
    and s.status = 'ACTIVE'
    and s.current_period_end is not null
    and now() < s.current_period_end + case when s.provider in ('free_month', 'trial') then interval '0' else interval '1 day' end
  order by s.current_period_start desc nulls last, s.created_at desc
  limit 1
$$;

revoke execute on function public.billing_entitling_subscription(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Start the signed-in owner's free trial
-- ---------------------------------------------------------------------------
create or replace function public.billing_start_trial(p_plan_slug text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
  v_business uuid := public.billing_my_business();
  v_plan public.billing_plans;
  v_id uuid;
begin
  if v_owner is null or v_business is null then
    raise exception 'billing:no_business' using errcode = '42501';
  end if;
  select * into v_plan from public.billing_plans p where p.slug = p_plan_slug and p.is_active and p.price_paise > 0;
  if not found or v_plan.trial_days < 1 then
    raise exception 'billing:trial_not_offered' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_business::text || ':trial', 0));
  -- Only for shops that never had a trial and never had a paid (or complimentary) plan. A checkout that was
  -- started but never paid (AUTHENTICATED) does not count.
  if exists (
    select 1 from public.business_subscriptions s
    where s.business_id = v_business and (s.provider = 'trial' or s.status <> 'AUTHENTICATED')
  ) then
    raise exception 'billing:trial_used' using errcode = 'P0001';
  end if;

  insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id,
    current_period_start, current_period_end, last_event_at)
  values (v_business, v_owner, v_plan.id, 'ACTIVE', 'trial', 'trial_' || v_business::text,
    now(), now() + make_interval(days => v_plan.trial_days), now())
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Trial credits end with the trial
-- ---------------------------------------------------------------------------
-- For one feature and month: for every trial of the shop that has ended and overlapped this month, once, keep only
-- what the current plan would leave (its limit minus this month's use). Records an EXPIRY row (0 when nothing is
-- taken, so it runs once). Callers hold the business+feature advisory lock.
create or replace function public.billing_settle_trial(p_business_id uuid, p_owner_id uuid, p_feature text, p_period date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trial record;
  v_limit integer;
  v_used integer;
  v_balance integer;
  v_keep integer;
begin
  for v_trial in
    select s.id from public.business_subscriptions s
    where s.business_id = p_business_id and s.provider = 'trial'
      and s.current_period_end <= now()
      and (s.current_period_end at time zone 'Asia/Kolkata')::date >= p_period
      and not exists (
        select 1 from public.usage_ledger l
        where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
          and l.transaction_type = 'EXPIRY' and l.reference_type = 'trial' and l.reference_id = s.id::text
      )
  loop
    select coalesce(e.monthly_limit, 0) into v_limit
    from public.plan_entitlements e
    where e.plan_id = public.billing_current_plan_id(p_business_id) and e.feature_key = p_feature;
    v_limit := coalesce(v_limit, 0);

    select coalesce(-sum(l.amount), 0)::integer into v_used
    from public.usage_ledger l
    where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
      and l.transaction_type = 'USAGE'
      and (l.state = 'COMMITTED' or (l.state = 'PENDING' and l.created_at > now() - interval '15 minutes'));

    v_balance := public.billing_balance(p_business_id, p_feature, p_period);
    v_keep := greatest(0, v_limit - v_used);

    insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
    values (p_business_id, p_owner_id, p_feature, p_period, -greatest(0, v_balance - v_keep), 'EXPIRY', 'trial', v_trial.id::text,
      'Free trial ended: trial credits removed');
  end loop;
end;
$$;

-- Same as before, plus: trial credits that were taken back count as not allocated (so buying a plan after the trial
-- tops the allowance up to that plan's full limit), and the trial is settled after allocating.
create or replace function public.billing_ensure_allocation(p_business_id uuid, p_owner_id uuid, p_feature text, p_period date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan uuid := public.billing_current_plan_id(p_business_id);
  v_limit integer;
  v_allocated integer;
begin
  select e.monthly_limit into v_limit from public.plan_entitlements e where e.plan_id = v_plan and e.feature_key = p_feature;
  v_limit := coalesce(v_limit, 0);

  insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
  values (p_business_id, p_owner_id, p_feature, p_period, v_limit, 'ALLOCATION', 'plan', v_plan::text, 'Monthly plan allowance')
  on conflict (business_id, feature_key, period_start) where transaction_type = 'ALLOCATION' do nothing;

  select coalesce(sum(l.amount), 0) into v_allocated
  from public.usage_ledger l
  where l.business_id = p_business_id and l.feature_key = p_feature and l.period_start = p_period
    and (l.transaction_type = 'ALLOCATION'
      or (l.transaction_type = 'ADJUSTMENT' and l.reference_type = 'plan_change')
      or (l.transaction_type = 'EXPIRY' and l.reference_type = 'trial'));

  -- Upgrade during the month: top up to the new plan's limit (never reduced on downgrade).
  if v_limit > v_allocated then
    insert into public.usage_ledger (business_id, owner_id, feature_key, period_start, amount, transaction_type, reference_type, reference_id, description)
    values (p_business_id, p_owner_id, p_feature, p_period, v_limit - v_allocated, 'ADJUSTMENT', 'plan_change', v_plan::text, 'Plan upgraded: allowance topped up');
  end if;

  perform public.billing_settle_trial(p_business_id, p_owner_id, p_feature, p_period);
end;
$$;

-- The billing page settles an ended trial before it shows the numbers (one call; same locks as a reservation).
create or replace function public.billing_settle_my_trial()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid := (select auth.uid());
  v_business uuid := public.billing_my_business();
  v_period date := public.billing_period_start();
  v_feature text;
begin
  if v_owner is null or v_business is null then
    return;
  end if;
  if not exists (
    select 1 from public.business_subscriptions s
    where s.business_id = v_business and s.provider = 'trial' and s.current_period_end <= now()
      and (s.current_period_end at time zone 'Asia/Kolkata')::date >= v_period
  ) then
    return;
  end if;
  for v_feature in
    select distinct l.feature_key from public.usage_ledger l where l.business_id = v_business and l.period_start = v_period
  loop
    perform pg_advisory_xact_lock(hashtextextended(v_business::text || ':' || v_feature, 0));
    perform public.billing_settle_trial(v_business, v_owner, v_feature, v_period);
  end loop;
end;
$$;

-- Usage for the billing page: same as before, but trial credits that were taken back lower the allowance shown
-- (instead of showing as a separate deduction).
create or replace function public.billing_usage_summary()
returns table (feature_key text, monthly_limit integer, used integer, reserved integer, remaining integer, period_start date)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_business uuid := public.billing_my_business();
  v_period date := public.billing_period_start();
  v_plan uuid;
begin
  if v_business is null then
    return;
  end if;
  v_plan := public.billing_current_plan_id(v_business);
  return query
  select e.feature_key,
    greatest(e.monthly_limit, coalesce(a.allowance, 0))::integer,
    coalesce(u.used, 0)::integer,
    coalesce(u.reserved, 0)::integer,
    greatest(0, greatest(e.monthly_limit, coalesce(a.allowance, 0)) + coalesce(a.extra, 0) - coalesce(u.used, 0) - coalesce(u.reserved, 0))::integer,
    v_period
  from public.plan_entitlements e
  left join lateral (
    select
      sum(l.amount) filter (where l.transaction_type = 'ALLOCATION'
        or (l.transaction_type = 'ADJUSTMENT' and l.reference_type = 'plan_change')
        or (l.transaction_type = 'EXPIRY' and l.reference_type = 'trial')) as allowance,
      coalesce(sum(l.amount) filter (where (l.transaction_type in ('BONUS', 'REFUND') or (l.transaction_type = 'EXPIRY' and l.reference_type is distinct from 'trial'))
        or (l.transaction_type = 'ADJUSTMENT' and l.reference_type is distinct from 'plan_change')), 0) as extra
    from public.usage_ledger l
    where l.business_id = v_business and l.feature_key = e.feature_key and l.period_start = v_period
  ) a on true
  left join lateral (
    select
      -sum(l.amount) filter (where l.transaction_type = 'USAGE' and l.state = 'COMMITTED') as used,
      -sum(l.amount) filter (where l.transaction_type = 'USAGE' and l.state = 'PENDING' and l.created_at > now() - interval '15 minutes') as reserved
    from public.usage_ledger l
    where l.business_id = v_business and l.feature_key = e.feature_key and l.period_start = v_period
  ) u on true
  where e.plan_id = v_plan
  order by e.feature_key;
end;
$$;

revoke execute on function public.billing_settle_trial(uuid, uuid, text, date) from public, anon, authenticated;
revoke execute on function public.billing_ensure_allocation(uuid, uuid, text, date) from public, anon, authenticated;
revoke execute on function public.billing_start_trial(text) from public, anon;
grant execute on function public.billing_start_trial(text) to authenticated;
revoke execute on function public.billing_settle_my_trial() from public, anon;
grant execute on function public.billing_settle_my_trial() to authenticated;
revoke execute on function public.billing_usage_summary() from public, anon;
grant execute on function public.billing_usage_summary() to authenticated;
