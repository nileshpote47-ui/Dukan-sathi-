-- Competitor features stage 35 (report feature 30, owner's choice 2026-12-16: "12 months for the price of 10").
-- Paid plans can also be bought for a year. The yearly price is plan DATA (billing_plans.yearly_price_paise, null =
-- no yearly option); the app never hard-codes it. A yearly subscription is a normal Razorpay subscription on a
-- yearly Razorpay plan; it is written ONLY by billing_apply_subscription_event() from a signed webhook, which reads
-- the interval from the subscription's notes (set by our server when it created the subscription). AI credits and
-- the other allowances stay MONTHLY on every interval (billing_ensure_allocation works per calendar month).

alter table public.billing_plans
  add column yearly_price_paise integer
    constraint billing_plans_yearly_price_paise_check check (yearly_price_paise is null or yearly_price_paise > 0);

comment on column public.billing_plans.yearly_price_paise is
  'Price of one year of the plan in paise (null = the plan is monthly only). Owner''s choice 2026-12-16: 10 x the monthly price.';

-- Owner-approved prices (2026-12-16): Starter 1,990, Growth 4,990, Premium 9,990 rupees a year.
update public.billing_plans set yearly_price_paise = 199000 where slug = 'starter';
update public.billing_plans set yearly_price_paise = 499000 where slug = 'growth';
update public.billing_plans set yearly_price_paise = 999000 where slug = 'premium';

alter table public.business_subscriptions
  add column billing_interval text not null default 'monthly'
    constraint business_subscriptions_billing_interval_check check (billing_interval in ('monthly', 'yearly'));

comment on column public.business_subscriptions.billing_interval is
  'How often the subscription is charged (monthly or yearly). Set once, from the signed webhook''s subscription notes.';

create or replace function public.billing_apply_subscription_event(p_provider text, p_event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sub jsonb := p_event #> '{payload,subscription,entity}';
  v_pay jsonb := p_event #> '{payload,payment,entity}';
  v_notes jsonb;
  v_at timestamptz := to_timestamp(coalesce((p_event ->> 'created_at')::bigint, extract(epoch from now())::bigint));
  v_status text;
  v_row public.business_subscriptions;
  v_business uuid;
  v_owner uuid;
  v_plan public.billing_plans;
  v_start timestamptz;
  v_end timestamptz;
  v_cancel text[] := '{}';
  v_pay_status text;
  v_note text;
  v_interval text;
  v_expected integer;
begin
  if v_sub is null or v_sub ->> 'id' is null then
    return jsonb_build_object('result', 'ignored', 'reason', 'no subscription in payload');
  end if;
  v_notes := case when jsonb_typeof(v_sub -> 'notes') = 'object' then v_sub -> 'notes' else '{}'::jsonb end;
  v_status := public.billing_map_subscription_status(v_sub ->> 'status');
  v_start := to_timestamp(nullif(v_sub ->> 'current_start', '')::bigint);
  v_end := to_timestamp(nullif(v_sub ->> 'current_end', '')::bigint);
  -- Stage 35: the interval our server wrote into the notes; anything else (older subscriptions) is monthly.
  v_interval := case when v_notes ->> 'billing_interval' = 'yearly' then 'yearly' else 'monthly' end;

  select * into v_row from public.business_subscriptions
  where provider = p_provider and provider_subscription_id = v_sub ->> 'id'
  for update;

  if v_row.id is null then
    if v_status is null then
      return jsonb_build_object('result', 'ignored', 'reason', 'status not tracked');
    end if;
    begin
      v_business := (v_notes ->> 'business_id')::uuid;
    exception when others then
      v_business := null;
    end;
    select b.owner_id into v_owner from public.businesses b where b.id = v_business;
    select * into v_plan from public.billing_plans p where p.slug = v_notes ->> 'plan_slug' and p.slug <> 'free';
    if v_owner is null or v_plan.id is null then
      return jsonb_build_object('result', 'ignored', 'reason', 'unknown business or plan');
    end if;
    insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id,
      current_period_start, current_period_end, cancelled_at, ended_at, last_event_at, billing_interval)
    values (v_business, v_owner, v_plan.id, v_status, p_provider, v_sub ->> 'id', v_start, v_end,
      case when v_status = 'CANCELLED' then v_at end,
      to_timestamp(nullif(v_sub ->> 'ended_at', '')::bigint), v_at, v_interval)
    returning * into v_row;
  else
    select * into v_plan from public.billing_plans p where p.id = v_row.plan_id;
    if v_status is not null and (v_row.last_event_at is null or v_at >= v_row.last_event_at) then
      update public.business_subscriptions s set
        status = v_status,
        current_period_start = coalesce(v_start, s.current_period_start),
        current_period_end = greatest(coalesce(v_end, s.current_period_end), s.current_period_end),
        cancelled_at = case when v_status = 'CANCELLED' then coalesce(s.cancelled_at, v_at) else s.cancelled_at end,
        ended_at = coalesce(to_timestamp(nullif(v_sub ->> 'ended_at', '')::bigint), s.ended_at),
        last_event_at = v_at
      where s.id = v_row.id
      returning * into v_row;
    end if;
  end if;

  if v_pay is not null and v_pay ->> 'id' is not null then
    v_pay_status := public.billing_map_payment_status(v_pay ->> 'status');
    insert into public.billing_payments (business_id, owner_id, subscription_id, plan_id, provider, provider_payment_id,
      provider_order_id, provider_invoice_id, amount_paise, currency, status, paid_at, failure_reason)
    values (v_row.business_id, v_row.owner_id, v_row.id, v_row.plan_id, p_provider, v_pay ->> 'id',
      left(v_pay ->> 'order_id', 100), left(v_pay ->> 'invoice_id', 100),
      coalesce((v_pay ->> 'amount')::integer, 0), upper(coalesce(v_pay ->> 'currency', 'INR')), v_pay_status,
      case when v_pay_status = 'CAPTURED' then to_timestamp(coalesce((v_pay ->> 'created_at')::bigint, extract(epoch from v_at)::bigint)) end,
      left(v_pay ->> 'error_description', 300))
    on conflict (provider, provider_payment_id) do update set
      status = case
        when public.billing_payments.status in ('CAPTURED', 'REFUNDED') and excluded.status not in ('REFUNDED') then public.billing_payments.status
        else excluded.status end,
      paid_at = coalesce(public.billing_payments.paid_at, excluded.paid_at),
      failure_reason = coalesce(excluded.failure_reason, public.billing_payments.failure_reason);
    -- A yearly subscription is compared with the yearly price, a monthly one with the monthly price.
    v_expected := case when v_row.billing_interval = 'yearly' then v_plan.yearly_price_paise else v_plan.price_paise end;
    if v_pay_status = 'CAPTURED' and coalesce((v_pay ->> 'amount')::integer, -1) is distinct from v_expected then
      v_note := 'amount differs from plan price';
    end if;
  end if;

  if v_row.status = 'ACTIVE' then
    select coalesce(array_agg(s.provider_subscription_id), '{}') into v_cancel
    from public.business_subscriptions s
    where s.business_id = v_row.business_id and s.id <> v_row.id and s.provider = p_provider
      and s.status in ('ACTIVE', 'PAST_DUE', 'AUTHENTICATED')
      and coalesce(s.current_period_start, s.created_at) <= coalesce(v_row.current_period_start, v_row.created_at);
  end if;

  return jsonb_build_object('result', 'processed', 'business_id', v_row.business_id, 'status', v_row.status,
    'cancel', to_jsonb(v_cancel), 'note', v_note);
end;
$$;

revoke execute on function public.billing_apply_subscription_event(text, jsonb) from public, anon, authenticated;
