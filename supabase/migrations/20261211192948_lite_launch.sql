-- Phase 10 — Lite launch, part 1 of 2 (owner's decisions 2026-12-11). Safe for the app that is live now.
--
-- 1. setup_mark_finished(): the server writes the finish mark (business_setup.completed_at, "सगळं तयार!" seen)
--    after it checked that the setup is really complete (lib/services/setup.ts, finishSetup()). The mark keeps the
--    Lite | Pro switch for good (decision 4). Part 2 (next migration) then stops owners writing it themselves.
-- 2. While the Meta app is not Live only Meta's testers can connect Facebook and Instagram, so those steps do not
--    hold back "setup complete" (lib/setup/status.ts). The free Starter month check follows the same rule through
--    p_social_required (default true; the server passes isMetaAppLive()); the function stays server-only.

-- ---------------------------------------------------------------------------
-- 1. Finish mark, written by the server
-- ---------------------------------------------------------------------------

create or replace function public.setup_mark_finished(p_secret text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_at timestamptz;
begin
  perform public.publishing_assert_server(p_secret);
  if v_uid is null then
    raise exception 'setup:forbidden' using errcode = '42501';
  end if;
  update public.business_setup
     set completed_at = coalesce(completed_at, now())
   where owner_id = v_uid and setup_path is not null
  returning completed_at into v_at;
  if v_at is null then
    raise exception 'setup:not_started' using errcode = 'P0002';
  end if;
  return v_at;
end;
$$;

-- Server-only: it needs the server secret (no client can call it usefully) and acts only on the signed-in owner.
revoke execute on function public.setup_mark_finished(text) from public, anon;
grant execute on function public.setup_mark_finished(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Free Starter month: Facebook and Instagram only while the Meta app is Live
-- ---------------------------------------------------------------------------

drop function public.billing_grant_free_month(text, uuid);

create function public.billing_grant_free_month(p_secret text, p_business_id uuid, p_social_required boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_order record;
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
  if (select s.id from public.billing_entitling_subscription(p_business_id) s) is not null then
    return jsonb_build_object('granted', false, 'reason', 'paid_plan');
  end if;

  select id into v_plan from public.billing_plans where slug = v_order.free_plan_slug;
  if v_plan is null then
    return jsonb_build_object('granted', false, 'reason', 'no_order');
  end if;
  v_end := v_start + make_interval(months => v_order.free_plan_months);

  insert into public.business_subscriptions (business_id, owner_id, plan_id, status, provider, provider_subscription_id,
                                             current_period_start, current_period_end, cancel_at_period_end, last_event_at)
  values (p_business_id, v_uid, v_plan, 'ACTIVE', 'free_month', 'free_month_' || v_order.id, v_start, v_end, true, v_start)
  returning id into v_sub;
  insert into public.billing_free_months (business_id, owner_id, order_id, subscription_id, plan_id, starts_at, ends_at)
  values (p_business_id, v_uid, v_order.id, v_sub, v_plan, v_start, v_end);

  return jsonb_build_object('granted', true, 'ends_at', v_end);
exception when unique_violation then
  return jsonb_build_object('granted', false, 'reason', 'already');
end;
$$;

revoke execute on function public.billing_grant_free_month(text, uuid, boolean) from public, anon;
grant execute on function public.billing_grant_free_month(text, uuid, boolean) to authenticated;
