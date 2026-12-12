-- Free Starter month and the 7-day free trial (owner's decision 2026-12-12, competitor features stage 1 + Lite).
--
-- A 7-day free trial is not a paid plan. When a shop that is in its trial finishes the Automatic setup
-- ("Pro सुरू करा"), the free Starter month it was promised before paying ₹1,049 starts at once and the trial ends
-- at that moment (status CANCELLED, period end = now). The trial's extra credits then end with it as usual
-- (billing_settle_trial(): the shop keeps what Starter would leave this month). A real paid or complimentary plan
-- still gets no free month (owner's decision 2026-12-11). Everything else is unchanged from 20261211192948.

create or replace function public.billing_grant_free_month(p_secret text, p_business_id uuid, p_social_required boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order record;
  v_current record;
  v_plan uuid;
  v_start timestamptz := now();
  v_end timestamptz;
  v_sub uuid;
begin
  perform public.publishing_assert_server(p_secret);
  if v_uid is null or not exists (select 1 from public.businesses b where b.id = p_business_id and b.owner_id = v_uid) then
    raise exception 'billing:forbidden' using errcode = '42501';
  end if;
  if exists (select 1 from public.billing_free_months f where f.business_id = p_business_id) then
    return jsonb_build_object('granted', false, 'reason', 'already');
  end if;

  select o.id, p.free_plan_slug, p.free_plan_months into v_order
    from public.billing_orders o
    join public.billing_products p on p.id = o.product_id
   where o.business_id = p_business_id and o.status = 'PAID' and p.slug = 'lite-setup' and p.free_plan_months > 0
     and not exists (select 1 from public.billing_free_months f where f.order_id = o.id)
   order by o.paid_at
   limit 1;
  if v_order.id is null then
    return jsonb_build_object('granted', false, 'reason', 'no_order');
  end if;

  -- The Automatic setup is really complete, from saved proof (mirrors summarizeSetup(); the server also checked the
  -- required profile answers): website online within its paid year, the Google Maps link, Facebook and Instagram
  -- connected (only while the Meta app is Live: p_social_required, owner's decision 2026-12-11), the Google review
  -- link.
  if not exists (select 1 from public.business_setup s
                  where s.business_id = p_business_id and s.setup_path = 'AUTOMATIC' and s.google_review_url is not null)
     or not exists (select 1 from public.shop_websites w
                     where w.business_id = p_business_id and w.status = 'PUBLISHED' and (w.paid_until is null or w.paid_until > now()))
     or not exists (select 1 from public.businesses b where b.id = p_business_id and b.google_business_url is not null)
     or (coalesce(p_social_required, true)
         and (not exists (select 1 from public.social_accounts a where a.business_id = p_business_id and a.channel = 'FACEBOOK' and a.status = 'CONNECTED')
              or not exists (select 1 from public.social_accounts a where a.business_id = p_business_id and a.channel = 'INSTAGRAM' and a.status = 'CONNECTED'))) then
    return jsonb_build_object('granted', false, 'reason', 'setup');
  end if;

  -- Only for shops on the Free plan (owner's decision 2026-12-11); a paid or complimentary plan keeps going as it is.
  -- A free trial is not a paid plan (owner's decision 2026-12-12): the free month replaces it (below).
  select s.id, s.provider into v_current from public.billing_entitling_subscription(p_business_id) s;
  if v_current.id is not null and v_current.provider <> 'trial' then
    return jsonb_build_object('granted', false, 'reason', 'paid_plan');
  end if;

  select id into v_plan from public.billing_plans where slug = v_order.free_plan_slug;
  if v_plan is null then
    return jsonb_build_object('granted', false, 'reason', 'no_order');
  end if;
  v_end := v_start + make_interval(months => v_order.free_plan_months);

  -- The trial ends now; its credits end with it (billing_settle_trial() runs on the next use or billing page).
  if v_current.id is not null then
    update public.business_subscriptions
       set status = 'CANCELLED', current_period_end = v_start, cancel_at_period_end = true, last_event_at = v_start
     where id = v_current.id and provider = 'trial';
  end if;

  insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id,
                                             current_period_start, current_period_end, cancel_at_period_end, last_event_at)
  values (p_business_id, v_uid, v_plan, 'ACTIVE', 'free_month', 'free_month_' || v_order.id, v_start, v_end, true, v_start)
  returning id into v_sub;
  insert into public.billing_free_months (business_id, owner_id, order_id, subscription_id, plan_id, starts_at, ends_at)
  values (p_business_id, v_uid, v_order.id, v_sub, v_plan, v_start, v_end);

  return jsonb_build_object('granted', true, 'ends_at', v_end, 'ended_trial', v_current.id is not null);
exception when unique_violation then
  return jsonb_build_object('granted', false, 'reason', 'already');
end;
$$;

revoke execute on function public.billing_grant_free_month(text, uuid, boolean) from public, anon;
grant execute on function public.billing_grant_free_month(text, uuid, boolean) to authenticated;
